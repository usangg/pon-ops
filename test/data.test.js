import test from 'node:test';
import assert from 'node:assert/strict';
import { buildData } from '../src/data.js';

const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);

test('demo network has the fixed scale', () => {
  const data = buildData({ now: NOW });
  assert.equal(data.olts.length, 8);
  assert.equal(data.ports.length, 40);
  assert.equal(data.onts.length, 300);
  assert.equal(new Set(data.onts.map((ont) => ont.district)).size, 10);
  assert.equal(data.ports.filter((port) => port.free).length, 2);
});

test('generation is deterministic for a fixed seed', () => {
  const left = buildData({ now: NOW, seed: 123 });
  const right = buildData({ now: NOW, seed: 123 });
  assert.deepEqual(left, right);
});

test('different seeds produce different networks', () => {
  const left = buildData({ now: NOW, seed: 1 });
  const right = buildData({ now: NOW, seed: 2 });
  assert.notEqual(JSON.stringify(left.onts), JSON.stringify(right.onts));
});

test('every ONT is attached to an existing busy port', () => {
  const data = buildData({ now: NOW });
  const ports = new Map(data.ports.map((port) => [port.id, port]));
  const ids = new Set(data.onts.map((ont) => ont.id));
  assert.equal(ids.size, data.onts.length);

  for (const ont of data.onts) {
    const port = ports.get(ont.portId);
    assert.ok(port, `missing port ${ont.portId}`);
    assert.equal(port.free, false);
    assert.ok(port.ontIds.includes(ont.id));
    assert.equal(port.oltId, ont.oltId);
    assert.equal(port.label, ont.portLabel);
    assert.ok(['online', 'degraded', 'offline'].includes(ont.status));
    assert.ok(ont.rx === null || Number.isFinite(ont.rx));
    assert.equal(ont.history.length, 24);
  }
});

test('active ports hold 7 or 8 ONT', () => {
  const data = buildData({ now: NOW });
  for (const port of data.ports.filter((item) => !item.free)) {
    assert.ok(port.ontIds.length >= 7 && port.ontIds.length <= 8, `${port.id}: ${port.ontIds.length}`);
  }
});

test('duplicate groups reuse a serial number', () => {
  const data = buildData({ now: NOW });
  const groups = new Map();
  for (const ont of data.onts) {
    if (!ont.duplicateGroup) continue;
    if (!groups.has(ont.duplicateGroup)) groups.set(ont.duplicateGroup, []);
    groups.get(ont.duplicateGroup).push(ont);
  }
  assert.equal(groups.size, 4);
  for (const items of groups.values()) {
    assert.equal(items.length, 2);
    assert.equal(items[0].sn, items[1].sn);
  }
});

test('offline ONT keep a reason and stale last-seen timestamp', () => {
  const data = buildData({ now: NOW });
  const offline = data.onts.filter((ont) => ont.status === 'offline');
  assert.ok(offline.length > 0);
  for (const ont of offline) {
    assert.ok(ont.reason);
    assert.ok(ont.reasonText);
    assert.ok(new Date(ont.lastSeen).getTime() < NOW);
  }
});

test('events reference known ONT and are sorted newest first', () => {
  const data = buildData({ now: NOW });
  const ids = new Set(data.onts.map((ont) => ont.id));
  assert.ok(data.events.length > 0);
  for (const event of data.events) assert.ok(ids.has(event.ontId));
  for (let index = 1; index < data.events.length; index += 1) {
    assert.ok(new Date(data.events[index - 1].at) >= new Date(data.events[index].at));
  }
});
