import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDateTime, badge, icon } from '../lib/render.js';
import { can, ROLE_LABELS } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';
import { hashPassword, randomToken } from '../lib/security.js';

const AVATAR_COLORS = ['#0f6b5c', '#1f5f8b', '#a86b06', '#7a3ca8', '#b3311f', '#1c7a4a'];

export function registerUserRoutes(app) {
  app.get('/utilisateurs', (req, res) => {
    if (!can(req.user.role_code, 'gererUtilisateurs')) return res.status(403).sendHtml('403');
    const users = all(`SELECT u.*, r.code AS role_code FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.created_at DESC`);
    const roles = all(`SELECT * FROM roles ORDER BY id`);
    const canDelete = can(req.user.role_code, 'supprimerUtilisateurs');

    const content = `
      <div class="page-header">
        <div><h1>${icon('user-cog')} Utilisateurs</h1><p>${users.length} compte(s)</p></div>
        <a class="btn btn--primary" href="/utilisateurs/nouveau">${icon('plus')} Nouvel utilisateur</a>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Statut</th><th>Dernière connexion</th><th></th></tr></thead>
          <tbody>
          ${users
            .map(
              (u) => `<tr>
            <td><strong>${h(u.prenom)} ${h(u.nom)}</strong></td>
            <td>${h(u.email)}</td>
            <td>${badge(ROLE_LABELS[u.role_code] || u.role_code, 'info')}</td>
            <td>${badge(u.actif ? 'Actif' : 'Désactivé', u.actif ? 'success' : 'neutral')}</td>
            <td>${u.derniere_connexion ? fmtDateTime(u.derniere_connexion) : 'Jamais'}</td>
            <td class="row">
              <a class="btn btn--sm" href="/utilisateurs/${u.id}/modifier">Modifier</a>
              ${
                canDelete && u.id !== req.user.id
                  ? `<form method="post" action="/utilisateurs/${u.id}/basculer" data-confirm="${u.actif ? 'Désactiver' : 'Réactiver'} ce compte ?">
                <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
                <button class="btn btn--sm ${u.actif ? 'btn--danger' : ''}" type="submit">${u.actif ? 'Désactiver' : 'Réactiver'}</button>
              </form>`
                  : ''
              }
            </td>
          </tr>`
            )
            .join('')}
          </tbody>
        </table>
      </div>
    `;
    renderPage(req, res, { title: 'Utilisateurs', active: '/utilisateurs', content });
  });

  function userForm(user = {}, roles, errors = []) {
    return `
    ${errors.length ? `<div class="error-box">${errors.map(h).join('<br>')}</div>` : ''}
    <div class="field-row">
      <div class="field"><label>Prénom *</label><input name="prenom" required value="${h(user.prenom || '')}"></div>
      <div class="field"><label>Nom *</label><input name="nom" required value="${h(user.nom || '')}"></div>
    </div>
    <div class="field-row">
      <div class="field"><label>E-mail *</label><input type="email" name="email" required value="${h(user.email || '')}"></div>
      <div class="field"><label>Téléphone</label><input name="telephone" value="${h(user.telephone || '')}"></div>
    </div>
    <div class="field">
      <label>Rôle *</label>
      <select name="role_id" required>
        ${roles.map((r) => `<option value="${r.id}" ${user.role_id === r.id ? 'selected' : ''}>${h(ROLE_LABELS[r.code] || r.nom)}</option>`).join('')}
      </select>
    </div>
    `;
  }

  app.get('/utilisateurs/nouveau', (req, res) => {
    if (!can(req.user.role_code, 'gererUtilisateurs')) return res.status(403).sendHtml('403');
    const roles = all(`SELECT * FROM roles ORDER BY id`);
    const content = `
      <div class="page-header"><div><h1>Nouvel utilisateur</h1></div></div>
      <div class="card">
        <form method="post" action="/utilisateurs">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          ${userForm({}, roles)}
          <p class="hint">Un mot de passe temporaire sera généré et affiché après création. L'utilisateur devra le changer à sa première connexion.</p>
          <div class="form-actions">
            <a class="btn" href="/utilisateurs">Annuler</a>
            <button class="btn btn--primary" type="submit">Créer l'utilisateur</button>
          </div>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Nouvel utilisateur', active: '/utilisateurs', content });
  });

  app.post('/utilisateurs', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererUtilisateurs')) return res.status(403).sendHtml('403');
    const b = req.body;
    const roles = all(`SELECT * FROM roles ORDER BY id`);
    const errors = [];
    if (!b.nom || !b.prenom || !b.email || !b.role_id) errors.push('Tous les champs obligatoires doivent être renseignés.');
    const existing = get(`SELECT id FROM users WHERE lower(email) = ?`, [(b.email || '').toLowerCase()]);
    if (existing) errors.push('Un utilisateur avec cet e-mail existe déjà.');
    if (errors.length) {
      const content = `<div class="card">${userForm(b, roles, errors)}</div>`;
      return renderPage(req, res, { title: 'Nouvel utilisateur', active: '/utilisateurs', content });
    }

    const tempPassword = randomToken(6);
    const { hash, salt } = hashPassword(tempPassword);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const result = run(
      `INSERT INTO users (nom, prenom, email, telephone, password_hash, password_salt, role_id, avatar_couleur) VALUES (?,?,?,?,?,?,?,?)`,
      [b.nom, b.prenom, b.email.toLowerCase(), b.telephone || null, hash, salt, b.role_id, color]
    );
    logAudit(req.user.id, 'creation_utilisateur', 'user', result.lastInsertRowid, { email: b.email }, req.socket.remoteAddress);

    const content = `
      <div class="page-header"><div><h1>Utilisateur créé</h1></div></div>
      <div class="card">
        <div class="success-box">Le compte de ${h(b.prenom)} ${h(b.nom)} a été créé avec succès.</div>
        <p><strong>Mot de passe temporaire :</strong> <code style="font-size:16px;background:var(--bg);padding:4px 10px;border-radius:6px">${h(tempPassword)}</code></p>
        <p class="muted">Communiquez ce mot de passe à l'utilisateur par un canal sécurisé. Il pourra le modifier après connexion.</p>
        <a class="btn btn--primary" href="/utilisateurs">Retour à la liste des utilisateurs</a>
      </div>
    `;
    renderPage(req, res, { title: 'Utilisateur créé', active: '/utilisateurs', content });
  });

  app.get('/utilisateurs/:id/modifier', (req, res) => {
    if (!can(req.user.role_code, 'gererUtilisateurs')) return res.status(403).sendHtml('403');
    const user = get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).sendHtml('404');
    const roles = all(`SELECT * FROM roles ORDER BY id`);
    const content = `
      <div class="page-header"><div><h1>Modifier l'utilisateur</h1></div></div>
      <div class="card">
        <form method="post" action="/utilisateurs/${user.id}">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          ${userForm(user, roles)}
          <div class="form-actions">
            <a class="btn" href="/utilisateurs">Annuler</a>
            <button class="btn btn--primary" type="submit">Enregistrer</button>
          </div>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Modifier l\'utilisateur', active: '/utilisateurs', content });
  });

  app.post('/utilisateurs/:id', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererUtilisateurs')) return res.status(403).sendHtml('403');
    const b = req.body;
    run(`UPDATE users SET nom=?, prenom=?, email=?, telephone=?, role_id=?, updated_at=datetime('now') WHERE id=?`, [
      b.nom,
      b.prenom,
      b.email.toLowerCase(),
      b.telephone || null,
      b.role_id,
      req.params.id,
    ]);
    logAudit(req.user.id, 'modification_utilisateur', 'user', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/utilisateurs');
  });

  app.post('/utilisateurs/:id/basculer', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'supprimerUtilisateurs')) return res.status(403).sendHtml('403');
    if (String(req.params.id) === String(req.user.id)) return res.status(400).sendHtml('Vous ne pouvez pas désactiver votre propre compte.');
    const user = get(`SELECT actif FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).sendHtml('404');
    run(`UPDATE users SET actif = ?, updated_at = datetime('now') WHERE id = ?`, [user.actif ? 0 : 1, req.params.id]);
    logAudit(req.user.id, user.actif ? 'desactivation_utilisateur' : 'reactivation_utilisateur', 'user', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/utilisateurs');
  });
}
