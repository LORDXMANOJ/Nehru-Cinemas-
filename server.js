const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const CONFIG = require('./src/config');
const { handleApiRequest } = require('./src/routes');
const { setSecurityHeaders, sendJson } = require('./src/middleware/security');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStaticFile(req, res, pathname) {
  let filePath = path.normalize(path.join(CONFIG.PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname));

  if (!filePath.startsWith(CONFIG.PUBLIC_DIR)) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(CONFIG.PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath);
  const data = fs.readFileSync(filePath);
  setSecurityHeaders(res);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api')) {
      const handled = await handleApiRequest(req, res, url.pathname, url);
      if (handled !== false) return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      return serveStaticFile(req, res, url.pathname);
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal server error.' });
    }
  }
});

server.listen(CONFIG.PORT, CONFIG.HOST, () => {
  console.log(`🎬 Nehru Cinema platform running at http://localhost:${CONFIG.PORT}`);
  console.log(`📧 Email Provider: ${CONFIG.EMAIL.PROVIDER.toUpperCase()}`);
});

module.exports = server;
