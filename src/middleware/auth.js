import { get, run } from '../db/index.js';
import { unsign, csrfToken, verifyCsrf } from '../lib/security.js';

const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';
const SESSION_COOKIE = 'sid';

export function loadSession(req, res, next) {
  const raw = req.cookies[SESSION_COOKIE];
  req.user = null;
  req.sessionId = null;
  if (raw) {
    const sessionId = unsign(raw, SESSION_SECRET);
    if (sessionId) {
      const session = get(
        `SELECT * FROM sessions WHERE id = ? AND revoked = 0 AND expires_at > datetime('now')`,
        [sessionId]
      );
      if (session) {
        const user = get(
          `SELECT u.*, r.code AS role_code, r.nom AS role_nom
           FROM users u JOIN roles r ON r.id = u.role_id
           WHERE u.id = ? AND u.actif = 1`,
          [session.user_id]
        );
        if (user) {
          req.user = user;
          req.sessionId = sessionId;
        }
      }
    }
  }
  req.csrfToken = req.sessionId ? csrfToken(req.sessionId, SESSION_SECRET) : null;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.status(401).json({ error: 'Non authentifié' });
    }
    return res.redirect('/connexion?next=' + encodeURIComponent(req.pathname));
  }
  next();
}

export function requireCsrf(req, res, next) {
  const token = req.body._csrf || req.headers['x-csrf-token'];
  if (!req.sessionId || !verifyCsrf(req.sessionId, SESSION_SECRET, token)) {
    return res.status(403).sendHtml('<h1>403</h1><p>Jeton de sécurité invalide. Rechargez la page et réessayez.</p>');
  }
  next();
}

export function logAudit(userId, action, entiteType, entiteId, details, ip) {
  run(
    `INSERT INTO audit_log (user_id, action, entite_type, entite_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)`,
    [userId || null, action, entiteType || null, entiteId || null, details ? JSON.stringify(details) : null, ip || null]
  );
}

export const SESSION_SECRET_VALUE = SESSION_SECRET;
export const SESSION_COOKIE_NAME = SESSION_COOKIE;
