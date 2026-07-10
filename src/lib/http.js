// Micro-framework HTTP minimaliste (aucune dépendance externe).
// Fournit : routage avec paramètres (:id), middlewares, cookies,
// parsing JSON / urlencoded / multipart, fichiers statiques.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

function pathToRegex(routePath) {
  const keys = [];
  const pattern = routePath
    .replace(/\/+$/, '')
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      if (segment === '*') {
        keys.push('wildcard');
        return '(.*)';
      }
      return segment.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${pattern || '/'}$`), keys };
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  });
  return out;
}

async function readBody(req, limit = 25 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function parseMultipart(buffer, boundary) {
  const fields = {};
  const files = {};
  const boundaryBuf = Buffer.from(`--${boundary}`);
  let start = buffer.indexOf(boundaryBuf);
  while (start !== -1) {
    const next = buffer.indexOf(boundaryBuf, start + boundaryBuf.length);
    if (next === -1) break;
    let part = buffer.slice(start + boundaryBuf.length, next);
    if (part.slice(0, 2).toString() === '--') break;
    if (part.slice(0, 2).toString('binary') === '\r\n') part = part.slice(2);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const rawHeaders = part.slice(0, headerEnd).toString('utf8');
      let content = part.slice(headerEnd + 4);
      if (content.slice(-2).toString('binary') === '\r\n') content = content.slice(0, -2);
      const nameMatch = rawHeaders.match(/name="([^"]*)"/);
      const filenameMatch = rawHeaders.match(/filename="([^"]*)"/);
      const typeMatch = rawHeaders.match(/Content-Type:\s*(.+)/i);
      const name = nameMatch ? nameMatch[1] : null;
      if (name) {
        if (filenameMatch && filenameMatch[1]) {
          files[name] = {
            filename: filenameMatch[1],
            mimetype: typeMatch ? typeMatch[1].trim() : 'application/octet-stream',
            buffer: content,
            size: content.length,
          };
        } else {
          fields[name] = content.toString('utf8');
        }
      }
    }
    start = next;
  }
  return { fields, files };
}

function createResponse(res) {
  res._cookies = [];
  res.status = function status(code) {
    res.statusCode = code;
    return res;
  };
  res.setCookie = function setCookie(name, value, opts = {}) {
    let cookie = `${name}=${encodeURIComponent(value)}; Path=${opts.path || '/'}; HttpOnly; SameSite=Lax`;
    if (opts.maxAge) cookie += `; Max-Age=${opts.maxAge}`;
    if (opts.expires) cookie += `; Expires=${opts.expires.toUTCString()}`;
    res._cookies.push(cookie);
    return res;
  };
  res.clearCookie = function clearCookie(name) {
    res._cookies.push(`${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return res;
  };
  res.sendHtml = function sendHtml(html) {
    if (res._cookies.length) res.setHeader('Set-Cookie', res._cookies);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
  };
  res.json = function json(obj) {
    if (res._cookies.length) res.setHeader('Set-Cookie', res._cookies);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
  };
  res.redirect = function redirect(url) {
    if (res._cookies.length) res.setHeader('Set-Cookie', res._cookies);
    res.statusCode = 302;
    res.setHeader('Location', url);
    res.end();
  };
  res.sendFile = function sendFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    fs.createReadStream(filePath).pipe(res);
  };
  res.sendBuffer = function sendBuffer(buffer, mime, filename) {
    res.setHeader('Content-Type', mime);
    if (filename) res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.end(buffer);
  };
  return res;
}

export function createApp() {
  const routes = [];
  const statics = [];

  const app = {};

  function addRoute(method, routePath, handlers) {
    const { regex, keys } = pathToRegex(routePath);
    routes.push({ method, regex, keys, handlers });
  }

  ['get', 'post', 'put', 'delete', 'patch'].forEach((method) => {
    app[method] = (routePath, ...handlers) => addRoute(method.toUpperCase(), routePath, handlers);
  });

  app.static = (urlPrefix, dir) => {
    statics.push({ urlPrefix, dir });
  };

  app.use404 = (handler) => {
    app._notFound = handler;
  };

  app.useError = (handler) => {
    app._error = handler;
  };

  app.listen = (port, cb) => {
    const server = http.createServer(async (req, res) => {
      createResponse(res);
      try {
        const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        req.query = Object.fromEntries(parsedUrl.searchParams);
        req.pathname = decodeURIComponent(parsedUrl.pathname).replace(/\/+$/, '') || '/';
        req.cookies = parseCookies(req.headers.cookie);

        // Fichiers statiques
        for (const s of statics) {
          if (req.pathname === s.urlPrefix || req.pathname.startsWith(s.urlPrefix + '/')) {
            const rel = req.pathname.slice(s.urlPrefix.length) || '/index.html';
            const filePath = path.join(s.dir, rel);
            if (filePath.startsWith(path.resolve(s.dir)) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              res.sendFile(filePath);
              return;
            }
          }
        }

        // Corps de requête
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
          const contentType = req.headers['content-type'] || '';
          const raw = await readBody(req);
          if (contentType.includes('application/json')) {
            req.body = raw.length ? JSON.parse(raw.toString('utf8')) : {};
            req.files = {};
          } else if (contentType.includes('application/x-www-form-urlencoded')) {
            req.body = Object.fromEntries(new URLSearchParams(raw.toString('utf8')));
            req.files = {};
          } else if (contentType.includes('multipart/form-data')) {
            const boundaryMatch = contentType.match(/boundary=(.+)$/);
            if (boundaryMatch) {
              const { fields, files } = parseMultipart(raw, boundaryMatch[1]);
              req.body = fields;
              req.files = files;
            } else {
              req.body = {};
              req.files = {};
            }
          } else {
            req.body = {};
            req.files = {};
            req.rawBody = raw;
          }
        } else {
          req.body = {};
          req.files = {};
        }

        const match = routes.find((r) => r.method === req.method && r.regex.test(req.pathname));
        if (!match) {
          if (app._notFound) return app._notFound(req, res);
          res.status(404).sendHtml('<h1>404</h1><p>Page introuvable.</p>');
          return;
        }
        const values = match.regex.exec(req.pathname).slice(1);
        req.params = {};
        match.keys.forEach((key, i) => {
          req.params[key] = decodeURIComponent(values[i]);
        });

        let i = 0;
        const next = (err) => {
          if (err) {
            if (app._error) return app._error(err, req, res);
            console.error(err);
            res.status(500).sendHtml('<h1>500</h1><p>Erreur interne du serveur.</p>');
            return;
          }
          const handler = match.handlers[i++];
          if (!handler) return;
          Promise.resolve(handler(req, res, next)).catch(next);
        };
        next();
      } catch (err) {
        if (err.message === 'PAYLOAD_TOO_LARGE') {
          res.status(413).sendHtml('<h1>413</h1><p>Fichier trop volumineux.</p>');
          return;
        }
        if (app._error) return app._error(err, req, res);
        console.error(err);
        res.status(500).sendHtml('<h1>500</h1><p>Erreur interne du serveur.</p>');
      }
    });
    server.listen(port, cb);
    return server;
  };

  return app;
}
