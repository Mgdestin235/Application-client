import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, fmtMoney, badge, icon } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';

function requireFinance(req, res, next) {
  if (!can(req.user.role_code, 'voirFinances')) return res.status(403).sendHtml('<h1>403 — Accès refusé</h1><p>Le module comptabilité est réservé à l\'administrateur et au comptable.</p>');
  next();
}

export function registerFinanceRoutes(app) {
  app.get('/finances', requireFinance, (req, res) => {
    const dossierId = req.query.dossier_id;

    const totalHonoraires = get(`SELECT COALESCE(SUM(montant_total),0) AS s FROM honoraires`).s;
    const totalRecouvre = get(`SELECT COALESCE(SUM(montant),0) AS s FROM paiements`).s;
    const totalDepenses = get(`SELECT COALESCE(SUM(montant),0) AS s FROM depenses`).s;
    const restant = Math.max(totalHonoraires - totalRecouvre, 0);

    const dossiers = all(
      `SELECT d.id, d.numero, d.titre, c.nom AS client_nom, c.prenom AS client_prenom,
              COALESCE(h.montant_total,0) AS honoraires,
              COALESCE((SELECT SUM(montant) FROM paiements p WHERE p.dossier_id = d.id),0) AS recouvre
       FROM dossiers d
       JOIN clients c ON c.id = d.client_id
       LEFT JOIN honoraires h ON h.dossier_id = d.id
       WHERE d.statut != 'archive'
       ORDER BY d.updated_at DESC LIMIT 200`
    );

    const paiementsRecents = all(
      `SELECT p.*, d.numero FROM paiements p JOIN dossiers d ON d.id = p.dossier_id ORDER BY p.created_at DESC LIMIT 15`
    );

    let dossierDetail = '';
    if (dossierId) {
      const dossier = get(`SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom FROM dossiers d JOIN clients c ON c.id = d.client_id WHERE d.id = ?`, [dossierId]);
      if (dossier) {
        const honoraires = get(`SELECT * FROM honoraires WHERE dossier_id = ?`, [dossierId]);
        const paiements = all(`SELECT * FROM paiements WHERE dossier_id = ? ORDER BY date_paiement DESC`, [dossierId]);
        const recouvre = paiements.reduce((s, p) => s + p.montant, 0);
        const total = honoraires ? honoraires.montant_total : 0;
        dossierDetail = `
        <div class="card" style="margin-top:20px">
          <h3>Dossier ${h(dossier.numero)} — ${h(dossier.client_nom)} ${h(dossier.client_prenom || '')}</h3>
          <div class="grid grid--3">
            <div><span class="muted">Honoraires</span><div style="font-size:18px;font-weight:700">${fmtMoney(total)}</div></div>
            <div><span class="muted">Recouvré</span><div style="font-size:18px;font-weight:700;color:var(--success)">${fmtMoney(recouvre)}</div></div>
            <div><span class="muted">Restant</span><div style="font-size:18px;font-weight:700;color:${total - recouvre > 0 ? 'var(--danger)' : 'var(--success)'}">${fmtMoney(Math.max(total - recouvre, 0))}</div></div>
          </div>
          <hr class="divider">
          <div class="grid grid--2">
            <form method="post" action="/finances/${dossierId}/honoraires">
              <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
              <div class="field"><label>Montant total des honoraires (FCFA)</label><input type="number" step="1" name="montant_total" value="${total}"></div>
              <button class="btn btn--sm" type="submit">Mettre à jour</button>
            </form>
            <form method="post" action="/finances/${dossierId}/paiements">
              <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
              <div class="field-row">
                <div class="field"><label>Montant reçu (FCFA)</label><input type="number" step="1" name="montant" required></div>
                <div class="field"><label>Méthode</label>
                  <select name="methode">
                    <option value="especes">Espèces</option>
                    <option value="virement">Virement</option>
                    <option value="mobile_money">Mobile money</option>
                    <option value="cheque">Chèque</option>
                  </select>
                </div>
              </div>
              <div class="field"><label>Référence</label><input name="reference"></div>
              <button class="btn btn--primary btn--sm" type="submit">Enregistrer le paiement</button>
            </form>
          </div>
          ${
            paiements.length
              ? `<div class="table-wrap" style="margin-top:16px"><table><thead><tr><th>Date</th><th>Montant</th><th>Méthode</th><th>Référence</th></tr></thead><tbody>
              ${paiements.map((p) => `<tr><td>${fmtDate(p.date_paiement)}</td><td>${fmtMoney(p.montant)}</td><td>${h(p.methode || '—')}</td><td>${h(p.reference || '—')}</td></tr>`).join('')}
            </tbody></table></div>`
              : ''
          }
        </div>`;
      }
    }

    const content = `
      <div class="page-header"><div><h1>${icon('wallet')} Comptabilité</h1><p>Honoraires, paiements et recouvrement</p></div></div>
      <div class="grid grid--kpi">
        <div class="card kpi"><div class="kpi__label">Honoraires facturés</div><div class="kpi__value">${fmtMoney(totalHonoraires)}</div></div>
        <div class="card kpi"><div class="kpi__label">Total recouvré</div><div class="kpi__value" style="color:var(--success)">${fmtMoney(totalRecouvre)}</div></div>
        <div class="card kpi"><div class="kpi__label">Restant à recouvrer</div><div class="kpi__value" style="color:var(--danger)">${fmtMoney(restant)}</div></div>
        <div class="card kpi"><div class="kpi__label">Dépenses enregistrées</div><div class="kpi__value">${fmtMoney(totalDepenses)}</div></div>
        ${can(req.user.role_code, 'voirChiffreAffaires') ? `<div class="card kpi"><div class="kpi__label">Chiffre d'affaires (encaissé)</div><div class="kpi__value" style="color:var(--accent)">${fmtMoney(totalRecouvre)}</div></div>` : ''}
      </div>

      ${dossierDetail}

      <div class="grid grid--2" style="margin-top:20px">
        <div class="card">
          <h3>Honoraires par dossier</h3>
          <div class="table-wrap"><table><thead><tr><th>Dossier</th><th>Client</th><th>Honoraires</th><th>Recouvré</th><th></th></tr></thead><tbody>
          ${
            dossiers.length
              ? dossiers
                  .map(
                    (d) => `<tr>
                <td>${h(d.numero)}</td><td>${h(d.client_nom)} ${h(d.client_prenom || '')}</td>
                <td>${fmtMoney(d.honoraires)}</td><td>${fmtMoney(d.recouvre)}</td>
                <td><a class="btn btn--sm" href="/finances?dossier_id=${d.id}">Gérer</a></td>
              </tr>`
                  )
                  .join('')
              : `<tr><td colspan="5" class="table-empty">Aucun dossier.</td></tr>`
          }
          </tbody></table></div>
        </div>
        <div class="card">
          <h3>Derniers paiements</h3>
          ${
            paiementsRecents.length
              ? `<div class="stack">${paiementsRecents.map((p) => `<div class="row row--between" style="padding:8px 0;border-bottom:1px solid var(--border);font-size:13px"><span>${h(p.numero)} — ${h(p.methode || '')}</span><strong>${fmtMoney(p.montant)}</strong></div>`).join('')}</div>`
              : `<p class="muted">Aucun paiement enregistré.</p>`
          }
          <hr class="divider">
          <h3>Enregistrer une dépense</h3>
          <form method="post" action="/finances/depenses">
            <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
            <div class="field"><label>Libellé</label><input name="libelle" required></div>
            <div class="field-row">
              <div class="field"><label>Montant (FCFA)</label><input type="number" name="montant" required></div>
              <div class="field"><label>Catégorie</label><input name="categorie" placeholder="Frais de justice, huissier…"></div>
            </div>
            <button class="btn btn--sm" type="submit">Enregistrer</button>
          </form>
        </div>
      </div>
    `;
    renderPage(req, res, { title: 'Comptabilité', active: '/finances', content });
  });

  app.post('/finances/:dossierId/honoraires', requireFinance, requireCsrf, (req, res) => {
    const montant = Number(req.body.montant_total || 0);
    const exists = get(`SELECT id FROM honoraires WHERE dossier_id = ?`, [req.params.dossierId]);
    if (exists) {
      run(`UPDATE honoraires SET montant_total = ?, updated_at = datetime('now') WHERE dossier_id = ?`, [montant, req.params.dossierId]);
    } else {
      run(`INSERT INTO honoraires (dossier_id, montant_total, created_by) VALUES (?,?,?)`, [req.params.dossierId, montant, req.user.id]);
    }
    logAudit(req.user.id, 'maj_honoraires', 'dossier', req.params.dossierId, { montant }, req.socket.remoteAddress);
    res.redirect(`/finances?dossier_id=${req.params.dossierId}`);
  });

  app.post('/finances/:dossierId/paiements', requireFinance, requireCsrf, (req, res) => {
    const b = req.body;
    run(
      `INSERT INTO paiements (dossier_id, montant, methode, reference, enregistre_par) VALUES (?,?,?,?,?)`,
      [req.params.dossierId, Number(b.montant), b.methode || null, b.reference || null, req.user.id]
    );
    logAudit(req.user.id, 'enregistrement_paiement', 'dossier', req.params.dossierId, { montant: b.montant }, req.socket.remoteAddress);
    res.redirect(`/finances?dossier_id=${req.params.dossierId}`);
  });

  app.post('/finances/depenses', requireFinance, requireCsrf, (req, res) => {
    const b = req.body;
    run(`INSERT INTO depenses (libelle, montant, categorie, enregistre_par) VALUES (?,?,?,?)`, [b.libelle, Number(b.montant), b.categorie || null, req.user.id]);
    res.redirect('/finances');
  });
}
