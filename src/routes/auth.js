import { get, run } from '../db/index.js';
import { verifyPassword, randomToken, sign } from '../lib/security.js';
import { authLayout, h, icon } from '../lib/render.js';
import { logAudit, SESSION_SECRET_VALUE, SESSION_COOKIE_NAME } from '../middleware/auth.js';

const SESSION_DAYS = 7;

function loginPage({ error, email, next: nextUrl }) {
  return authLayout({
    title: 'Connexion',
    content: `
    <div class="auth-card">
      <div class="auth-card__brand">
        ${icon('scale', 'brand-icon')}
        <strong>Thémis Tchad</strong>
        <small>Plateforme de gestion de cabinets d'avocats</small>
      </div>
      ${error ? `<div class="error-box">${h(error)}</div>` : ''}
      <form method="post" action="/connexion">
        <input type="hidden" name="next" value="${h(nextUrl || '')}">
        <div class="field">
          <label for="email">Adresse e-mail</label>
          <input type="email" id="email" name="email" required autofocus value="${h(email || '')}">
        </div>
        <div class="field">
          <label for="password">Mot de passe</label>
          <input type="password" id="password" name="password" required>
        </div>
        <button class="btn btn--primary btn--block" type="submit">Se connecter</button>
      </form>
      <p class="hint" style="margin-top:16px;text-align:center">Accès réservé au personnel autorisé du cabinet.</p>
    </div>
    <p class="auth-footer">Thémis Tchad &middot; République du Tchad &middot; Espace OHADA</p>
    `,
  });
}

export function registerAuthRoutes(app) {
  app.get('/connexion', (req, res) => {
    if (req.user) return res.redirect('/');
    res.sendHtml(loginPage({ email: req.query.email, next: req.query.next }));
  });

  app.post('/connexion', (req, res) => {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const nextUrl = req.body.next && req.body.next.startsWith('/') ? req.body.next : '/';

    const user = get(`SELECT u.*, r.code AS role_code FROM users u JOIN roles r ON r.id = u.role_id WHERE lower(u.email) = ?`, [email]);
    if (!user || !user.actif || !verifyPassword(password, user.password_salt, user.password_hash)) {
      logAudit(user ? user.id : null, 'connexion_echec', 'user', user ? user.id : null, { email }, req.socket.remoteAddress);
      res.status(401);
      return res.sendHtml(loginPage({ error: 'Identifiants incorrects ou compte désactivé.', email, next: nextUrl }));
    }

    const sessionId = randomToken(24);
    const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    run(`INSERT INTO sessions (id, user_id, ip, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)`, [
      sessionId,
      user.id,
      req.socket.remoteAddress || '',
      req.headers['user-agent'] || '',
      expires.toISOString(),
    ]);
    run(`UPDATE users SET derniere_connexion = datetime('now') WHERE id = ?`, [user.id]);
    logAudit(user.id, 'connexion_reussie', 'user', user.id, null, req.socket.remoteAddress);

    res.setCookie(SESSION_COOKIE_NAME, sign(sessionId, SESSION_SECRET_VALUE), {
      maxAge: SESSION_DAYS * 24 * 60 * 60,
      expires,
    });
    res.redirect(nextUrl);
  });

  app.post('/deconnexion', (req, res) => {
    if (req.sessionId) {
      run(`UPDATE sessions SET revoked = 1 WHERE id = ?`, [req.sessionId]);
      if (req.user) logAudit(req.user.id, 'deconnexion', 'user', req.user.id, null, req.socket.remoteAddress);
    }
    res.clearCookie(SESSION_COOKIE_NAME);
    res.redirect('/connexion');
  });
}
