// Local dev server: serves the site and accepts studio renders at POST /save?name=x (writes assets/x.webp).
// Usage: node tools/serve.js   then open http://localhost:5177/tools/studio.html
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Bound to 127.0.0.1 below: POST /save writes files, so it must not be reachable from the LAN.
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (q.method === 'POST' && u.pathname === '/save') {
    const name = (u.searchParams.get('name') || '').replace(/[^a-z0-9-]/gi, ''); // only safe file names
    let body = ''; q.on('data', d => body += d);
    q.on('end', () => {
      const m = body.match(/^data:image\/(webp|png);base64,(.+)$/);
      if (!name || !m) { r.writeHead(400); return r.end('bad'); }
      // PNGs (app icons) go in the site root; WebP renders go in assets/.
      const dir = m[1] === 'png' ? root : path.join(root, 'assets');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, name + '.' + m[1]), Buffer.from(m[2], 'base64'));
      r.writeHead(200); r.end('ok');
    });
    return;
  }
  let file; // a bad %-escape used to throw here and kill the server
  try { file = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); } catch { r.writeHead(400); return r.end(); }
  if (!file.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); } // + sep: blocks sibling folders like ../enkaji-play-sec2
  fs.readFile(file, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); r.end(d); });
}).listen(5177, '127.0.0.1', () => console.log('http://localhost:5177'));
