import { all, get, run } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, badge, icon } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { requireCsrf, logAudit } from '../middleware/auth.js';

export function registerArchiveRoutes(app) {
  app.get('/archives', (req, res) => {
    if (!can(req.user.role_code, 'accederArchives')) return res.status(403).sendHtml('403');
    const dossiers = all(
      `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom, u.nom AS archive_par_nom
       FROM dossiers d JOIN clients c ON c.id = d.client_id LEFT JOIN users u ON u.id = d.archived_by
       WHERE d.statut = 'archive' ORDER BY d.archived_at DESC`
    );
    const clients = all(`SELECT * FROM clients WHERE statut = 'archive' ORDER BY updated_at DESC`);
    const canDelete = can(req.user.role_code, 'supprimerArchiveDefinitivement');

    const content = `
      <div class="page-header"><div><h1>${icon('archive')} Archives</h1><p>Dossiers et clients archivés</p></div></div>

      <div class="card">
        <h3>Dossiers archivés (${dossiers.length})</h3>
        ${
          dossiers.length
            ? `<div class="table-wrap"><table><thead><tr><th>Numéro</th><th>Client</th><th>Titre</th><th>Archivé le</th><th>Par</th><th></th></tr></thead><tbody>
            ${dossiers
              .map(
                (d) => `<tr>
              <td>${h(d.numero)}</td><td>${h(d.client_nom)} ${h(d.client_prenom || '')}</td><td class="wrap">${h(d.titre)}</td>
              <td>${fmtDate(d.archived_at)}</td><td>${h(d.archive_par_nom || '—')}</td>
              <td class="row">
                <form method="post" action="/archives/dossiers/${d.id}/restaurer">
                  <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
                  <button class="btn btn--sm" type="submit">Restaurer</button>
                </form>
                ${
                  canDelete
                    ? `<form method="post" action="/archives/dossiers/${d.id}/supprimer" data-confirm="Supprimer définitivement ce dossier ? Cette action est irréversible.">
                  <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
                  <button class="btn btn--danger btn--sm" type="submit">Supprimer</button>
                </form>`
                    : ''
                }
              </td>
            </tr>`
              )
              .join('')}
          </tbody></table></div>`
            : `<p class="muted">Aucun dossier archivé.</p>`
        }
      </div>

      <div class="card" style="margin-top:20px">
        <h3>Clients archivés (${clients.length})</h3>
        ${
          clients.length
            ? `<div class="table-wrap"><table><thead><tr><th>Nom</th><th>Archivé le</th><th></th></tr></thead><tbody>
            ${clients
              .map(
                (c) => `<tr>
              <td>${h(c.nom)} ${h(c.prenom || '')}</td><td>${fmtDate(c.updated_at)}</td>
              <td>
                <form method="post" action="/archives/clients/${c.id}/restaurer">
                  <input type="hidden" name="_csrf" value="${h(req.csrfToken)}">
                  <button class="btn btn--sm" type="submit">Restaurer</button>
                </form>
              </td>
            </tr>`
              )
              .join('')}
          </tbody></table></div>`
            : `<p class="muted">Aucun client archivé.</p>`
        }
      </div>
    `;
    renderPage(req, res, { title: 'Archives', active: '/archives', content });
  });

  app.post('/archives/dossiers/:id/restaurer', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'restaurerArchive')) return res.status(403).sendHtml('403');
    run(`UPDATE dossiers SET statut = 'en_cours', archived_at = NULL, archived_by = NULL, updated_at = datetime('now') WHERE id = ?`, [req.params.id]);
    logAudit(req.user.id, 'restauration_dossier', 'dossier', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/archives');
  });

  app.post('/archives/dossiers/:id/supprimer', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'supprimerArchiveDefinitivement')) return res.status(403).sendHtml('403');
    const dossier = get(`SELECT numero FROM dossiers WHERE id = ? AND statut = 'archive'`, [req.params.id]);
    if (!dossier) return res.status(404).sendHtml('404');
    run(`DELETE FROM dossiers WHERE id = ?`, [req.params.id]);
    logAudit(req.user.id, 'suppression_definitive_dossier', 'dossier', req.params.id, { numero: dossier.numero }, req.socket.remoteAddress);
    res.redirect('/archives');
  });

  app.post('/archives/clients/:id/restaurer', requireCsrf, (req, res) => {
    if (!can(req.user.role_code, 'restaurerArchive')) return res.status(403).sendHtml('403');
    run(`UPDATE clients SET statut = 'actif', updated_at = datetime('now') WHERE id = ?`, [req.params.id]);
    logAudit(req.user.id, 'restauration_client', 'client', req.params.id, null, req.socket.remoteAddress);
    res.redirect('/archives');
  });
}
