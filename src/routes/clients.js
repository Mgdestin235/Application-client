import fs from 'node:fs';
import path from 'node:path';
import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, card, icon, badge } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const TYPE_LABELS = {
  particulier: 'Particulier',
  societe: 'Société',
  etat: 'État',
  ong: 'ONG',
  etablissement_public: 'Établissement public',
};

function requireClientAccess(req, res, next) {
  if (!can(req.user.role_code, 'gererClients') && !can(req.user.role_code, 'voirDossiers')) {
    return res.status(403).sendHtml('<h1>403 — Accès refusé</h1>');
  }
  next();
}

function clientForm(client = {}, errors = []) {
  return `
  ${errors.length ? `<div class="error-box">${errors.map(h).join('<br>')}</div>` : ''}
  <div class="field-row">
    <div class="field">
      <label>Type de client</label>
      <select name="type_client">
        ${Object.entries(TYPE_LABELS)
          .map(([val, label]) => `<option value="${val}" ${client.type_client === val ? 'selected' : ''}>${label}</option>`)
          .join('')}
      </select>
    </div>
    <div class="field">
      <label>Nom / Raison sociale *</label>
      <input name="nom" required value="${h(client.nom || '')}">
    </div>
    <div class="field">
      <label>Prénom</label>
      <input name="prenom" value="${h(client.prenom || '')}">
    </div>
  </div>
  <div class="field-row">
    <div class="field">
      <label>Sexe</label>
      <select name="sexe">
        <option value="" ${!client.sexe ? 'selected' : ''}>—</option>
        <option value="M" ${client.sexe === 'M' ? 'selected' : ''}>Masculin</option>
        <option value="F" ${client.sexe === 'F' ? 'selected' : ''}>Féminin</option>
      </select>
    </div>
    <div class="field">
      <label>Date de naissance</label>
      <input type="date" name="date_naissance" value="${h(client.date_naissance || '')}">
    </div>
    <div class="field">
      <label>Nationalité</label>
      <input name="nationalite" value="${h(client.nationalite || 'Tchadienne')}">
    </div>
  </div>
  <div class="field-row">
    <div class="field">
      <label>Profession</label>
      <input name="profession" value="${h(client.profession || '')}">
    </div>
    <div class="field">
      <label>Téléphone</label>
      <input name="telephone" value="${h(client.telephone || '')}">
    </div>
    <div class="field">
      <label>E-mail</label>
      <input type="email" name="email" value="${h(client.email || '')}">
    </div>
  </div>
  <div class="field-row">
    <div class="field">
      <label>Ville</label>
      <input name="ville" value="${h(client.ville || '')}">
    </div>
    <div class="field">
      <label>Pièce d'identité (numéro)</label>
      <input name="piece_identite" value="${h(client.piece_identite || '')}">
    </div>
  </div>
  <div class="field">
    <label>Adresse</label>
    <input name="adresse" value="${h(client.adresse || '')}">
  </div>
  <div class="field">
    <label>Observations</label>
    <textarea name="observations">${h(client.observations || '')}</textarea>
  </div>
  `;
}

export function registerClientRoutes(app) {
  app.get('/clients', requireClientAccess, (req, res) => {
    const search = (req.query.q || '').trim();
    let rows;
    if (search) {
      const like = `%${search}%`;
      rows = all(
        `SELECT * FROM clients WHERE statut = 'actif' AND (nom LIKE ? OR prenom LIKE ? OR telephone LIKE ? OR email LIKE ?) ORDER BY created_at DESC LIMIT 200`,
        [like, like, like, like]
      );
    } else {
      rows = all(`SELECT * FROM clients WHERE statut = 'actif' ORDER BY created_at DESC LIMIT 200`);
    }
    const canManage = can(req.user.role_code, 'gererClients');

    const content = `
      <div class="page-header">
        <div>
          <h1>Clients</h1>
          <p>${rows.length} client(s) actif(s)</p>
        </div>
        <div class="row">
          <form method="get" style="min-width:260px">
            <input type="search" name="q" placeholder="Rechercher un client…" value="${h(search)}">
          </form>
          ${canManage ? `<a class="btn btn--primary" href="/clients/nouveau">${icon('plus')} Nouveau client</a>` : ''}
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nom</th><th>Type</th><th>Téléphone</th><th>Ville</th><th>Ajouté le</th><th></th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map(
                      (c) => `<tr>
                <td><a href="/clients/${c.id}"><strong>${h(c.nom)} ${h(c.prenom || '')}</strong></a></td>
                <td>${badge(TYPE_LABELS[c.type_client] || c.type_client, 'info')}</td>
                <td>${h(c.telephone || '—')}</td>
                <td>${h(c.ville || '—')}</td>
                <td>${fmtDate(c.created_at)}</td>
                <td><a class="btn btn--sm" href="/clients/${c.id}">Ouvrir</a></td>
              </tr>`
                    )
                    .join('')
                : `<tr><td colspan="6" class="table-empty">Aucun client trouvé.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    `;
    renderPage(req, res, { title: 'Clients', active: '/clients', content });
  });

  app.get('/clients/nouveau', requireClientAccess, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    const content = `
      <div class="page-header"><div><h1>Nouveau client</h1><p>Créer une fiche client</p></div></div>
      <div class="card">
        <form method="post" action="/clients" enctype="multipart/form-data">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          ${clientForm()}
          <div class="field">
            <label>Photo (optionnel)</label>
            <input type="file" name="photo" accept="image/*">
          </div>
          <div class="form-actions">
            <a class="btn" href="/clients">Annuler</a>
            <button class="btn btn--primary" type="submit">Enregistrer le client</button>
          </div>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Nouveau client', active: '/clients', content });
  });

  app.post('/clients', requireClientAccess, requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    const b = req.body;
    const errors = [];
    if (!b.nom || !b.nom.trim()) errors.push('Le nom est obligatoire.');
    if (errors.length) {
      const content = `<div class="card">${clientForm(b, errors)}</div>`;
      return renderPage(req, res, { title: 'Nouveau client', active: '/clients', content });
    }

    let photoPath = null;
    if (req.files && req.files.photo && req.files.photo.size > 0) {
      const filename = `${Date.now()}-${req.files.photo.filename}`.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.files.photo.buffer);
      photoPath = `/fichiers/${filename}`;
    }

    const result = run(
      `INSERT INTO clients (type_client, nom, prenom, sexe, date_naissance, nationalite, profession, telephone, email, adresse, ville, piece_identite, observations, photo_path, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        b.type_client || 'particulier',
        b.nom.trim(),
        b.prenom || null,
        b.sexe || null,
        b.date_naissance || null,
        b.nationalite || null,
        b.profession || null,
        b.telephone || null,
        b.email || null,
        b.adresse || null,
        b.ville || null,
        b.piece_identite || null,
        b.observations || null,
        photoPath,
        req.user.id,
      ]
    );
    logAudit(req.user.id, 'creation_client', 'client', result.lastInsertRowid, { nom: b.nom }, req.socket.remoteAddress);
    res.redirect(`/clients/${result.lastInsertRowid}`);
  });

  app.get('/clients/:id', requireClientAccess, (req, res) => {
    const client = get(`SELECT * FROM clients WHERE id = ?`, [req.params.id]);
    if (!client) return res.status(404).sendHtml('<h1>404</h1><p>Client introuvable.</p>');

    const dossiers = all(`SELECT * FROM dossiers WHERE client_id = ? ORDER BY created_at DESC`, [client.id]);
    const documents = all(`SELECT * FROM documents WHERE client_id = ? ORDER BY created_at DESC`, [client.id]);
    const canManage = can(req.user.role_code, 'gererClients');

    const content = `
      <div class="page-header">
        <div>
          <h1>${h(client.nom)} ${h(client.prenom || '')}</h1>
          <p>${badge(TYPE_LABELS[client.type_client] || client.type_client, 'info')} · Client depuis le ${fmtDate(client.created_at)}</p>
        </div>
        <div class="row">
          ${canManage ? `<a class="btn" href="/clients/${client.id}/modifier">Modifier</a>` : ''}
          ${can(req.user.role_code, 'creerDossier') ? `<a class="btn btn--primary" href="/dossiers/nouveau?client_id=${client.id}">${icon('plus')} Nouveau dossier</a>` : ''}
        </div>
      </div>

      <div class="grid grid--2">
        <div class="card">
          <h3>Coordonnées</h3>
          <div class="stack" style="font-size:13.5px">
            <div><span class="muted">Téléphone :</span> ${h(client.telephone || '—')}</div>
            <div><span class="muted">E-mail :</span> ${h(client.email || '—')}</div>
            <div><span class="muted">Adresse :</span> ${h(client.adresse || '—')} ${h(client.ville || '')}</div>
            <div><span class="muted">Nationalité :</span> ${h(client.nationalite || '—')}</div>
            <div><span class="muted">Profession :</span> ${h(client.profession || '—')}</div>
            <div><span class="muted">Pièce d'identité :</span> ${h(client.piece_identite || '—')}</div>
          </div>
          ${client.observations ? `<hr class="divider"><div><span class="muted">Observations :</span><p>${h(client.observations)}</p></div>` : ''}
        </div>

        <div class="card">
          <h3>Documents</h3>
          ${
            documents.length
              ? `<div class="link-list">${documents.map((d) => `<a href="/fichiers/${path.basename(d.chemin)}" target="_blank">${h(d.nom_fichier)} <span class="muted" style="font-size:11.5px">(${fmtDate(d.created_at)})</span></a>`).join('')}</div>`
              : `<p class="muted">Aucun document téléversé.</p>`
          }
          <form method="post" action="/clients/${client.id}/documents" enctype="multipart/form-data" style="margin-top:14px">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="row">
              <input type="file" name="document" required>
              <button class="btn btn--sm" type="submit">Téléverser</button>
            </div>
          </form>
        </div>
      </div>

      <div class="card" style="margin-top:20px">
        <h3>Dossiers (${dossiers.length})</h3>
        ${
          dossiers.length
            ? `<div class="table-wrap"><table><thead><tr><th>Numéro</th><th>Titre</th><th>Domaine</th><th>Statut</th><th></th></tr></thead><tbody>
              ${dossiers
                .map(
                  (d) => `<tr>
                <td>${h(d.numero)}</td><td>${h(d.titre)}</td><td>${h(d.domaine_juridique)}</td>
                <td>${badge(d.statut, 'neutral')}</td>
                <td><a class="btn btn--sm" href="/dossiers/${d.id}">Ouvrir</a></td>
              </tr>`
                )
                .join('')}
            </tbody></table></div>`
            : `<p class="muted">Aucun dossier pour ce client.</p>`
        }
      </div>
    `;
    renderPage(req, res, { title: `${client.nom} ${client.prenom || ''}`, active: '/clients', content });
  });

  app.get('/clients/:id/modifier', requireClientAccess, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    const client = get(`SELECT * FROM clients WHERE id = ?`, [req.params.id]);
    if (!client) return res.status(404).sendHtml('<h1>404</h1>');
    const content = `
      <div class="page-header"><div><h1>Modifier le client</h1></div></div>
      <div class="card">
        <form method="post" action="/clients/${client.id}">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          ${clientForm(client)}
          <div class="form-actions">
            <a class="btn" href="/clients/${client.id}">Annuler</a>
            <button class="btn btn--primary" type="submit">Enregistrer</button>
          </div>
        </form>
        <hr class="divider">
        <form method="post" action="/clients/${client.id}/archiver" data-confirm="Archiver ce client ?">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          <button class="btn btn--danger btn--sm" type="submit">Archiver ce client</button>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Modifier le client', active: '/clients', content });
  });

  app.post('/clients/:id', requireClientAccess, requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    const b = req.body;
    run(
      `UPDATE clients SET type_client=?, nom=?, prenom=?, sexe=?, date_naissance=?, nationalite=?, profession=?, telephone=?, email=?, adresse=?, ville=?, piece_identite=?, observations=?, updated_at=datetime('now') WHERE id=?`,
      [
        b.type_client || 'particulier',
        b.nom,
        b.prenom || null,
        b.sexe || null,
        b.date_naissance || null,
        b.nationalite || null,
        b.profession || null,
        b.telephone || null,
        b.email || null,
        b.adresse || null,
        b.ville || null,
        b.piece_identite || null,
        b.observations || null,
        req.params.id,
      ]
    );
    logAudit(req.user.id, 'modification_client', 'client', req.params.id, null, req.socket.remoteAddress);
    res.redirect(`/clients/${req.params.id}`);
  });

  app.post('/clients/:id/archiver', requireClientAccess, requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    run(`UPDATE clients SET statut = 'archive', updated_at = datetime('now') WHERE id = ?`, [req.params.id]);
    logAudit(req.user.id, 'archivage_client', 'client', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/clients');
  });

  app.post('/clients/:id/documents', requireClientAccess, requireCsrf, (req, res) => {
    const client = get(`SELECT id FROM clients WHERE id = ?`, [req.params.id]);
    if (!client) return res.status(404).sendHtml('404');
    if (!req.files || !req.files.document) return res.redirect(`/clients/${req.params.id}`);
    const f = req.files.document;
    const filename = `${Date.now()}-${f.filename}`.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), f.buffer);
    run(
      `INSERT INTO documents (client_id, nom_fichier, chemin, type_mime, taille, categorie, uploaded_by) VALUES (?,?,?,?,?,?,?)`,
      [req.params.id, f.filename, filename, f.mimetype, f.size, 'autre', req.user.id]
    );
    res.redirect(`/clients/${req.params.id}`);
  });
}
