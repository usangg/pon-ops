import test from 'node:test';
import assert from 'node:assert/strict';
import { buildData } from '../src/data.js';
import { createModel } from '../src/model.js';

const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const model = createModel(buildData({ now: NOW }));

test('overview reports the fixed demo scale and totals', () => {
  const overview = model.overview();
  assert.equal(overview.kpi.olts, 8);
  assert.equal(overview.kpi.ports, 40);
  assert.equal(overview.kpi.onts, 300);
  assert.equal(overview.kpi.districts, 10);
  assert.equal(overview.kpi.busyPorts, 38);
  assert.equal(overview.kpi.freePorts, 2);
  assert.equal(overview.kpi.online + overview.kpi.degraded + overview.kpi.offline, 300);
  assert.equal(overview.duplicateSummary.groups, 4);
  assert.equal(overview.duplicateSummary.records, 8);
  assert.ok(overview.problems.length <= 8);
  assert.ok(overview.events.length <= 12);
});

test('ONT list filters, sorts and paginates', () => {
  const offline = model.listOnts({ status: 'offline', pageSize: 5 });
  assert.equal(offline.pageSize, 5);
  assert.ok(offline.total > 5);
  assert.equal(offline.pages, Math.ceil(offline.total / 5));
  assert.ok(offline.items.every((ont) => ont.status === 'offline'));

  const worst = model.listOnts({ sort: 'rx', pageSize: 100 });
  for (let index = 1; index < worst.items.length; index += 1) {
    assert.ok(worst.items[index - 1].rx <= worst.items[index].rx);
  }

  const byDistrict = model.listOnts({ district: 'Луганск', pageSize: 100 });
  assert.ok(byDistrict.total > 0);
  assert.ok(byDistrict.items.every((ont) => ont.district === 'Луганск'));

  const search = model.listOnts({ q: 'Луганск', pageSize: 100 });
  assert.ok(search.total > 0);
  assert.ok(search.items.every((ont) => [
    ont.sn, ont.address, ont.comment, ont.mac, ont.portLabel, ont.oltName, ont.district, ont.model, ont.vendorName,
  ].join(' ').toLowerCase().includes('луганск')));
});

test('page number is clamped to the last page', () => {
  const result = model.listOnts({ page: 999, pageSize: 25 });
  assert.equal(result.page, result.pages);
  assert.ok(result.items.length > 0);
});

test('ONT lookup works by id and by serial', () => {
  const first = model.listOnts({ pageSize: 1 }).items[0];
  const byId = model.getOnt(first.id);
  const bySn = model.getOnt(first.sn);
  assert.equal(byId.id, first.id);
  assert.equal(bySn.id, first.id);
  assert.ok(Array.isArray(byId.history));
  assert.ok(byId.olt && byId.port);
  assert.equal(model.getOnt('missing'), null);
});

test('OLT detail includes ports and problems', () => {
  const olt = model.getOlt('olt-lug-01');
  assert.ok(olt);
  assert.equal(olt.ports.length, 6);
  assert.equal(olt.ports.filter((port) => port.free).length, 1);
  assert.ok(olt.problems.every((ont) => ont.oltId === olt.id && ont.status !== 'online'));
  assert.equal(model.getOlt('missing'), null);
});

test('port detail keeps its ONT in ONU order', () => {
  const port = model.listPorts({ status: 'offline' }).items[0]
    || model.listPorts({ olt: 'olt-lug-01' }).items[0];
  const detail = model.getPort(port.id);
  assert.ok(detail);
  assert.equal(detail.onts.length, detail.ontCount);
  for (let index = 1; index < detail.onts.length; index += 1) {
    assert.ok(detail.onts[index - 1].onuIndex <= detail.onts[index].onuIndex);
  }
});

test('duplicates group every repeated serial', () => {
  const duplicates = model.duplicates();
  assert.equal(duplicates.totalGroups, 4);
  assert.equal(duplicates.totalRecords, 8);
  for (const group of duplicates.groups) {
    assert.equal(group.count, 2);
    assert.equal(group.onts.length, 2);
    assert.ok(group.onts.every((ont) => ont.sn === group.sn));
  }
});

test('offline report matches the offline count', () => {
  const report = model.offline();
  const offline = model.listOnts({ status: 'offline', pageSize: 100 });
  assert.equal(report.totalOffline, offline.total);
  assert.ok(report.affectedPorts > 0);
  const sum = report.districts.reduce((total, district) => total + district.offline, 0);
  assert.equal(sum, report.totalOffline);
});

test('MAC search accepts partial and separator-free queries', () => {
  const ont = model.listOnts({ pageSize: 1 }).items[0];
  const compact = ont.mac.replace(/[^0-9a-f]/gi, '').slice(2, 8);
  const result = model.macSearch(compact);
  assert.ok(result.items.some((item) => item.id === ont.id));
  assert.deepEqual(model.macSearch('12').items, []);
});

test('global search needs at least two characters', () => {
  assert.deepEqual(model.search('a'), { q: 'a', onts: [], olts: [], ports: [] });
  const result = model.search('Луганск');
  assert.ok(result.onts.length > 0);
  assert.ok(result.olts.length > 0);
});

test('stats sums agree with the inventory', () => {
  const stats = model.stats();
  const totals = stats.statuses.reduce((sum, row) => sum + row.count, 0);
  assert.equal(totals, 300);
  assert.equal(stats.ports.total, 40);
  assert.equal(stats.ports.busy + stats.ports.free, 40);
  assert.equal(stats.rxBins.reduce((sum, bin) => sum + bin.count, 0), 300);
  assert.ok(stats.worst.length === 12);
  for (let index = 1; index < stats.worst.length; index += 1) {
    assert.ok(stats.worst[index - 1].rx <= stats.worst[index].rx);
  }
});

test('health exposes consistent counts', () => {
  const health = model.health();
  assert.equal(health.ok, true);
  assert.equal(health.counts.onts, 300);
  assert.equal(health.counts.olts, 8);
  assert.equal(health.counts.ports, 40);
  assert.equal(health.counts.online + health.counts.degraded + health.counts.offline, 300);
});
