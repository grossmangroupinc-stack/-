const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(REQUESTS_FILE)) fs.writeFileSync(REQUESTS_FILE, '[]', 'utf8');
}

function readRequests() {
  ensureStorage();
  return JSON.parse(fs.readFileSync(REQUESTS_FILE, 'utf8'));
}

function appendRequest(request) {
  const requests = readRequests();
  requests.push(request);
  fs.writeFileSync(REQUESTS_FILE, JSON.stringify(requests, null, 2), 'utf8');
}

function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type.includes('application/json') ? JSON.stringify(data) : data);
}

function serveStatic(req, res) {
  const cleanUrl = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.join(PUBLIC_DIR, path.normalize(cleanUrl));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    return send(res, 403, { error: 'Forbidden' });
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return send(res, 404, { error: 'Not found' });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = mime[ext] || 'application/octet-stream';
  send(res, 200, fs.readFileSync(filePath), contentType);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/requests') {
    try {
      const payload = await parseBody(req);
      const name = String(payload.name || '').trim();
      const phone = String(payload.phone || '').trim();
      const idea = String(payload.idea || '').trim();

      if (!name || !phone) {
        return send(res, 400, { error: 'Поля "Имя" и "Телефон" обязательны.' });
      }

      const request = {
        id: Date.now(),
        name,
        phone,
        idea,
        createdAt: new Date().toISOString()
      };

      appendRequest(request);
      return send(res, 201, {
        message: 'Заявка отправлена. Мы скоро свяжемся с вами!',
        request
      });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }

  if (req.method === 'GET' && req.url === '/api/requests') {
    return send(res, 200, { count: readRequests().length, requests: readRequests() });
  }

  if (req.method === 'GET') {
    return serveStatic(req, res);
  }

  return send(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});
