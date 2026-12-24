const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('./server');
const { clean } = require('../api/libros');

test('the books service only lets through what the page shows', () => {
  const book = { titulo: 'Dune', autor: 'Frank Herbert', estado: 'leido', paginas: 658, nota: 5, leido: '2026-03-14', id: '44767458' };
  assert.deepEqual(clean([{ ...book, privado: 'x' }]), [book]);
  const odd = clean([{ titulo: 'A', estado: 'leido', paginas: '<b>', nota: 9, leido: 'ayer', id: 'javascript:1' }])[0];
  assert.deepEqual(JSON.parse(JSON.stringify(odd)), { titulo: 'A', autor: '', estado: 'leido' });
  assert.deepEqual(clean([{ titulo: 'B', estado: 'otro' }, null, { estado: 'leido' }]), []);
  assert.deepEqual(clean({ error: 1 }), []);
});

test('production HTTP routes serve the landing and deny private source files', async () => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const target of ['/', '/favicon.svg', '/paper-sowmi.pdf', '/presentations/04-charla-codex.html', '/bitconf', '/bitconf/', '/library', '/library/', '/cv', '/cv/', '/api/cv']) {
      const response = await fetch(base + target);
      assert.equal(response.status, 200, target);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      await response.arrayBuffer();
    }
    for (const target of ['/.env', '/.git', '/api/chat.js', '/scripts/server.js', '/content/identity.md', '/src/data/sitio.ts', '/_astro', '/_astro/%2e%2e/%2e%2e/api/chat.js', '/presentations/%2e%2e/%2e%2e/package.json', '/constructor']) {
      assert.equal((await fetch(base + target)).status, 404, target);
    }
    for (const [target, type, text] of [
      ['/robots.txt', 'text/plain', 'Sitemap: https://ram4.dev/sitemap-index.xml'],
      ['/googlee4d64b2459dea47e.html', 'text/html', 'google-site-verification: googlee4d64b2459dea47e.html'],
      ['/llms.txt', 'text/plain', '# Ramiro Carnicer Souble'],
      ['/llms-full.txt', 'text/plain', '## News'],
      ['/sitemap-index.xml', 'application/xml', 'https://ram4.dev/sitemap-0.xml'],
      ['/sitemap-0.xml', 'application/xml', '<loc>https://ram4.dev/bitconf</loc>'],
    ]) {
      const response = await fetch(base + target);
      assert.equal(response.status, 200, target);
      assert.ok(response.headers.get('content-type').startsWith(type), target);
      assert.ok((await response.text()).includes(text), target);
    }
    const moved = await fetch(base + '/sitemap.xml', { redirect: 'manual' });
    assert.equal(moved.status, 301);
    assert.equal(moved.headers.get('location'), '/sitemap-index.xml');
    const missing = await fetch(base + '/nope');
    assert.match(await missing.text(), /<html/, 'unknown paths get the 404 page');
    const track = '/musica/morning-walk.m4a';
    const whole = await fetch(base + track);
    const bytes = new Uint8Array(await whole.arrayBuffer());
    assert.equal(whole.headers.get('content-type'), 'audio/mp4');
    for (const [range, from, to] of [['bytes=0-1', 0, 2], ['bytes=1000-1999', 1000, 2000], ['bytes=-500', bytes.length - 500, bytes.length]]) {
      const part = await fetch(base + track, { headers: { Range: range } });
      assert.equal(part.status, 206, range);
      assert.equal(part.headers.get('content-range'), `bytes ${from}-${to - 1}/${bytes.length}`);
      assert.deepEqual(new Uint8Array(await part.arrayBuffer()), bytes.slice(from, to), range);
    }
    assert.equal((await fetch(base + track, { headers: { Range: `bytes=${bytes.length}-` } })).status, 416);
    assert.equal((await fetch(base + '/%')).status, 400);
    assert.equal((await fetch(base + '/api/chat')).status, 405);
    assert.equal((await fetch(base + '/api/libros', { method: 'POST' })).status, 405);
    assert.equal((await fetch(base + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 400);
    for (let i = 0; i < 13; i++) {
      const response = await fetch(base + '/api/chat', { method: 'POST', headers: {
        'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.77', 'X-Forwarded-For': `192.0.2.${i}`,
      }, body: '{}' });
      assert.equal(response.status, i < 12 ? 400 : 429, 'client-supplied forwarding headers cannot bypass the rate limit');
      assert.equal(response.headers.get('cache-control'), 'no-store');
    }
    const cv = await fetch(base + '/cv', { method: 'HEAD' });
    assert.equal(cv.headers.get('content-type'), 'application/pdf');
    assert.match(cv.headers.get('content-disposition'), /^inline; filename="RamiroCarnicerSouble-CV\.pdf"/);
    assert.equal((await cv.arrayBuffer()).byteLength, 0);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
