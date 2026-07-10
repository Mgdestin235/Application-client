import fs from 'node:fs';
import path from 'node:path';
import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, icon, badge, STATUT_DOSSIER_TONE } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const DOMAINES = { civil: 'Civil', commercial: 'Commercial', social: 'Social', penal: 'Pénal', administratif: 'Administratif' };
export const TYPES_PROCEDURE = { instance: 'Instance', appel: 'Appel', cassation: 'Cassation', refere: 'Référé / Urgence' };
export const STATUTS = {
  en_preparation: 'En préparation',
  en_cours: 'En cours',
  suspendu: 'Suspendu',
  juge: 'Jugé',
  clos: 'Clos',
};

function genererNumero() {
  const year = new Date().getFullYear();
  const row = get(`SELECT COUNT(*) AS n FROM dossiers WHERE numero LIKE ?`, [`DOS-${year}-%`]);
  const seq = String((row?.n || 0) + 1).padStart(4, '0');
  return `DOS-${year}-${seq}`;
}

function optionList(map, selected) {
  return Object.entries(map)
    .map(([val, label]) => `<option value="${val}" ${val === selected ? 'selected' : ''}>${label}</option>`)
    .join('');
}

function canSeeDossier(req, dossier) {
  const role = req.user.role_code;
  if (['administrateur', 'associe', 'secretaire'].includes(role)) return true;
  if (role === 'stagiaire') {
    if (dossier.avocat_responsable_id === req.user.id) return true;
    const acces = get(`SELECT 1 FROM dossier_acces WHERE dossier_id = ? AND user_id = ?`, [dossier.id, req.user.id]);
    return !!acces;
  }
  return false;
}

export function registerDossierRoutes(app) {
  app.get('/dossiers', (req, res) => {
    if (!can(req.user.role_code, 'voirDossiers')) return res.status(403).sendHtml('403');
    const search = (req.query.q || '').trim();
    const statutFilter = req.query.statut || '';
    let sql = `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom, u.nom AS avocat_nom, u.prenom AS avocat_prenom
               FROM dossiers d JOIN clients c ON c.id = d.client_id LEFT JOIN users u ON u.id = d.avocat_responsable_id
               WHERE d.statut != 'archive'`;
    const params = [];
    if (search) {
      sql += ` AND (d.numero LIKE ? OR d.titre LIKE ? OR c.nom LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (statutFilter) {
      sql += ` AND d.statut = ?`;
      params.push(statutFilter);
    }
    if (req.user.role_code === 'stagiaire') {
      sql += ` AND (d.avocat_responsable_id = ? OR d.id IN (SELECT dossier_id FROM dossier_acces WHERE user_id = ?))`;
      params.push(req.user.id, req.user.id);
    }
    sql += ` ORDER BY d.updated_at DESC LIMIT 300`;
    const rows = all(sql, params);

    const content = `
      <div class="page-header">
        <div><h1>Dossiers & procédures</h1><p>${rows.length} dossier(s)</p></div>
        <div class="row">
          <form method="get" class="row">
            <input type="search" name="q" placeholder="Rechercher…" value="${h(search)}">
            <select name="statut" onchange="this.form.submit()">
              <option value="">Tous statuts</option>
              ${optionList(STATUTS, statutFilter)}
            </select>
          </form>
          ${can(req.user.role_code, 'creerDossier') ? `<a class="btn btn--primary" href="/dossiers/nouveau">${icon('plus')} Nouveau dossier</a>` : ''}
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Numéro</th><th>Client</th><th>Titre</th><th>Domaine</th><th>Procédure</th><th>Avocat</th><th>Statut</th><th></th></tr></thead>
          <tbody>
          ${
            rows.length
              ? rows
                  .map((d) => {
                    const [label, tone] = STATUT_DOSSIER_TONE[d.statut] || [d.statut, 'neutral'];
                    return `<tr>
                <td><a href="/dossiers/${d.id}"><strong>${h(d.numero)}</strong></a> ${d.urgent ? badge('Urgent', 'danger') : ''}</td>
                <td>${h(d.client_nom)} ${h(d.client_prenom || '')}</td>
                <td class="wrap">${h(d.titre)}</td>
                <td>${DOMAINES[d.domaine_juridique] || h(d.domaine_juridique)}</td>
                <td>${TYPES_PROCEDURE[d.type_procedure] || h(d.type_procedure)}</td>
                <td>${d.avocat_nom ? h(d.avocat_prenom) + ' ' + h(d.avocat_nom) : '—'}</td>
                <td>${badge(label, tone)}</td>
                <td><a class="btn btn--sm" href="/dossiers/${d.id}">Ouvrir</a></td>
              </tr>`;
                  })
                  .join('')
              : `<tr><td colspan="8" class="table-empty">Aucun dossier.</td></tr>`
          }
          </tbody>
        </table>
      </div>
    `;
    renderPage(req, res, { title: 'Dossiers & procédures', active: '/dossiers', content });
  });

  app.get('/dossiers/nouveau', (req, res) => {
    if (!can(req.user.role_code, 'creerDossier')) return res.status(403).sendHtml('403');
    const clients = all(`SELECT id, nom, prenom FROM clients WHERE statut = 'actif' ORDER BY nom`);
    const avocats = all(`SELECT u.id, u.nom, u.prenom FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code IN ('administrateur','associe') AND u.actif = 1`);
    const preselect = req.query.client_id || '';
    const content = `
      <div class="page-header"><div><h1>Nouveau dossier</h1><p>Ouvrir un nouveau dossier / procédure</p></div></div>
      <div class="card">
        <form method="post" action="/dossiers">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          <div class="field-row">
            <div class="field">
              <label>Client *</label>
              <select name="client_id" required>
                <option value="">— Sélectionner —</option>
                ${clients.map((c) => `<option value="${c.id}" ${String(c.id) === String(preselect) ? 'selected' : ''}>${h(c.nom)} ${h(c.prenom || '')}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Avocat responsable</label>
              <select name="avocat_responsable_id">
                <option value="">— Non assigné —</option>
                ${avocats.map((u) => `<option value="${u.id}">${h(u.prenom)} ${h(u.nom)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label>Titre du dossier *</label>
            <input name="titre" required placeholder="Ex : Litige commercial - Société X c/ Société Y">
          </div>
          <div class="field">
            <label>Description du litige</label>
            <textarea name="description"></textarea>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Domaine juridique *</label>
              <select name="domaine_juridique" required>${optionList(DOMAINES)}</select>
            </div>
            <div class="field">
              <label>Type de procédure *</label>
              <select name="type_procedure" required>${optionList(TYPES_PROCEDURE)}</select>
            </div>
            <div class="field">
              <label>Juridiction</label>
              <input name="juridiction" placeholder="Ex : Tribunal de Grande Instance de N'Djaména">
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Date d'ouverture</label>
              <input type="date" name="date_ouverture" value="${new Date().toISOString().slice(0, 10)}">
            </div>
            <div class="field" style="align-self:center">
              <label style="display:flex;align-items:center;gap:8px;margin-top:22px">
                <input type="checkbox" name="urgent" value="1" style="width:auto"> Marquer comme urgent
              </label>
            </div>
          </div>
          <div class="form-actions">
            <a class="btn" href="/dossiers">Annuler</a>
            <button class="btn btn--primary" type="submit">Créer le dossier</button>
          </div>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Nouveau dossier', active: '/dossiers', content });
  });

  app.post('/dossiers', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'creerDossier')) return res.status(403).sendHtml('403');
    const b = req.body;
    if (!b.client_id || !b.titre) return res.status(400).sendHtml('<p>Champs obligatoires manquants.</p>');
    const numero = genererNumero();
    const result = run(
      `INSERT INTO dossiers (numero, client_id, titre, description, domaine_juridique, type_procedure, juridiction, avocat_responsable_id, date_ouverture, urgent, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        numero,
        b.client_id,
        b.titre,
        b.description || null,
        b.domaine_juridique,
        b.type_procedure,
        b.juridiction || null,
        b.avocat_responsable_id || null,
        b.date_ouverture || new Date().toISOString().slice(0, 10),
        b.urgent ? 1 : 0,
        req.user.id,
      ]
    );
    run(`INSERT INTO honoraires (dossier_id, montant_total, created_by) VALUES (?, 0, ?)`, [result.lastInsertRowid, req.user.id]);
    logAudit(req.user.id, 'creation_dossier', 'dossier', result.lastInsertRowid, { numero }, req.socket.remoteAddress);
    res.redirect(`/dossiers/${result.lastInsertRowid}`);
  });

  app.get('/dossiers/:id', (req, res) => {
    const dossier = get(
      `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom, u.nom AS avocat_nom, u.prenom AS avocat_prenom
       FROM dossiers d JOIN clients c ON c.id = d.client_id LEFT JOIN users u ON u.id = d.avocat_responsable_id
       WHERE d.id = ?`,
      [req.params.id]
    );
    if (!dossier) return res.status(404).sendHtml('<h1>404</h1><p>Dossier introuvable.</p>');
    if (!canSeeDossier(req, dossier)) return res.status(403).sendHtml('<h1>403</h1><p>Accès restreint à ce dossier.</p>');

    const audiences = all(`SELECT * FROM audiences WHERE dossier_id = ? ORDER BY date_audience DESC`, [dossier.id]);
    const temoins = all(`SELECT * FROM temoins WHERE dossier_id = ? ORDER BY created_at DESC`, [dossier.id]);
    const actes = all(`SELECT * FROM actes WHERE dossier_id = ? ORDER BY created_at DESC`, [dossier.id]);
    const documents = all(`SELECT * FROM documents WHERE dossier_id = ? ORDER BY created_at DESC`, [dossier.id]);
    const enfants = all(`SELECT * FROM dossiers WHERE dossier_parent_id = ?`, [dossier.id]);

    const [statutLabel, statutTone] = STATUT_DOSSIER_TONE[dossier.statut] || [dossier.statut, 'neutral'];
    const canModify = can(req.user.role_code, 'modifierDossier');
    const canDelete = can(req.user.role_code, 'supprimerDossier');
    const canFinance = can(req.user.role_code, 'voirFinances');

    let financeBlock = '';
    if (canFinance) {
      const honoraires = get(`SELECT * FROM honoraires WHERE dossier_id = ?`, [dossier.id]);
      const recouvre = get(`SELECT COALESCE(SUM(montant),0) AS s FROM paiements WHERE dossier_id = ?`, [dossier.id]).s;
      const total = honoraires ? honoraires.montant_total : 0;
      const restant = Math.max(total - recouvre, 0);
      financeBlock = `
      <div class="card" style="margin-top:20px">
        <h3>Situation financière</h3>
        <div class="grid grid--3">
          <div><span class="muted">Honoraires</span><div style="font-size:18px;font-weight:700">${total.toLocaleString('fr-FR')} FCFA</div></div>
          <div><span class="muted">Recouvré</span><div style="font-size:18px;font-weight:700;color:var(--success)">${recouvre.toLocaleString('fr-FR')} FCFA</div></div>
          <div><span class="muted">Restant</span><div style="font-size:18px;font-weight:700;color:${restant > 0 ? 'var(--danger)' : 'var(--success)'}">${restant.toLocaleString('fr-FR')} FCFA</div></div>
        </div>
        <div style="margin-top:12px"><a class="btn btn--sm" href="/finances?dossier_id=${dossier.id}">Gérer les paiements</a></div>
      </div>`;
    }

    const content = `
      <div class="page-header">
        <div>
          <h1>${h(dossier.numero)} ${dossier.urgent ? badge('Urgent', 'danger') : ''}</h1>
          <p>${h(dossier.titre)} — ${h(dossier.client_nom)} ${h(dossier.client_prenom || '')}</p>
        </div>
        <div class="row">
          ${badge(statutLabel, statutTone)}
          ${can(req.user.role_code, 'redigerActes') || can(req.user.role_code, 'preparerBrouillonActes') ? `<a class="btn btn--primary" href="/actes/nouveau?dossier_id=${dossier.id}">${icon('plus')} Nouvel acte</a>` : ''}
        </div>
      </div>

      <div class="grid grid--2">
        <div class="card">
          <h3>Informations générales</h3>
          <div class="stack" style="font-size:13.5px">
            <div><span class="muted">Domaine :</span> ${DOMAINES[dossier.domaine_juridique] || h(dossier.domaine_juridique)}</div>
            <div><span class="muted">Procédure :</span> ${TYPES_PROCEDURE[dossier.type_procedure] || h(dossier.type_procedure)}</div>
            <div><span class="muted">Juridiction :</span> ${h(dossier.juridiction || '—')}</div>
            <div><span class="muted">Avocat responsable :</span> ${dossier.avocat_nom ? h(dossier.avocat_prenom) + ' ' + h(dossier.avocat_nom) : '—'}</div>
            <div><span class="muted">Date d'ouverture :</span> ${fmtDate(dossier.date_ouverture)}</div>
            <div><span class="muted">Client :</span> <a href="/clients/${dossier.client_id}">${h(dossier.client_nom)} ${h(dossier.client_prenom || '')}</a></div>
          </div>
          ${dossier.description ? `<hr class="divider"><p>${h(dossier.description)}</p>` : ''}
          ${
            canModify
              ? `<hr class="divider">
          <form method="post" action="/dossiers/${dossier.id}/statut" class="row">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <select name="statut" style="max-width:220px">${optionList(STATUTS, dossier.statut)}</select>
            <button class="btn btn--sm" type="submit">Changer le statut</button>
          </form>`
              : ''
          }
          ${
            canDelete
              ? `<form method="post" action="/dossiers/${dossier.id}/archiver" data-confirm="Archiver ce dossier ?" style="margin-top:10px">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <button class="btn btn--danger btn--sm" type="submit">Archiver le dossier</button>
          </form>`
              : ''
          }
        </div>

        <div class="card">
          <h3>Audiences (${audiences.length})</h3>
          ${
            audiences.length
              ? `<div class="stack">${audiences
                  .map(
                    (a) => `<div class="row row--between" style="padding:8px 0;border-bottom:1px solid var(--border);font-size:13px">
              <div>${fmtDate(a.date_audience)} ${h(a.heure || '')} — ${h(a.type_audience || '')}</div>
              ${badge(a.statut, a.statut === 'tenue' ? 'success' : a.statut === 'annulee' ? 'danger' : 'info')}
            </div>`
                  )
                  .join('')}</div>`
              : `<p class="muted">Aucune audience programmée.</p>`
          }
          ${
            can(req.user.role_code, 'gererAudiences')
              ? `<form method="post" action="/dossiers/${dossier.id}/audiences" style="margin-top:14px" class="stack">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="field-row">
              <div class="field"><label>Date</label><input type="date" name="date_audience" required></div>
              <div class="field"><label>Heure</label><input type="time" name="heure"></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Type</label><input name="type_audience" placeholder="Mise en état, plaidoirie…"></div>
              <div class="field"><label>Salle</label><input name="salle"></div>
            </div>
            <button class="btn btn--sm" type="submit">Programmer l'audience</button>
          </form>`
              : ''
          }
        </div>
      </div>

      ${financeBlock}

      <div class="grid grid--2" style="margin-top:20px">
        <div class="card">
          <h3>Actes juridiques (${actes.length})</h3>
          ${
            actes.length
              ? `<div class="link-list">${actes.map((a) => `<a href="/actes/${a.id}">${h(a.titre)} ${badge(a.statut, a.statut === 'final' ? 'success' : 'neutral')}</a>`).join('')}</div>`
              : `<p class="muted">Aucun acte rédigé pour ce dossier.</p>`
          }
        </div>

        <div class="card">
          <h3>Témoins (${temoins.length})</h3>
          ${
            temoins.length
              ? `<div class="stack">${temoins.map((t) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);font-size:13px"><strong>${h(t.nom)} ${h(t.prenom || '')}</strong> — ${h(t.profession || '')}<div class="muted">${h(t.telephone || '')}</div></div>`).join('')}</div>`
              : `<p class="muted">Aucun témoin enregistré.</p>`
          }
          ${
            can(req.user.role_code, 'gererClients')
              ? `<form method="post" action="/dossiers/${dossier.id}/temoins" style="margin-top:14px" class="stack">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="field-row">
              <div class="field"><label>Nom</label><input name="nom" required></div>
              <div class="field"><label>Prénom</label><input name="prenom"></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Profession</label><input name="profession"></div>
              <div class="field"><label>Téléphone</label><input name="telephone"></div>
            </div>
            <div class="field"><label>Déclaration</label><textarea name="declaration"></textarea></div>
            <button class="btn btn--sm" type="submit">Ajouter le témoin</button>
          </form>`
              : ''
          }
        </div>
      </div>

      <div class="card" style="margin-top:20px">
        <h3>Documents & pièces (${documents.length})</h3>
        ${
          documents.length
            ? `<div class="link-list">${documents.map((d) => `<a href="/fichiers/${path.basename(d.chemin)}" target="_blank">${h(d.nom_fichier)} <span class="muted" style="font-size:11.5px">(${fmtDate(d.created_at)})</span></a>`).join('')}</div>`
            : `<p class="muted">Aucun document.</p>`
        }
        ${
          can(req.user.role_code, 'televerserDocuments')
            ? `<form method="post" action="/dossiers/${dossier.id}/documents" enctype="multipart/form-data" style="margin-top:14px" class="row">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          <select name="categorie">
            <option value="preuve">Preuve</option>
            <option value="jugement">Jugement / Ordonnance</option>
            <option value="correspondance">Correspondance</option>
            <option value="autre">Autre</option>
          </select>
          <input type="file" name="document" required>
          <button class="btn btn--sm" type="submit">Téléverser</button>
        </form>`
            : ''
        }
      </div>
    `;
    renderPage(req, res, { title: dossier.numero, active: '/dossiers', content });
  });

  app.post('/dossiers/:id/statut', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'modifierDossier')) return res.status(403).sendHtml('403');
    const statut = req.body.statut;
    if (!Object.keys(STATUTS).includes(statut)) return res.status(400).sendHtml('Statut invalide');
    run(`UPDATE dossiers SET statut = ?, date_cloture = CASE WHEN ? IN ('clos','juge') THEN date('now') ELSE date_cloture END, updated_at = datetime('now') WHERE id = ?`, [statut, statut, req.params.id]);
    logAudit(req.user.id, 'changement_statut_dossier', 'dossier', req.params.id, { statut }, req.socket.remoteAddress);
    res.redirect(`/dossiers/${req.params.id}`);
  });

  app.post('/dossiers/:id/archiver', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'supprimerDossier')) return res.status(403).sendHtml('403');
    run(`UPDATE dossiers SET statut = 'archive', archived_at = datetime('now'), archived_by = ?, updated_at = datetime('now') WHERE id = ?`, [req.user.id, req.params.id]);
    logAudit(req.user.id, 'archivage_dossier', 'dossier', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/archives');
  });

  app.post('/dossiers/:id/audiences', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererAudiences')) return res.status(403).sendHtml('403');
    const b = req.body;
    run(
      `INSERT INTO audiences (dossier_id, date_audience, heure, type_audience, salle, created_by) VALUES (?,?,?,?,?,?)`,
      [req.params.id, b.date_audience, b.heure || null, b.type_audience || null, b.salle || null, req.user.id]
    );
    const dossier = get(`SELECT numero, avocat_responsable_id FROM dossiers WHERE id = ?`, [req.params.id]);
    if (dossier?.avocat_responsable_id) {
      run(`INSERT INTO notifications (user_id, titre, message, type_notif, lien) VALUES (?,?,?,?,?)`, [
        dossier.avocat_responsable_id,
        'Nouvelle audience programmée',
        `${dossier.numero} — audience le ${b.date_audience}`,
        'audience',
        `/dossiers/${req.params.id}`,
      ]);
    }
    res.redirect(`/dossiers/${req.params.id}`);
  });

  app.post('/dossiers/:id/temoins', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'gererClients')) return res.status(403).sendHtml('403');
    const b = req.body;
    run(
      `INSERT INTO temoins (dossier_id, nom, prenom, profession, telephone, declaration) VALUES (?,?,?,?,?,?)`,
      [req.params.id, b.nom, b.prenom || null, b.profession || null, b.telephone || null, b.declaration || null]
    );
    res.redirect(`/dossiers/${req.params.id}`);
  });

  app.post('/dossiers/:id/documents', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'televerserDocuments')) return res.status(403).sendHtml('403');
    if (!req.files || !req.files.document) return res.redirect(`/dossiers/${req.params.id}`);
    const f = req.files.document;
    const filename = `${Date.now()}-${f.filename}`.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), f.buffer);
    run(
      `INSERT INTO documents (dossier_id, nom_fichier, chemin, type_mime, taille, categorie, uploaded_by) VALUES (?,?,?,?,?,?,?)`,
      [req.params.id, f.filename, filename, f.mimetype, f.size, req.body.categorie || 'autre', req.user.id]
    );
    res.redirect(`/dossiers/${req.params.id}`);
  });
}
