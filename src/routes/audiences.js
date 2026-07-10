import { all } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, badge } from '../lib/render.js';
import { can } from '../lib/permissions.js';

const STATUT_TONE = { prevue: 'info', tenue: 'success', renvoyee: 'warning', annulee: 'danger' };

export function registerAudienceRoutes(app) {
  app.get('/audiences', (req, res) => {
    if (!can(req.user.role_code, 'gererAgenda') && !can(req.user.role_code, 'voirDossiers')) {
      return res.status(403).sendHtml('403');
    }
    const periode = req.query.periode || 'a_venir';
    let condition = `a.date_audience >= date('now')`;
    if (periode === 'passees') condition = `a.date_audience < date('now')`;
    if (periode === 'toutes') condition = `1=1`;

    let sql = `SELECT a.*, d.numero, d.titre, d.id AS dossier_id, c.nom AS client_nom, c.prenom AS client_prenom
               FROM audiences a JOIN dossiers d ON d.id = a.dossier_id JOIN clients c ON c.id = d.client_id
               WHERE ${condition}`;
    const params = [];
    if (req.user.role_code === 'stagiaire') {
      sql += ` AND (d.avocat_responsable_id = ? OR d.id IN (SELECT dossier_id FROM dossier_acces WHERE user_id = ?))`;
      params.push(req.user.id, req.user.id);
    }
    sql += ` ORDER BY a.date_audience ${periode === 'passees' ? 'DESC' : 'ASC'}, a.heure ASC LIMIT 300`;
    const rows = all(sql, params);

    const tabs = [
      ['a_venir', 'À venir'],
      ['passees', 'Passées'],
      ['toutes', 'Toutes'],
    ];

    const content = `
      <div class="page-header"><div><h1>Audiences</h1><p>Calendrier des audiences du cabinet</p></div></div>
      <div class="tabs">
        ${tabs.map(([val, label]) => `<a class="tab ${periode === val ? 'tab--active' : ''}" href="/audiences?periode=${val}">${label}</a>`).join('')}
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Heure</th><th>Dossier</th><th>Client</th><th>Juridiction</th><th>Type</th><th>Statut</th></tr></thead>
          <tbody>
          ${
            rows.length
              ? rows
                  .map(
                    (a) => `<tr>
              <td>${fmtDate(a.date_audience)}</td>
              <td>${h(a.heure || '—')}</td>
              <td><a href="/dossiers/${a.dossier_id}">${h(a.numero)}</a></td>
              <td>${h(a.client_nom)} ${h(a.client_prenom || '')}</td>
              <td>${h(a.juridiction || a.salle || '—')}</td>
              <td>${h(a.type_audience || '—')}</td>
              <td>${badge(a.statut, STATUT_TONE[a.statut] || 'neutral')}</td>
            </tr>`
                  )
                  .join('')
              : `<tr><td colspan="7" class="table-empty">Aucune audience.</td></tr>`
          }
          </tbody>
        </table>
      </div>
    `;
    renderPage(req, res, { title: 'Audiences', active: '/audiences', content });
  });
}
