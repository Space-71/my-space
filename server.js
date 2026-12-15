// 生产环境单进程入口：
// 1) 托管前端静态文件（index.html / css / js）
// 2) 在内部端口启动网易云音乐 API
// 3) 把 /netease-api/* 反向代理到内部 API
// 只需暴露一个端口（process.env.PORT），即可完整使用网易云登录/搜歌/播放。
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const API_PREFIX = '/netease-api';
const API_PORT = parseInt(process.env.NCM_PORT || '3000', 10);
const PUBLIC_PORT = parseInt(process.env.PORT || '8080', 10);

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
  const p = http.request(
    {
      host: '127.0.0.1',
      port: API_PORT,
      path: targetPath,
      method: req.method,
      headers: Object.assign({}, req.headers),
      agent: new http.Agent({ keepAlive: false }),
    },
    (r) => {
      const headers = Object.assign({}, r.headers);
      // 清洗 Set-Cookie，保证 http 环境下也能存储登录 cookie
      if (headers['set-cookie']) {
        headers['set-cookie'] = [].concat(headers['set-cookie']).map((c) =>
          c
            .replace(/;\s*Secure/gi, '')
            .replace(/;\s*SameSite=[^;]*/gi, '')
            .replace(/;\s*Domain=[^;]*/gi, '')
        );
      }
      res.writeHead(r.statusCode, headers);
      r.pipe(res);
    }
  );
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

async function main() {
  // 先对外提供静态页面，保证网站立即可访问
  http
    .createServer((req, res) => {
      if (req.url.startsWith(API_PREFIX + '/') || req.url === API_PREFIX) {
        return proxyApi(req, res);
      }
      serveStatic(req, res);
    })
    .listen(PUBLIC_PORT, () => {
      console.log('[web] listening on http://0.0.0.0:' + PUBLIC_PORT);
    });

  // 异步启动网易云音乐 API（内部端口），失败不影响静态站点
  (async () => {
    try {
      await require('NeteaseCloudMusicApi/generateConfig')();
      require('NeteaseCloudMusicApi/server').serveNcmApi({
        port: API_PORT,
        checkVersion: false,
      });
      console.log('[ncm] api running on internal port ' + API_PORT);
    } catch (e) {
      console.error('[ncm] 启动失败：', e && e.message);
    }
  })();
}

main();
