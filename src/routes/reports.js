import { all, get } from '../db/index.js';
import { renderPage } from '../lib/page.js';
import { h, fmtMoney, icon } from '../lib/render.js';
import { can } from '../lib/permissions.js';
import { textToPdf } from '../lib/pdf.js';

const PERIODES = {
  jour: ["date('now')", 'Aujourd\'hui'],
  semaine: ["date('now','-7 day')", '7 derniers jours'],
  mois: ["date('now','-1 month')", '30 derniers jours'],
  annee: ["date('now','-1 year')", '12 derniers mois'],
};

function buildReport(periodeKey) {
  const [sinceExpr] = PERIODES[periodeKey] || PERIODES.mois;
  const nouveauxDossiers = get(`SELECT COUNT(*) AS n FROM dossiers WHERE created_at >= ${sinceExpr}`).n;
  const dossiersClotures = get(`SELECT COUNT(*) AS n FROM dossiers WHERE date_cloture >= ${sinceExpr}`).n;
  const audiencesTenues = get(`SELECT COUNT(*) AS n FROM audiences WHERE statut = 'tenue' AND date_audience >= ${sinceExpr}`).n;
  const nouveauxClients = get(`SELECT COUNT(*) AS n FROM clients WHERE created_at >= ${sinceExpr}`).n;
  const honorairesFactures = get(`SELECT COALESCE(SUM(montant_total),0) AS s FROM honoraires WHERE created_at >= ${sinceExpr}`).s;
  const montantRecouvre = get(`SELECT COALESCE(SUM(montant),0) AS s FROM paiements WHERE created_at >= ${sinceExpr}`).s;
  const parDomaine = all(`SELECT domaine_juridique, COUNT(*) AS n FROM dossiers WHERE created_at >= ${sinceExpr} GROUP BY domaine_juridique`);
  return { nouveauxDossiers, dossiersClotures, audiencesTenues, nouveauxClients, honorairesFactures, montantRecouvre, parDomaine };
}

function reportText(periodeLabel, r) {
  const lignes = [
    `Rapport d'activité — ${periodeLabel}`,
    '',
    `Nouveaux clients : ${r.nouveauxClients}`,
    `Nouveaux dossiers ouverts : ${r.nouveauxDossiers}`,
    `Dossiers clôturés : ${r.dossiersClotures}`,
    `Audiences tenues : ${r.audiencesTenues}`,
    `Honoraires facturés : ${fmtMoney(r.honorairesFactures)}`,
    `Montant recouvré : ${fmtMoney(r.montantRecouvre)}`,
    '',
    'Répartition des nouveaux dossiers par domaine juridique :',
    ...r.parDomaine.map((d) => `  - ${d.domaine_juridique} : ${d.n}`),
  ];
  return lignes.join('\n');
}

export function registerReportRoutes(app) {
  app.get('/rapports', (req, res) => {
    if (!can(req.user.role_code, 'voirRapportsActivite') && !can(req.user.role_code, 'voirFinances')) {
      return res.status(403).sendHtml('403');
    }
    const periode = PERIODES[req.query.periode] ? req.query.periode : 'mois';
    const r = buildReport(periode);
    const showActivite = can(req.user.role_code, 'voirRapportsActivite');
    const showFinance = can(req.user.role_code, 'voirFinances');

    const content = `
      <div class="page-header">
        <div><h1>${icon('bar-chart')} Rapports</h1><p>Statistiques d'activité du cabinet</p></div>
        <div class="row">
          <form method="get" class="row">
            <select name="periode" onchange="this.form.submit()">
              ${Object.entries(PERIODES).map(([key, [, label]]) => `<option value="${key}" ${key === periode ? 'selected' : ''}>${label}</option>`).join('')}
            </select>
          </form>
          <a class="btn btn--sm" href="/rapports/export.pdf?periode=${periode}" target="_blank">Export PDF</a>
          <a class="btn btn--sm" href="/rapports/export.csv?periode=${periode}">Export Excel (CSV)</a>
        </div>
      </div>

      ${
        showActivite
          ? `<div class="grid grid--kpi">
        <div class="card kpi"><div class="kpi__label">Nouveaux clients</div><div class="kpi__value">${r.nouveauxClients}</div></div>
        <div class="card kpi"><div class="kpi__label">Dossiers ouverts</div><div class="kpi__value">${r.nouveauxDossiers}</div></div>
        <div class="card kpi"><div class="kpi__label">Dossiers clôturés</div><div class="kpi__value">${r.dossiersClotures}</div></div>
        <div class="card kpi"><div class="kpi__label">Audiences tenues</div><div class="kpi__value">${r.audiencesTenues}</div></div>
      </div>`
          : ''
      }

      ${
        showFinance
          ? `<div class="grid grid--2" style="margin-top:16px">
        <div class="card kpi"><div class="kpi__label">Honoraires facturés</div><div class="kpi__value">${fmtMoney(r.honorairesFactures)}</div></div>
        <div class="card kpi"><div class="kpi__label">Montant recouvré</div><div class="kpi__value" style="color:var(--success)">${fmtMoney(r.montantRecouvre)}</div></div>
      </div>`
          : ''
      }

      ${
        showActivite
          ? `<div class="card" style="margin-top:20px">
        <h3>Répartition par domaine juridique</h3>
        ${
          r.parDomaine.length
            ? `<div class="table-wrap"><table><thead><tr><th>Domaine</th><th>Nombre</th></tr></thead><tbody>
            ${r.parDomaine.map((d) => `<tr><td>${h(d.domaine_juridique)}</td><td>${d.n}</td></tr>`).join('')}
          </tbody></table></div>`
            : `<p class="muted">Aucune donnée pour cette période.</p>`
        }
      </div>`
          : ''
      }
    `;
    renderPage(req, res, { title: 'Rapports', active: '/rapports', content });
  });

  app.get('/rapports/export.pdf', (req, res) => {
    if (!can(req.user.role_code, 'voirRapportsActivite') && !can(req.user.role_code, 'voirFinances')) return res.status(403).sendHtml('403');
    const periode = PERIODES[req.query.periode] ? req.query.periode : 'mois';
    const r = buildReport(periode);
    const pdf = textToPdf('Rapport d\'activité — Thémis Tchad', reportText(PERIODES[periode][1], r));
    res.sendBuffer(pdf, 'application/pdf', 'rapport.pdf');
  });

  app.get('/rapports/export.csv', (req, res) => {
    if (!can(req.user.role_code, 'voirRapportsActivite') && !can(req.user.role_code, 'voirFinances')) return res.status(403).sendHtml('403');
    const periode = PERIODES[req.query.periode] ? req.query.periode : 'mois';
    const r = buildReport(periode);
    const rows = [
      ['Indicateur', 'Valeur'],
      ['Nouveaux clients', r.nouveauxClients],
      ['Nouveaux dossiers', r.nouveauxDossiers],
      ['Dossiers clôturés', r.dossiersClotures],
      ['Audiences tenues', r.audiencesTenues],
      ['Honoraires facturés (FCFA)', r.honorairesFactures],
      ['Montant recouvré (FCFA)', r.montantRecouvre],
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    res.sendBuffer(Buffer.from('﻿' + csv, 'utf8'), 'text/csv; charset=utf-8', 'rapport.csv');
  });
}
