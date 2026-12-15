process.env.GLOBAL_AGENT_HTTP_PROXY = 'http://127.0.0.1:18080';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const { bootstrap } = require('global-agent');
bootstrap();

async function start() {
  await require('NeteaseCloudMusicApi/generateConfig')();
  const { serveNcmApi } = require('NeteaseCloudMusicApi/server');
  serveNcmApi({
    port: 3000,
    checkVersion: false,
  });
}

start();