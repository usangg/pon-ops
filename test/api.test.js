import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

let server;
let base;

test.before(async () => {
  const app = createApp();
  server = app.listen(0);
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

async function get(path) {
  return fetch(base + path, { redirect: 'manual' });
}

test('health and overview are available', async () => {
  const health = await get('/api/health');
  assert.equal(health.status, 200);
  assert.match(health.headers.get('content-type'), /application\/json/);
  const payload = await health.json();
  assert.equal(payload.ok, true);
  assert.equal(payload.counts.onts, 300);

  const overview = await get('/api/overview');
  assert.equal(overview.status, 200);
  const data = await overview.json();
  assert.equal(data.kpi.olts, 8);
  assert.equal(data.kpi.ports, 40);
  assert.equal(data.kpi.onts, 300);
});

test('all read-only collection endpoints answer', async () => {
  for (const path of ['/api/olts', '/api/ports', '/api/onts', '/api/offline', '/api/duplicates', '/api/stats', '/api/events']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    const body = await response.json();
    assert.equal(typeof body, 'object', path);
  }
});

test('detail endpoints resolve and 404 on unknown ids', async () => {
  const list = await (await get('/api/onts?pageSize=1')).json();
  const ont = await get(`/api/onts/${list.items[0].id}`);
  assert.equal(ont.status, 200);
  assert.equal((await ont.json()).id, list.items[0].id);

  const olt = await get('/api/olts/olt-lug-01');
  assert.equal(olt.status, 200);
  assert.ok(Array.isArray((await olt.json()).ports));

  const port = await get('/api/ports/olt-lug-01-p4');
  assert.equal(port.status, 200);
  assert.ok(Array.isArray((await port.json()).onts));

  assert.equal((await get('/api/onts/missing')).status, 404);
  assert.equal((await get('/api/olts/missing')).status, 404);
  assert.equal((await get('/api/ports/missing')).status, 404);
});

test('search and MAC endpoints validate input', async () => {
  const search = await (await get('/api/search?q=%D0%9B%D1%83%D0%B3%D0%B0%D0%BD%D1%81%D0%BA')).json();
  assert.ok(search.onts.length > 0);
  assert.ok(search.olts.length > 0);

  const mac = await (await get('/api/mac?q=12')).json();
  assert.deepEqual(mac.items, []);

  const bad = await get('/api/unknown');
  assert.equal(bad.status, 404);
  assert.equal((await bad.json()).error, 'not_found');
});

test('write methods are not implemented', async () => {
  for (const path of ['/api/olts', '/api/onts', '/api/ports']) {
    const response = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 404, path);
  }
});

test('security headers and SPA fallback are present', async () => {
  const response = await get('/some/deep/route');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(response.headers.get('x-powered-by'), null);
});

test('SSE stream sends an overview frame', async () => {
  const controller = new AbortController();
  const response = await fetch(base + '/api/stream', { signal: controller.signal });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  const reader = response.body.getReader();
  const chunk = await Promise.race([
    reader.read(),
    new Promise((resolve) => setTimeout(() => resolve({ value: new TextEncoder().encode('timeout'), done: false }), 3000)),
  ]);
  controller.abort();
  const text = new TextDecoder().decode(chunk.value || new Uint8Array());
  assert.match(text, /event: overview/);
  assert.match(text, /"kpi"/);
});
