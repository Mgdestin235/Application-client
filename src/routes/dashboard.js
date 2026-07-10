import { all, get } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtMoney, fmtDate, fmtDateTime, badge, icon, STATUT_DOSSIER_TONE } from '../lib/render.js';
import { can } from '../lib/permissions.js';

const DOMAINES_LABELS = {
  civil: 'Civil',
  commercial: 'Commercial',
  social: 'Social',
  penal: 'Pénal',
  administratif: 'Administratif',
};

function kpiCard({ label, value, sub, iconName, tone }) {
  return `<div class="card kpi">
    <div class="kpi__icon" style="background:var(--${tone}-soft);color:var(--${tone})">${icon(iconName)}</div>
    <div class="kpi__label">${h(label)}</div>
    <div class="kpi__value">${value}</div>
    ${sub ? `<div class="kpi__sub">${sub}</div>` : ''}
  </div>`;
}

function barChart(rows, labelKey, valueKey, labelMap = {}) {
  if (!rows.length) return `<p class="muted">Aucune donnée pour le moment.</p>`;
  const max = Math.max(...rows.map((r) => r[valueKey]), 1);
  return `<div class="stack">${rows
    .map((r) => {
      const pct = Math.round((r[valueKey] / max) * 100);
      const label = labelMap[r[labelKey]] || r[labelKey] || 'Non renseigné';
      return `<div>
        <div class="row row--between" style="margin-bottom:4px;font-size:12.5px">
          <span>${h(label)}</span><strong>${r[valueKey]}</strong>
        </div>
        <div style="background:var(--border);border-radius:999px;height:8px;overflow:hidden">
          <div style="width:${pct}%;background:var(--primary);height:100%;border-radius:999px"></div>
        </div>
      </div>`;
    })
    .join('')}</div>`;
}

export function registerDashboardRoutes(app) {
  app.get('/', (req, res) => {
    const role = req.user.role_code;

    const totalClients = get(`SELECT COUNT(*) AS n FROM clients WHERE statut = 'actif'`).n;
    const dossiersActifs = get(`SELECT COUNT(*) AS n FROM dossiers WHERE statut IN ('en_preparation','en_cours','suspendu')`).n;
    const dossiersClos = get(`SELECT COUNT(*) AS n FROM dossiers WHERE statut IN ('clos','juge')`).n;
    const audiencesToday = get(`SELECT COUNT(*) AS n FROM audiences WHERE date_audience = date('now') AND statut = 'prevue'`).n;
    const audiencesTomorrow = get(`SELECT COUNT(*) AS n FROM audiences WHERE date_audience = date('now','+1 day') AND statut = 'prevue'`).n;
    const dossiersUrgents = get(`SELECT COUNT(*) AS n FROM dossiers WHERE urgent = 1 AND statut NOT IN ('clos','archive')`).n;

    const kpis = [
      kpiCard({ label: 'Clients actifs', value: totalClients, iconName: 'users', tone: 'info' }),
      kpiCard({ label: 'Dossiers actifs', value: dossiersActifs, iconName: 'folder', tone: 'primary' }),
      kpiCard({ label: 'Dossiers clôturés', value: dossiersClos, iconName: 'archive', tone: 'success' }),
      kpiCard({ label: "Audiences aujourd'hui", value: audiencesToday, iconName: 'calendar', tone: 'warning' }),
      kpiCard({ label: 'Audiences demain', value: audiencesTomorrow, iconName: 'calendar', tone: 'info' }),
      kpiCard({ label: 'Dossiers urgents', value: dossiersUrgents, iconName: 'sparkles', tone: 'danger' }),
    ];

    let financeSection = '';
    if (can(role, 'voirFinances')) {
      const totalHonoraires = get(`SELECT COALESCE(SUM(montant_total),0) AS s FROM honoraires`).s;
      const totalRecouvre = get(`SELECT COALESCE(SUM(montant),0) AS s FROM paiements`).s;
      const restant = Math.max(totalHonoraires - totalRecouvre, 0);
      financeSection = `
      <div class="grid grid--kpi" style="margin-top:16px">
        ${kpiCard({ label: 'Honoraires facturés', value: fmtMoney(totalHonoraires), iconName: 'wallet', tone: 'accent' })}
        ${kpiCard({ label: 'Montant recouvré', value: fmtMoney(totalRecouvre), iconName: 'wallet', tone: 'success' })}
        ${kpiCard({ label: 'Restant à recouvrer', value: fmtMoney(restant), iconName: 'wallet', tone: 'danger' })}
      </div>`;
    }

    const parDomaine = all(`SELECT domaine_juridique, COUNT(*) AS n FROM dossiers WHERE statut != 'archive' GROUP BY domaine_juridique ORDER BY n DESC`);
    const parJuridiction = all(`SELECT COALESCE(juridiction, 'Non renseignée') AS juridiction, COUNT(*) AS n FROM dossiers WHERE statut != 'archive' GROUP BY juridiction ORDER BY n DESC LIMIT 8`);

    const prochaines = all(
      `SELECT a.*, d.numero, d.titre, c.nom AS client_nom, c.prenom AS client_prenom
       FROM audiences a
       JOIN dossiers d ON d.id = a.dossier_id
       JOIN clients c ON c.id = d.client_id
       WHERE a.date_audience >= date('now') AND a.statut = 'prevue'
       ORDER BY a.date_audience ASC, a.heure ASC LIMIT 6`
    );

    const dossiersRecents = all(
      `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom
       FROM dossiers d JOIN clients c ON c.id = d.client_id
       WHERE d.statut != 'archive'
       ORDER BY d.updated_at DESC LIMIT 6`
    );

    const content = `
      <div class="page-header">
        <div>
          <h1>Tableau de bord</h1>
          <p>Vue d'ensemble de l'activité du cabinet — ${h(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
        </div>
      </div>

      <div class="grid grid--kpi">${kpis.join('')}</div>
      ${financeSection}

      <div class="grid grid--2" style="margin-top:20px">
        <div class="card">
          <h3>Prochaines audiences</h3>
          ${
            prochaines.length
              ? `<div class="stack">${prochaines
                  .map(
                    (a) => `<div class="row row--between" style="padding:10px 0;border-bottom:1px solid var(--border)">
                    <div>
                      <strong>${h(a.numero)}</strong> — ${h(a.client_nom)} ${h(a.client_prenom || '')}
                      <div class="muted" style="font-size:12.5px">${h(a.juridiction || '')} ${a.salle ? '· Salle ' + h(a.salle) : ''}</div>
                    </div>
                    <div style="text-align:right">
                      <div>${fmtDate(a.date_audience)}</div>
                      <div class="muted" style="font-size:12.5px">${h(a.heure || '')}</div>
                    </div>
                  </div>`
                  )
                  .join('')}</div>`
              : `<p class="muted">Aucune audience programmée.</p>`
          }
          <div style="margin-top:14px"><a class="btn btn--sm" href="/audiences">Voir toutes les audiences</a></div>
        </div>

        <div class="card">
          <h3>Dossiers par domaine juridique</h3>
          ${barChart(parDomaine, 'domaine_juridique', 'n', DOMAINES_LABELS)}
        </div>
      </div>

      <div class="grid grid--2" style="margin-top:20px">
        <div class="card">
          <h3>Dossiers récemment mis à jour</h3>
          ${
            dossiersRecents.length
              ? `<div class="stack">${dossiersRecents
                  .map((d) => {
                    const [label, tone] = STATUT_DOSSIER_TONE[d.statut] || [d.statut, 'neutral'];
                    return `<a href="/dossiers/${d.id}" style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
                    <div>
                      <strong>${h(d.numero)}</strong> — ${h(d.titre)}
                      <div class="muted" style="font-size:12.5px">${h(d.client_nom)} ${h(d.client_prenom || '')}</div>
                    </div>
                    ${badge(label, tone)}
                  </a>`;
                  })
                  .join('')}</div>`
              : `<p class="muted">Aucun dossier récent.</p>`
          }
        </div>
        <div class="card">
          <h3>Répartition par juridiction</h3>
          ${barChart(parJuridiction, 'juridiction', 'n')}
        </div>
      </div>
    `;

    renderPage(req, res, { title: 'Tableau de bord', active: '/', content });
  });
}
