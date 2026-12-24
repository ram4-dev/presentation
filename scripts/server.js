// Production server: the Astro build in dist/ plus the /api handlers.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const site = path.join(root, 'dist');
const routes = {
  '/api/chat': require('../api/chat.js'),
  '/api/github-activity': require('../api/github-activity.js'),
  '/api/libros': require('../api/libros.js'),
  '/api/cv': require('../api/cv.js'),
  '/cv': require('../api/cv.js'),
  '/cv/': require('../api/cv.js'),
};
// Short addresses for pages in dist/. vercel.json has the talks as rewrites and finds /library on its own.
const pages = {
  '/bitconf': '/presentations/05-bitconf-read-the-code.html',
  '/bitconf/': '/presentations/05-bitconf-read-the-code.html',
  '/library': '/library/index.html',
};
const redirects = { '/sitemap.xml': '/sitemap-index.xml' };
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.m4a': 'audio/mp4', '.mp4': 'video/mp4',
};

// Browsers seek audio with byte ranges, and Safari will not play it without them.
function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || '');
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : 'invalid';
}

async function sendFile(req, res, file, status = 200) {
  const stat = await fs.promises.stat(file);
  if (!stat.isFile()) throw new Error('not a file');
  const headers = {
    'Content-Type': types[path.extname(file)] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': path.extname(file) === '.html' ? 'no-cache'
      : file.startsWith(path.join(site, '_astro') + path.sep) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  };
  const range = status === 200 ? parseRange(req.headers.range, stat.size) : null;
  if (range === 'invalid') { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end(); return; }
  if (range) {
    status = 206;
    headers['Content-Length'] = range.end - range.start + 1;
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${stat.size}`;
  }
  res.writeHead(status, headers);
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file, range || {}).on('error', () => res.destroy()).pipe(res);
}

function createServer() {
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    let pathname;
    try { pathname = decodeURIComponent(req.url.split('?')[0]); }
    catch { res.writeHead(400).end(); return; }
    if (pathname === '/healthz') { res.writeHead(200).end('ok'); return; }
    if (Object.hasOwn(routes, pathname)) {
      req.headers['x-forwarded-for'] = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
      res.setHeader('Cache-Control', 'no-store');
      try { await routes[pathname](req, res); }
      catch { if (!res.headersSent) res.writeHead(500); res.end(); }
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    if (Object.hasOwn(redirects, pathname)) { res.writeHead(301, { Location: redirects[pathname] }).end(); return; }
    if (Object.hasOwn(pages, pathname)) pathname = pages[pathname];
    // Only dist/ is public: sources, content and dotfiles never leave the server.
    const file = path.resolve(site, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    const allowed = file.startsWith(site + path.sep) && !pathname.split('/').some(part => part.startsWith('.'));
    try {
      if (!allowed) throw new Error('not allowed');
      await sendFile(req, res, file);
    } catch {
      try { await sendFile(req, res, path.join(site, '404.html'), 404); }
      catch { if (!res.headersSent) res.writeHead(404); res.end(); }
    }
  });
}

if (require.main === module) {
  process.chdir(root);
  const server = createServer();
  server.listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0');
  process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(1), 10000).unref(); });
}
module.exports = { createServer };
