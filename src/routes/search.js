import { all } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtDate, badge, icon } from '../lib/render.js';

export function registerSearchRoutes(app) {
  app.get('/recherche', (req, res) => {
    const q = (req.query.q || '').trim();
    let clients = [];
    let dossiers = [];
    let actes = [];

    if (q) {
      const like = `%${q}%`;
      clients = all(`SELECT * FROM clients WHERE statut = 'actif' AND (nom LIKE ? OR prenom LIKE ? OR telephone LIKE ? OR email LIKE ?) LIMIT 20`, [like, like, like, like]);
      dossiers = all(
        `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom FROM dossiers d JOIN clients c ON c.id = d.client_id
         WHERE d.numero LIKE ? OR d.titre LIKE ? OR d.juridiction LIKE ? OR c.nom LIKE ? LIMIT 20`,
        [like, like, like, like]
      );
      actes = all(`SELECT a.*, d.numero FROM actes a JOIN dossiers d ON d.id = a.dossier_id WHERE a.titre LIKE ? LIMIT 20`, [like]);
    }

    const content = `
      <div class="page-header"><div><h1>${icon('search')} Recherche intelligente</h1><p>Recherchez par client, dossier, numéro, tribunal, mot-clé…</p></div></div>
      <div class="card">
        <form method="get">
          <div class="row">
            <input type="search" name="q" placeholder="Nom, numéro de dossier, tribunal, mot-clé…" value="${h(q)}" autofocus style="flex:1">
            <button class="btn btn--primary" type="submit">Rechercher</button>
          </div>
        </form>
      </div>

      ${
        q
          ? `
      <div class="grid grid--2" style="margin-top:20px">
        <div class="card">
          <h3>Clients (${clients.length})</h3>
          ${
            clients.length
              ? `<div class="link-list">${clients.map((c) => `<a href="/clients/${c.id}">${h(c.nom)} ${h(c.prenom || '')} <span class="muted" style="font-size:12px">${h(c.telephone || '')}</span></a>`).join('')}</div>`
              : `<p class="muted">Aucun résultat.</p>`
          }
        </div>
        <div class="card">
          <h3>Dossiers (${dossiers.length})</h3>
          ${
            dossiers.length
              ? `<div class="link-list">${dossiers.map((d) => `<a href="/dossiers/${d.id}">${h(d.numero)} — ${h(d.titre)} <span class="muted" style="font-size:12px">${h(d.client_nom)}</span></a>`).join('')}</div>`
              : `<p class="muted">Aucun résultat.</p>`
          }
        </div>
      </div>
      <div class="card" style="margin-top:20px">
        <h3>Actes juridiques (${actes.length})</h3>
        ${
          actes.length
            ? `<div class="link-list">${actes.map((a) => `<a href="/actes/${a.id}">${h(a.titre)} <span class="muted" style="font-size:12px">${h(a.numero)}</span></a>`).join('')}</div>`
            : `<p class="muted">Aucun résultat.</p>`
        }
      </div>`
          : `<div class="empty-state">${icon('search')}<p>Saisissez un critère de recherche pour commencer.</p></div>`
      }
    `;
    renderPage(req, res, { title: 'Recherche', active: '/recherche', content });
  });
}
