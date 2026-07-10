import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDateTime, badge, icon } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';
import { askClaude, isAiConfigured } from '../lib/ai.js';
import { textToPdf } from '../lib/pdf.js';
import { textToRtf } from '../lib/rtf.js';

export const TYPES_ACTE = {
  requete: 'Requête',
  assignation: 'Assignation',
  conclusions: 'Conclusions',
  plaidoirie: 'Note de plaidoirie',
  memoire: 'Mémoire',
  declaration_appel: "Déclaration d'appel",
  declaration_opposition: "Déclaration d'opposition",
  jugement: 'Jugement (projet)',
  arret: 'Arrêt (projet)',
  ordonnance: 'Ordonnance',
  pourvoi: 'Pourvoi en cassation',
  memoire_ampliatif: 'Mémoire ampliatif',
  execution: "Acte d'exécution",
  courrier: 'Courrier / correspondance',
  consultation: 'Consultation juridique',
  contrat: 'Contrat',
};

function optionList(map, selected) {
  return Object.entries(map)
    .map(([val, label]) => `<option value="${val}" ${val === selected ? 'selected' : ''}>${label}</option>`)
    .join('');
}

export function registerActeRoutes(app) {
  app.get('/actes', (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const rows = all(
      `SELECT a.*, d.numero, d.titre AS dossier_titre FROM actes a JOIN dossiers d ON d.id = a.dossier_id ORDER BY a.created_at DESC LIMIT 200`
    );
    const content = `
      <div class="page-header"><div><h1>Actes juridiques</h1><p>${rows.length} acte(s) rédigé(s)</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Titre</th><th>Type</th><th>Dossier</th><th>Statut</th><th>Rédigé le</th><th></th></tr></thead>
          <tbody>
          ${
            rows.length
              ? rows
                  .map(
                    (a) => `<tr>
              <td><a href="/actes/${a.id}"><strong>${h(a.titre)}</strong></a> ${a.genere_par_ia ? badge('IA', 'accent') : ''}</td>
              <td>${TYPES_ACTE[a.type_acte] || h(a.type_acte)}</td>
              <td><a href="/dossiers/${a.dossier_id}">${h(a.numero)}</a></td>
              <td>${badge(a.statut === 'final' ? 'Final' : 'Brouillon', a.statut === 'final' ? 'success' : 'neutral')}</td>
              <td>${fmtDateTime(a.created_at)}</td>
              <td><a class="btn btn--sm" href="/actes/${a.id}">Ouvrir</a></td>
            </tr>`
                  )
                  .join('')
              : `<tr><td colspan="6" class="table-empty">Aucun acte rédigé.</td></tr>`
          }
          </tbody>
        </table>
      </div>
    `;
    renderPage(req, res, { title: 'Actes juridiques', active: '/actes', content });
  });

  app.get('/actes/nouveau', (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const dossierId = req.query.dossier_id;
    const dossier = dossierId ? get(`SELECT * FROM dossiers WHERE id = ?`, [dossierId]) : null;
    const dossiers = dossier ? [dossier] : all(`SELECT * FROM dossiers WHERE statut != 'archive' ORDER BY numero DESC LIMIT 200`);
    const content = `
      <div class="page-header"><div><h1>Nouvel acte juridique</h1></div></div>
      <div class="card">
        <form method="post" action="/actes">
          <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
          <div class="field-row">
            <div class="field">
              <label>Dossier *</label>
              <select name="dossier_id" required>
                ${dossiers.map((d) => `<option value="${d.id}" ${dossier && d.id === dossier.id ? 'selected' : ''}>${h(d.numero)} — ${h(d.titre)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Type d'acte *</label>
              <select name="type_acte" required>${optionList(TYPES_ACTE)}</select>
            </div>
          </div>
          <div class="field">
            <label>Titre *</label>
            <input name="titre" required placeholder="Ex : Requête introductive d'instance">
          </div>
          <div class="form-actions">
            <a class="btn" href="/dossiers">Annuler</a>
            <button class="btn btn--primary" type="submit">Créer l'acte</button>
          </div>
        </form>
      </div>
    `;
    renderPage(req, res, { title: 'Nouvel acte', active: '/actes', content });
  });

  app.post('/actes', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const b = req.body;
    const result = run(
      `INSERT INTO actes (dossier_id, type_acte, titre, contenu, created_by) VALUES (?,?,?,?,?)`,
      [b.dossier_id, b.type_acte, b.titre, '', req.user.id]
    );
    logAudit(req.user.id, 'creation_acte', 'acte', result.lastInsertRowid, { type: b.type_acte }, req.socket.remoteAddress);
    res.redirect(`/actes/${result.lastInsertRowid}`);
  });

  app.get('/actes/:id', (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const acte = get(`SELECT a.*, d.numero, d.titre AS dossier_titre FROM actes a JOIN dossiers d ON d.id = a.dossier_id WHERE a.id = ?`, [req.params.id]);
    if (!acte) return res.status(404).sendHtml('<h1>404</h1>');
    const canFinalize = can(req.user.role_code, 'redigerActes');
    const aiConfigured = isAiConfigured();

    const content = `
      <div class="page-header">
        <div>
          <h1>${h(acte.titre)}</h1>
          <p>${TYPES_ACTE[acte.type_acte] || h(acte.type_acte)} · Dossier <a href="/dossiers/${acte.dossier_id}">${h(acte.numero)}</a></p>
        </div>
        <div class="row">
          ${badge(acte.statut === 'final' ? 'Final' : 'Brouillon', acte.statut === 'final' ? 'success' : 'neutral')}
        </div>
      </div>

      <div class="grid grid--2">
        <div class="card">
          <form method="post" action="/actes/${acte.id}">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="field">
              <label>Contenu de l'acte</label>
              <textarea name="contenu" style="min-height:420px;font-family:Georgia,serif;font-size:14px;line-height:1.6">${h(acte.contenu)}</textarea>
            </div>
            <div class="form-actions" style="justify-content:space-between">
              <div class="row">
                <a class="btn btn--sm" href="/actes/${acte.id}/export.pdf" target="_blank">${icon('file-text')} Export PDF</a>
                <a class="btn btn--sm" href="/actes/${acte.id}/export.rtf">${icon('file-text')} Export Word (.rtf)</a>
              </div>
              <div class="row">
                <button class="btn" type="submit">Enregistrer</button>
                ${canFinalize && acte.statut !== 'final' ? `<button class="btn btn--primary" type="submit" name="finaliser" value="1">Enregistrer et finaliser</button>` : ''}
              </div>
            </div>
          </form>
        </div>

        <div class="card">
          <h3>${icon('sparkles')} Assistant IA — génération de brouillon</h3>
          ${
            aiConfigured
              ? `<form method="post" action="/actes/${acte.id}/generer-ia" class="stack">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="field">
              <label>Instructions pour l'IA</label>
              <textarea name="instructions" placeholder="Ex : rédige une requête introductive d'instance en matière commerciale, pour un litige de créance impayée…" required></textarea>
            </div>
            <button class="btn btn--primary btn--block" type="submit">Générer le brouillon</button>
          </form>
          <p class="chat-disclaimer" style="margin-top:10px">L'IA propose un projet de travail. Vérifiez systématiquement les références légales et faites relire par un avocat avant tout usage.</p>`
              : `<p class="muted">L'assistant IA n'est pas configuré sur ce serveur. Définissez <code>ANTHROPIC_API_KEY</code> pour l'activer.</p>`
          }
        </div>
      </div>
    `;
    renderPage(req, res, { title: acte.titre, active: '/actes', content });
  });

  app.post('/actes/:id', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const acte = get(`SELECT * FROM actes WHERE id = ?`, [req.params.id]);
    if (!acte) return res.status(404).sendHtml('404');
    const wantsFinalize = req.body.finaliser === '1' && can(req.user.role_code, 'redigerActes');
    run(`UPDATE actes SET contenu = ?, statut = ?, updated_at = datetime('now') WHERE id = ?`, [
      req.body.contenu || '',
      wantsFinalize ? 'final' : acte.statut,
      req.params.id,
    ]);
    logAudit(req.user.id, wantsFinalize ? 'finalisation_acte' : 'modification_acte', 'acte', req.params.id, null, req.socket.remoteAddress);
    res.redirect(`/actes/${req.params.id}`);
  });

  app.post('/actes/:id/generer-ia', requireCsrf, async (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const acte = get(`SELECT a.*, d.titre AS dossier_titre, d.domaine_juridique, d.juridiction, d.description FROM actes a JOIN dossiers d ON d.id = a.dossier_id WHERE a.id = ?`, [req.params.id]);
    if (!acte) return res.status(404).sendHtml('404');

    const prompt = `Rédige un projet de "${TYPES_ACTE[acte.type_acte] || acte.type_acte}" intitulé "${acte.titre}".

Contexte du dossier :
- Domaine juridique : ${acte.domaine_juridique}
- Juridiction : ${acte.juridiction || 'non précisée'}
- Résumé du litige : ${acte.description || 'non précisé'}

Instructions spécifiques de l'utilisateur :
${req.body.instructions}

Rédige uniquement le texte de l'acte, prêt à être relu par un avocat.`;

    const result = await askClaude([{ role: 'user', content: prompt }]);
    if (result.error) {
      return res.redirect(`/actes/${req.params.id}?erreur=${encodeURIComponent(result.error)}`);
    }
    run(`UPDATE actes SET contenu = ?, genere_par_ia = 1, updated_at = datetime('now') WHERE id = ?`, [result.text, req.params.id]);
    logAudit(req.user.id, 'generation_ia_acte', 'acte', req.params.id, null, req.socket.remoteAddress);
    res.redirect(`/actes/${req.params.id}`);
  });

  app.get('/actes/:id/export.pdf', (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const acte = get(`SELECT * FROM actes WHERE id = ?`, [req.params.id]);
    if (!acte) return res.status(404).sendHtml('404');
    const pdf = textToPdf(acte.titre, acte.contenu || '(document vide)');
    res.sendBuffer(pdf, 'application/pdf', `${acte.titre.replace(/[^a-z0-9]/gi, '_')}.pdf`);
  });

  app.get('/actes/:id/export.rtf', (req, res) => {
    if (!can(req.user.role_code, 'preparerBrouillonActes')) return res.status(403).sendHtml('403');
    const acte = get(`SELECT * FROM actes WHERE id = ?`, [req.params.id]);
    if (!acte) return res.status(404).sendHtml('404');
    const rtf = textToRtf(acte.titre, acte.contenu || '(document vide)');
    res.sendBuffer(rtf, 'application/rtf', `${acte.titre.replace(/[^a-z0-9]/gi, '_')}.rtf`);
  });
}
