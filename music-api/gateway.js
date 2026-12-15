// 统一网关：8080 端口托管静态页面 + 反向代理网易云 API(/netease-api -> 本地3000)
// 注意：本进程不做外网访问，切勿启用 global-agent，否则会把本地转发请求也劫持到外网代理。
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = '/workspace';
const API_PORT = 3000;
const API_PREFIX = '/netease-api';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
};

function proxyApi(req, res) {
  const targetPath = req.url.replace(new RegExp('^' + API_PREFIX), '') || '/';
  const opts = {
    host: '127.0.0.1',
    port: API_PORT,
    path: targetPath,
    method: req.method,
    headers: Object.assign({}, req.headers),
    agent: new http.Agent({ keepAlive: false }),
  };
  const p = http.request(opts, (r) => {
    // 清洗 Set-Cookie：去掉 Secure/SameSite/Domain，确保 http://localhost 也能存储
    const headers = Object.assign({}, r.headers);
    if (headers['set-cookie']) {
      headers['set-cookie'] = [].concat(headers['set-cookie']).map((c) =>
        c
          .replace(/;\s*Secure/ig, '')
          .replace(/;\s*SameSite=[^;]*/ig, '')
          .replace(/;\s*Domain=[^;]*/ig, '')
      );
    }
    res.writeHead(r.statusCode, headers);
    r.pipe(res);
  });
  p.on('error', (e) => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ code: 502, msg: 'API proxy error: ' + e.message }));
  });
  req.pipe(p);
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.normalize(path.join(ROOT, urlPath));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

http
  .createServer((req, res) => {
    if (req.url.startsWith(API_PREFIX + '/') || req.url === API_PREFIX) {
      return proxyApi(req, res);
    }
    serveStatic(req, res);
  })
  .listen(8080, () => {
    console.log('[gateway] static + api proxy ready on http://localhost:8080');
  });
