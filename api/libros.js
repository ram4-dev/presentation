// /api/libros
// The books in src/data/libros.json on main. The monthly Goodreads routine updates that file,
// so the site shows new books without a deploy. If GitHub fails, the page keeps the ones it was built with.
const SOURCE = 'https://raw.githubusercontent.com/ram4-dev/presentation/main/src/data/libros.json';
const TTL = 60 * 60 * 1000;
let cache = { at: 0, body: '' };

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const number = (v, max) => (Number.isFinite(v) && v > 0 && v <= max ? Math.round(v) : undefined);

/** Only the fields the page shows, with the types it expects. */
function clean(data) {
  if (!Array.isArray(data)) return [];
  return data.slice(0, 5000).flatMap((b) => {
    const titulo = text(b?.titulo, 300);
    if (!titulo || !['leyendo', 'leido', 'quiero'].includes(b.estado)) return [];
    return [{
      titulo,
      autor: text(b.autor, 200),
      estado: b.estado,
      paginas: number(b.paginas, 100000),
      nota: number(b.nota, 5),
      leido: /^\d{4}-\d{2}-\d{2}$/.test(b.leido) ? b.leido : undefined,
      id: /^\d{1,12}$/.test(b.id) ? b.id : undefined,
    }];
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end(JSON.stringify({ error: 'method not allowed' }));
    return;
  }
  if (Date.now() - cache.at > TTL) {
    try {
      const r = await fetch(SOURCE, { signal: AbortSignal.timeout(6000) });
      const books = r.ok ? clean(await r.json()) : [];
      if (books.length) cache.body = JSON.stringify(books);
    } catch { /* se queda con lo último que tenía */ }
    // Si falló, vuelve a probar en cinco minutos, no con cada visita.
    cache.at = cache.body ? Date.now() : Date.now() - TTL + 5 * 60 * 1000;
  }
  res.statusCode = cache.body ? 200 : 503;
  res.end(req.method === 'HEAD' ? undefined : cache.body || JSON.stringify({ error: 'books unavailable' }));
};
module.exports.clean = clean;
