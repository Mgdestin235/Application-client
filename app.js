"use strict";

/* ---------------------------------------------------------
   RÉFÉRENTIEL — cadre juridique tchadien / OHADA
--------------------------------------------------------- */
const JURIDICTIONS = [
  "Tribunal de Grande Instance de N'Djaména",
  "Tribunal de Grande Instance (autre ressort)",
  "Cour d'Appel de N'Djaména",
  "Cour Suprême du Tchad",
  "Tribunal de Commerce de N'Djaména",
  "Tribunal du Travail",
  "Tribunal Administratif",
  "CCJA — Abidjan",
];

const TYPES_DOSSIER = [
  "Recouvrement de créances",
  "Saisie immobilière (AUPSRVE)",
  "Sûretés (AUS)",
  "Bail à usage professionnel",
  "Contentieux sociétaire (AUSCGIE)",
  "Droit du travail",
  "Procédures collectives (AUPC)",
  "Arbitrage / CCJA",
  "Droit pénal",
  "Droit administratif",
  "Autre",
];

const STATUTS_DOSSIER = ["Ouvert", "En cours", "Suspendu", "Clôturé", "Archivé"];

const TYPES_DELAI = [
  { label: "Délai d'appel", hint: "usuellement 30 jours à compter de la signification" },
  { label: "Pourvoi en cassation — CCJA", hint: "usuellement 2 mois" },
  { label: "Délai d'opposition", hint: "variable selon la procédure" },
  { label: "Signification du jugement", hint: "" },
  { label: "Dépôt de conclusions", hint: "" },
  { label: "Sommation / mise en demeure — délai de réponse", hint: "" },
  { label: "Autre délai de procédure", hint: "" },
];

const TYPES_AUDIENCE = ["Mise en état", "Plaidoirie", "Référé", "Délibéré", "Conciliation"];

const ROLES = ["Avocat associé", "Avocat collaborateur", "Juriste", "Assistant(e) juridique"];

const MODELES_DOCUMENTS = [
  { id: "mise-en-demeure", label: "Mise en demeure" },
  { id: "memoire-reponse", label: "Mémoire en réponse (CCJA)" },
  { id: "assignation", label: "Assignation" },
  { id: "conclusions", label: "Conclusions" },
];

const NAV = [
  { id: "dashboard", label: "Tableau de bord", icon: "landmark" },
  { id: "dossiers", label: "Dossiers", icon: "folder-open" },
  { id: "delais", label: "Délais", icon: "clock" },
  { id: "audiences", label: "Audiences", icon: "calendar" },
  { id: "facturation", label: "Facturation", icon: "receipt" },
  { id: "documents", label: "Documents", icon: "file-text" },
  { id: "clients", label: "Clients", icon: "users" },
];

/* ---------------------------------------------------------
   HELPERS
--------------------------------------------------------- */
const FCFA = (n) => new Intl.NumberFormat("fr-FR").format(Number(n) || 0) + " FCFA";
const todayISO = () => new Date().toISOString().slice(0, 10);
const daysUntil = (dateStr) => {
  const d = new Date(dateStr + "T00:00:00");
  const t = new Date(todayISO() + "T00:00:00");
  return Math.round((d - t) / 86400000);
};
const fmtDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};
const uid = () => Math.random().toString(36).slice(2, 10);
const escapeHtml = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

/* ---------------------------------------------------------
   ICONS (lightweight inline SVG, lucide-style)
--------------------------------------------------------- */
const ICON_PATHS = {
  scale: '<path d="M12 3v18"/><path d="M5 7l-3 7a4 4 0 0 0 6 0z"/><path d="M19 7l-3 7a4 4 0 0 0 6 0z"/><path d="M3 7h18"/><path d="M8 21h8"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  "folder-open": '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H5"/><path d="M3 8l1.5 9A2 2 0 0 0 6.47 19h11.06a2 2 0 0 0 1.97-1.7L21 10H5.5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  receipt: '<path d="M6 2h12v18l-2.5-1.5L13 20l-2.5-1.5L8 20l-2-1.5z"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="15" y2="11"/>',
  "file-text": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  "alert-triangle": '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  landmark: '<line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  "check-circle-2": '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  circle: '<circle cx="12" cy="12" r="10"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  "trash-2": '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  "arrow-left": '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
};
function icon(name, size, cls) {
  const inner = ICON_PATHS[name] || "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size || 16}" height="${size || 16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls || ""}">${inner}</svg>`;
}

/* ---------------------------------------------------------
   STOCKAGE (localStorage — équivalent local à window.storage)
--------------------------------------------------------- */
const STORAGE_PREFIX = "cabinet-juridique:";
const KEYS = {
  users: "meta:users",
  clients: "data:clients",
  dossiers: "data:dossiers",
  delais: "data:delais",
  audiences: "data:audiences",
  factures: "data:factures",
};
function loadKey(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function saveKey(key, value) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error("Erreur de sauvegarde", key, e);
  }
}

/* ---------------------------------------------------------
   ÉTAT GLOBAL
--------------------------------------------------------- */
const S = {
  users: loadKey(KEYS.users, []),
  clients: loadKey(KEYS.clients, []),
  dossiers: loadKey(KEYS.dossiers, []),
  delais: loadKey(KEYS.delais, []),
  audiences: loadKey(KEYS.audiences, []),
  factures: loadKey(KEYS.factures, []),
  currentUserId: null,
  tab: "dashboard",
  selectedDossierId: null,
  modal: null, // { type, form }
  ui: {
    showNewUser: false,
    newUserNom: "",
    newUserRole: ROLES[0],
    dossiersQuery: "",
    dossiersFiltre: "Tous",
    docCopied: false,
  },
  docgen: { modeleId: MODELES_DOCUMENTS[0].id, dossierId: "", extra: { destinataire: "", adresseDestinataire: "", montant: "", delai: "", partieAdverse: "" } },
};

function persist(key, listKey, value) {
  S[listKey] = value;
  saveKey(key, value);
}
const persistUsers = (v) => persist(KEYS.users, "users", v);
const persistClients = (v) => persist(KEYS.clients, "clients", v);
const persistDossiers = (v) => persist(KEYS.dossiers, "dossiers", v);
const persistDelais = (v) => persist(KEYS.delais, "delais", v);
const persistAudiences = (v) => persist(KEYS.audiences, "audiences", v);
const persistFactures = (v) => persist(KEYS.factures, "factures", v);

const clientName = (id) => S.clients.find((c) => c.id === id)?.nom || "Client inconnu";
const dossierLabel = (id) => {
  const d = S.dossiers.find((x) => x.id === id);
  return d ? `${d.numero} — ${d.titre}` : "Dossier inconnu";
};
const userName = (id) => S.users.find((u) => u.id === id)?.nom || "—";

function getDelaisUrgents() {
  return S.delais
    .filter((d) => d.statut !== "Accompli" && daysUntil(d.dateEcheance) <= 7)
    .sort((a, b) => daysUntil(a.dateEcheance) - daysUntil(b.dateEcheance));
}
function getProchainesAudiences() {
  return S.audiences
    .filter((a) => a.date >= todayISO())
    .sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure))
    .slice(0, 5);
}
function getFacturesImpayees() {
  return S.factures.filter((f) => f.statut !== "Payée");
}

function badgeClass(statut) {
  const map = {
    "Ouvert": "b-ouvert", "En cours": "b-en-cours", "Suspendu": "b-suspendu",
    "Clôturé": "b-cloture", "Archivé": "b-archive",
    "Payée": "b-payee", "Émise": "b-emise", "En retard": "b-en-retard",
  };
  return map[statut] || "b-ouvert";
}

/* ---------------------------------------------------------
   FOCUS-PRESERVING RENDER
--------------------------------------------------------- */
const root = document.getElementById("app");

function render() {
  const active = document.activeElement;
  let focusId = null, selStart = null, selEnd = null;
  if (active && active.id && root.contains(active)) {
    focusId = active.id;
    if ("selectionStart" in active) {
      try { selStart = active.selectionStart; selEnd = active.selectionEnd; } catch (e) {}
    }
  }

  root.innerHTML = buildHtml();
  bindEvents();

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus();
      if (selStart != null && el.setSelectionRange) {
        try { el.setSelectionRange(selStart, selEnd); } catch (e) {}
      }
    }
  }
}

function buildHtml() {
  if (!S.currentUserId) return renderLogin();
  return renderShell();
}

/* ---------------------------------------------------------
   LOGIN
--------------------------------------------------------- */
function renderLogin() {
  const showNew = S.ui.showNewUser || S.users.length === 0;
  let body;
  if (!showNew) {
    body = `
      <p class="field-label">Choisir un utilisateur</p>
      <div class="stack" style="margin-bottom:1rem;">
        ${S.users.map((u) => `
          <button class="login-user-btn" data-action="select-user" data-id="${u.id}">
            <span class="seal navy">${escapeHtml(u.nom.slice(0, 2).toUpperCase())}</span>
            <span>
              <div class="row-title">${escapeHtml(u.nom)}</div>
              <div class="row-sub">${escapeHtml(u.role)}</div>
            </span>
          </button>`).join("")}
      </div>
      <button class="link-btn" data-action="show-new-user">${icon("plus", 15)} Ajouter un membre du cabinet</button>
    `;
  } else {
    body = `
      <p class="field-label">Nouveau membre du cabinet</p>
      <label class="field">
        <span class="field-label">Nom complet</span>
        <input id="new-user-nom" class="input" data-scope="ui" data-field="newUserNom" value="${escapeHtml(S.ui.newUserNom)}" placeholder="Me DATOLDE..." />
      </label>
      <label class="field">
        <span class="field-label">Fonction</span>
        <select id="new-user-role" class="input" data-scope="ui" data-field="newUserRole">
          ${ROLES.map((r) => `<option ${S.ui.newUserRole === r ? "selected" : ""}>${escapeHtml(r)}</option>`).join("")}
        </select>
      </label>
      <div class="modal-actions">
        ${S.users.length > 0 ? `<button class="btn btn-outline" data-action="hide-new-user">Annuler</button>` : ""}
        <button class="btn btn-primary" data-action="create-user" ${S.ui.newUserNom.trim() ? "" : "disabled"}>Entrer</button>
      </div>
    `;
  }

  return `
    <div class="login-screen">
      <div class="login-wrap">
        <div class="login-brand">
          ${icon("scale", 30, "")}
          <div>
            <div class="login-brand-title">Cabinet</div>
            <div class="login-brand-sub">Registre du Barreau</div>
          </div>
        </div>
        <div class="login-card">${body}</div>
        <p class="login-footer">
          Les données sont partagées entre toute personne disposant du lien de cette application.
          Ne pas utiliser pour des données confidentielles sans un contrôle d'accès approprié.
        </p>
      </div>
    </div>
  `;
}

/* ---------------------------------------------------------
   SHELL (header + nav + content + modal)
--------------------------------------------------------- */
function renderShell() {
  const currentUser = S.users.find((u) => u.id === S.currentUserId);
  if (!currentUser) { S.currentUserId = null; return renderLogin(); }

  return `
    <div class="min-h-screen">
      <header class="app-header">
        <div class="header-row">
          <div class="brand">
            ${icon("scale", 22)}
            <div>
              <div class="brand-title">Cabinet</div>
              <div class="brand-sub">N'Djaména</div>
            </div>
          </div>
          <button class="user-btn" data-action="switch-user">
            <span class="seal gold sm">${escapeHtml(currentUser.nom.slice(0, 2).toUpperCase())}</span>
            <span class="name">${escapeHtml(currentUser.nom)}</span>
          </button>
        </div>
        <nav class="desktop-nav">
          ${NAV.map((n) => `
            <button class="nav-btn ${S.tab === n.id ? "active" : ""}" data-action="set-tab" data-tab="${n.id}">
              ${icon(n.icon, 15)} ${n.label}
            </button>`).join("")}
        </nav>
      </header>

      <main class="container main-content">
        ${renderTabContent(currentUser)}
      </main>

      ${S.modal ? renderModal(currentUser) : ""}

      <nav class="bottom-nav">
        ${NAV.slice(0, 5).map((n) => `
          <button class="bottom-nav-btn ${S.tab === n.id ? "active" : ""}" data-action="set-tab" data-tab="${n.id}">
            ${icon(n.icon, 17)}
            <span>${n.label.split(" ")[0]}</span>
          </button>`).join("")}
      </nav>
    </div>
  `;
}

function renderTabContent(currentUser) {
  const selectedDossier = S.dossiers.find((d) => d.id === S.selectedDossierId);
  switch (S.tab) {
    case "dashboard": return renderDashboard(currentUser);
    case "dossiers":
      return selectedDossier ? renderDossierDetail(selectedDossier) : renderDossiersList();
    case "delais": return renderDelaisList();
    case "audiences": return renderAudiencesList();
    case "facturation": return renderFacturationList();
    case "documents": return renderDocumentsGenerator();
    case "clients": return renderClientsList();
    default: return "";
  }
}

/* ---------------------------------------------------------
   DASHBOARD
--------------------------------------------------------- */
function kpiCard(iconName, label, value, tone) {
  return `
    <div class="kpi ${tone}">
      ${icon(iconName, 18)}
      <div class="kpi-value">${value}</div>
      <div class="kpi-label">${label}</div>
    </div>`;
}

function renderDashboard(currentUser) {
  const actifs = S.dossiers.filter((d) => d.statut === "Ouvert" || d.statut === "En cours").length;
  const delaisUrgents = getDelaisUrgents();
  const prochainesAudiences = getProchainesAudiences();
  const facturesImpayees = getFacturesImpayees();

  return `
    <p class="hello">Bonjour,</p>
    <h1 class="hello-name">${escapeHtml(currentUser.nom)}</h1>

    <div class="kpi-grid">
      ${kpiCard("folder-open", "Dossiers actifs", actifs, "navy")}
      ${kpiCard("alert-triangle", "Délais urgents (≤7j)", delaisUrgents.length, "paper")}
      ${kpiCard("calendar", "Audiences à venir", prochainesAudiences.length, "paper")}
      ${kpiCard("receipt", "Factures impayées", facturesImpayees.length, "paper")}
    </div>

    <div class="dash-grid">
      <section>
        <h2 class="section-title" style="color:#9A3324">${icon("alert-triangle", 16)} Délais urgents</h2>
        ${delaisUrgents.length === 0 ? `<p class="muted-note">Aucun délai urgent en attente.</p>` : `
          <div class="stack">
            ${delaisUrgents.slice(0, 6).map((d) => {
              const j = daysUntil(d.dateEcheance);
              const tone = j < 0 || j <= 3 ? "red" : "gold";
              return `
                <button class="card-row clickable" data-action="go-dossier" data-id="${d.dossierId}">
                  <span class="seal ${tone} sm">${j < 0 ? "!" : j + "j"}</span>
                  <span class="flex-1">
                    <div class="row-title truncate">${escapeHtml(d.type)}</div>
                    <div class="row-sub truncate">${escapeHtml(dossierLabel(d.dossierId))}</div>
                  </span>
                  ${icon("chevron-right", 16)}
                </button>`;
            }).join("")}
          </div>`}
      </section>

      <section>
        <h2 class="section-title">${icon("calendar", 16)} Prochaines audiences</h2>
        ${prochainesAudiences.length === 0 ? `<p class="muted-note">Aucune audience programmée.</p>` : `
          <div class="stack">
            ${prochainesAudiences.map((a) => {
              const parts = fmtDate(a.date).split(" ");
              return `
                <button class="card-row clickable" data-action="go-dossier" data-id="${a.dossierId}">
                  <span class="audience-tile"><span class="d">${escapeHtml(parts[1] || "")}</span><span class="n">${escapeHtml(parts[0] || "")}</span></span>
                  <span class="flex-1">
                    <div class="row-title truncate">${escapeHtml(a.typeAudience)} · ${escapeHtml(a.heure)}</div>
                    <div class="row-sub truncate">${escapeHtml(dossierLabel(a.dossierId))}</div>
                  </span>
                  ${icon("chevron-right", 16)}
                </button>`;
            }).join("")}
          </div>`}
      </section>
    </div>
  `;
}

/* ---------------------------------------------------------
   DOSSIERS
--------------------------------------------------------- */
function renderDossiersList() {
  const q = S.ui.dossiersQuery;
  const filtre = S.ui.dossiersFiltre;
  const filtered = S.dossiers.filter((d) => {
    const matchQ = (d.titre + d.numero + clientName(d.clientId)).toLowerCase().includes(q.toLowerCase());
    const matchF = filtre === "Tous" || d.statut === filtre;
    return matchQ && matchF;
  });

  return `
    <div class="page-head">
      <h1 class="page-title">Dossiers</h1>
      <button class="btn btn-primary" data-action="open-modal" data-modal="dossier">${icon("plus", 16)} Nouveau dossier</button>
    </div>

    <div class="toolbar">
      <div class="search-wrap">
        ${icon("search", 15)}
        <input id="dossiers-search" class="input pl" placeholder="Rechercher un dossier, client…" data-scope="ui" data-field="dossiersQuery" value="${escapeHtml(q)}" />
      </div>
      <select id="dossiers-filtre" class="input select-w" data-scope="ui" data-field="dossiersFiltre">
        <option ${filtre === "Tous" ? "selected" : ""}>Tous</option>
        ${STATUTS_DOSSIER.map((s) => `<option ${filtre === s ? "selected" : ""}>${s}</option>`).join("")}
      </select>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state">${icon("folder-open", 30)}<p>Aucun dossier pour le moment.</p></div>
    ` : `
      <div class="stack">
        ${filtered.map((d) => `
          <button class="card-row clickable" data-action="open-dossier" data-id="${d.id}">
            <span class="seal navy">${escapeHtml((d.numero.split("-")[2] || ""))}</span>
            <span class="flex-1">
              <div class="flex-row">
                <span class="row-title">${escapeHtml(d.titre)}</span>
                <span class="badge ${badgeClass(d.statut)}">${escapeHtml(d.statut)}</span>
              </div>
              <div class="row-sub truncate">${escapeHtml(clientName(d.clientId))} · ${escapeHtml(d.type)} · ${escapeHtml(d.juridiction)}</div>
            </span>
            <span class="font-mono row-sub2">${escapeHtml(d.numero)}</span>
            ${icon("chevron-right", 17)}
          </button>`).join("")}
      </div>
    `}
  `;
}

function renderDossierDetail(dossier) {
  const dDelais = S.delais.filter((d) => d.dossierId === dossier.id).sort((a, b) => a.dateEcheance.localeCompare(b.dateEcheance));
  const dAudiences = S.audiences.filter((a) => a.dossierId === dossier.id).sort((a, b) => a.date.localeCompare(b.date));
  const dFactures = S.factures.filter((f) => f.dossierId === dossier.id);

  return `
    <button class="back-btn" data-action="back-dossiers">${icon("arrow-left", 15)} Retour aux dossiers</button>

    <div class="detail-head">
      <span class="seal navy">${escapeHtml((dossier.numero.split("-")[2] || ""))}</span>
      <div class="flex-1">
        <div class="flex-row">
          <h1 class="page-title">${escapeHtml(dossier.titre)}</h1>
          <span class="badge ${badgeClass(dossier.statut)}">${escapeHtml(dossier.statut)}</span>
        </div>
        <p class="row-sub" style="margin-top:.25rem;">${escapeHtml(dossier.numero)} · ${escapeHtml(clientName(dossier.clientId))} · ${escapeHtml(dossier.type)}</p>
        <p class="row-sub2" style="margin-top:.15rem;">${escapeHtml(dossier.juridiction)} · Responsable : ${escapeHtml(userName(dossier.avocatResponsable))} · Ouvert le ${fmtDate(dossier.dateOuverture)}</p>
      </div>
    </div>

    ${dossier.description ? `<p class="detail-desc">${escapeHtml(dossier.description)}</p>` : ""}

    <div class="action-row">
      <button class="btn btn-outline" data-action="open-modal" data-modal="delai" data-dossier-id="${dossier.id}">${icon("plus", 14)} Délai</button>
      <button class="btn btn-outline" data-action="open-modal" data-modal="audience" data-dossier-id="${dossier.id}">${icon("plus", 14)} Audience</button>
      <button class="btn btn-outline" data-action="open-modal" data-modal="facture" data-dossier-id="${dossier.id}" data-client-id="${dossier.clientId}">${icon("plus", 14)} Facture</button>
      <button class="btn btn-gold" data-action="generate-doc" data-dossier-id="${dossier.id}">${icon("file-text", 14)} Générer un document</button>
    </div>

    <div class="detail-grid">
      <section>
        <h3 class="sub-title">Délais (${dDelais.length})</h3>
        ${dDelais.length === 0 ? `<p class="row-sub2">Aucun délai.</p>` : dDelais.map((d) => `
          <div class="mini-card">
            <button class="done-toggle ${d.statut === "Accompli" ? "done" : ""}" data-action="toggle-delai" data-id="${d.id}">
              ${d.statut === "Accompli" ? icon("check-circle-2", 16) : icon("circle", 16)}
            </button>
            <div>
              <div class="row-title ${d.statut === "Accompli" ? "strike" : ""}">${escapeHtml(d.type)}</div>
              <div class="row-sub">${fmtDate(d.dateEcheance)}</div>
            </div>
          </div>`).join("")}
      </section>

      <section>
        <h3 class="sub-title">Audiences (${dAudiences.length})</h3>
        ${dAudiences.length === 0 ? `<p class="row-sub2">Aucune audience.</p>` : dAudiences.map((a) => `
          <div class="mini-card">
            <div>
              <div class="row-title">${escapeHtml(a.typeAudience)}</div>
              <div class="row-sub">${fmtDate(a.date)} à ${escapeHtml(a.heure)}</div>
            </div>
          </div>`).join("")}
      </section>

      <section>
        <h3 class="sub-title">Facturation (${dFactures.length})</h3>
        ${dFactures.length === 0 ? `<p class="row-sub2">Aucune facture.</p>` : dFactures.map((f) => `
          <div class="mini-card" style="align-items:center;">
            <div style="flex:1;">
              <div class="flex-row" style="justify-content:space-between;">
                <span class="row-title font-mono">${escapeHtml(f.numero)}</span>
                <span class="badge ${badgeClass(f.statut)}">${escapeHtml(f.statut)}</span>
              </div>
              <div class="row-sub">${FCFA(Number(f.montantHonoraires) + Number(f.montantDebours || 0))}</div>
            </div>
          </div>`).join("")}
      </section>
    </div>
  `;
}

/* ---------------------------------------------------------
   CLIENTS
--------------------------------------------------------- */
function renderClientsList() {
  return `
    <div class="page-head">
      <h1 class="page-title">Clients</h1>
      <button class="btn btn-primary" data-action="open-modal" data-modal="client">${icon("plus", 16)} Nouveau client</button>
    </div>
    ${S.clients.length === 0 ? `
      <div class="empty-state">${icon("users", 30)}<p>Aucun client enregistré.</p></div>
    ` : `
      <div class="stack">
        ${S.clients.map((c) => `
          <div class="card-row">
            <span class="seal gold">${escapeHtml(c.nom.slice(0, 2).toUpperCase())}</span>
            <div class="flex-1">
              <div class="row-title">${escapeHtml(c.nom)}</div>
              <div class="row-sub">${escapeHtml(c.type)} · ${escapeHtml(c.telephone || "")} ${c.email ? "· " + escapeHtml(c.email) : ""}</div>
              <div class="row-sub2" style="margin-top:.15rem;">${S.dossiers.filter((d) => d.clientId === c.id).length} dossier(s)</div>
            </div>
            <button class="icon-btn" data-action="delete-client" data-id="${c.id}">${icon("trash-2", 15)}</button>
          </div>`).join("")}
      </div>
    `}
  `;
}

/* ---------------------------------------------------------
   DÉLAIS
--------------------------------------------------------- */
function renderDelaisList() {
  const sorted = [...S.delais].sort((a, b) => a.dateEcheance.localeCompare(b.dateEcheance));
  return `
    <div class="page-head" style="margin-bottom:.25rem;">
      <h1 class="page-title">Délais de procédure</h1>
      <button class="btn btn-primary" data-action="open-modal" data-modal="delai">${icon("plus", 16)} Nouveau délai</button>
    </div>
    <p class="row-sub2" style="margin-bottom:1rem;">Les durées affichées sont indicatives ; vérifier le délai exact applicable à la procédure.</p>
    ${sorted.length === 0 ? `
      <div class="empty-state">${icon("clock", 30)}<p>Aucun délai enregistré.</p></div>
    ` : `
      <div class="stack">
        ${sorted.map((d) => {
          const j = daysUntil(d.dateEcheance);
          const tone = d.statut === "Accompli" ? "green" : j < 0 ? "red" : j <= 7 ? "red" : j <= 30 ? "gold" : "navy";
          return `
            <div class="card-row">
              <span class="seal ${tone}">${d.statut === "Accompli" ? icon("check", 16) : j < 0 ? "!" : j + "j"}</span>
              <div class="flex-1">
                <div class="row-title">${escapeHtml(d.type)}</div>
                <div class="row-sub truncate">${escapeHtml(dossierLabel(d.dossierId))} · Échéance ${fmtDate(d.dateEcheance)}</div>
                ${d.description ? `<div class="row-sub2" style="margin-top:.15rem;">${escapeHtml(d.description)}</div>` : ""}
              </div>
              <button class="btn btn-outline" style="padding:.35rem .6rem;font-size:.75rem;" data-action="toggle-delai" data-id="${d.id}">${d.statut === "Accompli" ? "Rouvrir" : "Marquer accompli"}</button>
              <button class="icon-btn" data-action="delete-delai" data-id="${d.id}">${icon("trash-2", 15)}</button>
            </div>`;
        }).join("")}
      </div>
    `}
  `;
}

/* ---------------------------------------------------------
   AUDIENCES
--------------------------------------------------------- */
function renderAudiencesList() {
  const sorted = [...S.audiences].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  return `
    <div class="page-head">
      <h1 class="page-title">Agenda des audiences</h1>
      <button class="btn btn-primary" data-action="open-modal" data-modal="audience">${icon("plus", 16)} Nouvelle audience</button>
    </div>
    ${sorted.length === 0 ? `
      <div class="empty-state">${icon("calendar", 30)}<p>Aucune audience programmée.</p></div>
    ` : `
      <div class="stack">
        ${sorted.map((a) => {
          const parts = fmtDate(a.date).split(" ");
          return `
            <div class="card-row">
              <span class="audience-tile lg"><span class="d">${escapeHtml(parts[1] || "")}</span><span class="n">${escapeHtml(parts[0] || "")}</span></span>
              <div class="flex-1">
                <div class="row-title">${escapeHtml(a.typeAudience)} · ${escapeHtml(a.heure)}</div>
                <div class="row-sub truncate">${escapeHtml(dossierLabel(a.dossierId))}</div>
                <div class="row-sub2">${escapeHtml(a.juridiction)}${a.salle ? " · Salle " + escapeHtml(a.salle) : ""}</div>
              </div>
              <button class="icon-btn" data-action="delete-audience" data-id="${a.id}">${icon("trash-2", 15)}</button>
            </div>`;
        }).join("")}
      </div>
    `}
  `;
}

/* ---------------------------------------------------------
   FACTURATION
--------------------------------------------------------- */
function renderFacturationList() {
  const total = S.factures.reduce((s, f) => s + Number(f.montantHonoraires) + Number(f.montantDebours || 0), 0);
  const impaye = getFacturesImpayees().reduce((s, f) => s + Number(f.montantHonoraires) + Number(f.montantDebours || 0), 0);
  return `
    <div class="page-head">
      <h1 class="page-title">Facturation & honoraires</h1>
      <button class="btn btn-primary" data-action="open-modal" data-modal="facture">${icon("plus", 16)} Nouvelle facture</button>
    </div>
    <div class="stat-grid">
      <div class="stat-mini"><div class="l">Total facturé</div><div class="v">${FCFA(total)}</div></div>
      <div class="stat-mini"><div class="l">Solde impayé</div><div class="v red">${FCFA(impaye)}</div></div>
    </div>
    ${S.factures.length === 0 ? `
      <div class="empty-state">${icon("receipt", 30)}<p>Aucune facture émise.</p></div>
    ` : `
      <div class="stack">
        ${S.factures.map((f) => `
          <div class="card-row">
            <span class="seal ${f.statut === "Payée" ? "green" : f.statut === "En retard" ? "red" : "gold"}"><span class="font-mono" style="font-size:9px;">${escapeHtml((f.numero.split("-")[2] || ""))}</span></span>
            <div class="flex-1">
              <div class="flex-row">
                <span class="row-title">${escapeHtml(f.numero)}</span>
                <span class="badge ${badgeClass(f.statut)}">${escapeHtml(f.statut)}</span>
              </div>
              <div class="row-sub truncate">${escapeHtml(clientName(f.clientId))} · ${escapeHtml(dossierLabel(f.dossierId))}</div>
              <div class="row-sub2">Émise le ${fmtDate(f.dateEmission)}${f.datePaiement ? " · Payée le " + fmtDate(f.datePaiement) : ""}</div>
            </div>
            <div class="font-mono" style="text-align:right;">${FCFA(Number(f.montantHonoraires) + Number(f.montantDebours || 0))}</div>
            ${f.statut !== "Payée" ? `<button class="btn btn-outline green-hover" style="padding:.35rem .6rem;font-size:.75rem;" data-action="mark-paid" data-id="${f.id}">Marquer payée</button>` : ""}
            <button class="icon-btn" data-action="delete-facture" data-id="${f.id}">${icon("trash-2", 15)}</button>
          </div>`).join("")}
      </div>
    `}
  `;
}

/* ---------------------------------------------------------
   GÉNÉRATEUR DE DOCUMENTS
--------------------------------------------------------- */
function buildDocument(modeleId, { dossier, client, avocat, extra }) {
  const lieu = "N'Djaména";
  const date = fmtDate(todayISO());
  const PH = (label) => `[${label} À COMPLÉTER]`;

  if (modeleId === "mise-en-demeure") {
    return `MISE EN DEMEURE

${lieu}, le ${date}

À l'attention de : ${extra.destinataire || PH("nom du débiteur")}
Adresse : ${extra.adresseDestinataire || PH("adresse")}

Objet : Mise en demeure de payer — Dossier ${dossier?.numero || PH("numéro de dossier")}

Maître ${avocat?.nom || PH("nom de l'avocat")}, avocat au barreau du Tchad, agissant pour le compte et au nom de ${client?.nom || PH("nom du client")}, a l'honneur de vous adresser la présente mise en demeure.

Attendu que mon client, ${client?.nom || PH("nom du client")}, entretient avec vous des relations contractuelles dans le cadre desquelles vous demeurez redevable d'une somme de ${extra.montant ? FCFA(extra.montant) : PH("montant")} ;

Attendu que malgré les relances amiables demeurées infructueuses, cette somme n'a, à ce jour, fait l'objet d'aucun règlement ;

Attendu qu'aux termes des dispositions de l'Acte uniforme portant organisation des procédures simplifiées de recouvrement et des voies d'exécution (AUPSRVE), tout créancier est fondé à mettre en demeure son débiteur avant l'engagement de toute procédure de recouvrement ;

PAR CES MOTIFS,

Je vous mets en demeure d'avoir à régler la somme de ${extra.montant ? FCFA(extra.montant) : PH("montant")} dans un délai de ${extra.delai || "huit (8)"} jours à compter de la réception de la présente, faute de quoi mon client se réserve le droit d'engager toute procédure judiciaire utile, notamment aux fins d'injonction de payer, sans autre avis ni sommation, et ce à vos frais, risques et périls.

Sous toutes réserves.

Maître ${avocat?.nom || PH("nom de l'avocat")}
Avocat au barreau du Tchad`;
  }

  if (modeleId === "memoire-reponse") {
    return `COUR COMMUNE DE JUSTICE ET D'ARBITRAGE
(CCJA — Abidjan)

MÉMOIRE EN RÉPONSE

Pour : ${client?.nom || PH("nom du défendeur / intimé")}
Ayant pour conseil : Maître ${avocat?.nom || PH("nom de l'avocat")}, avocat au barreau du Tchad

Contre : ${extra.partieAdverse || PH("nom du requérant / appelant")}

Dossier n° ${dossier?.numero || PH("numéro de dossier")}

PLAISE À LA COUR,

FAITS ET PROCÉDURE

Attendu que ${PH("rappel des faits de la cause")} ;

Attendu que par acte du ${PH("date")}, ${extra.partieAdverse || PH("le requérant")} a saisi la Cour de céans aux fins de ${PH("objet de la demande")} ;

DISCUSSION

Attendu qu'il résulte des pièces versées au débat que ${PH("argumentation en fait")} ;

Attendu qu'en droit, aux termes des dispositions applicables du droit OHADA, notamment ${PH("acte uniforme et articles visés")}, ${PH("argumentation en droit")} ;

Attendu, dès lors, que les prétentions de la partie adverse sont mal fondées et ne sauraient prospérer ;

PAR CES MOTIFS,

Plaise à la Cour :

- Dire et juger le présent mémoire en réponse recevable et bien fondé ;
- ${PH("dispositif — demandes précises")} ;
- Condamner ${extra.partieAdverse || PH("le requérant")} aux entiers dépens.

Sous toutes réserves.

${lieu}, le ${date}

Maître ${avocat?.nom || PH("nom de l'avocat")}
Avocat au barreau du Tchad, pour ${client?.nom || PH("nom du client")}`;
  }

  if (modeleId === "assignation") {
    return `ASSIGNATION

L'AN ${new Date().getFullYear()}, le ${date}

À LA REQUÊTE DE : ${client?.nom || PH("nom du demandeur")}, ${PH("qualité et adresse")}
Ayant pour conseil Maître ${avocat?.nom || PH("nom de l'avocat")}, avocat au barreau du Tchad

J'AI, HUISSIER SOUSSIGNÉ, DONNÉ ASSIGNATION À :

${extra.destinataire || PH("nom du défendeur")}, ${extra.adresseDestinataire || PH("adresse")}

D'AVOIR À COMPARAÎTRE devant ${dossier?.juridiction || PH("juridiction compétente")}, à l'audience du ${PH("date d'audience")}, pour :

Attendu que ${PH("exposé sommaire des faits et du fondement juridique de la demande")} ;

Attendu qu'il y a lieu, dans ces conditions, de saisir la juridiction de céans ;

PAR CES MOTIFS,

Voir ${extra.destinataire || PH("le défendeur")} :

- ${PH("dispositif des demandes")} ;
- Le voir condamner aux entiers dépens.

SOUS TOUTES RÉSERVES.

Dossier n° ${dossier?.numero || PH("numéro de dossier")}`;
  }

  if (modeleId === "conclusions") {
    return `CONCLUSIONS

Pour : ${client?.nom || PH("nom du concluant")}
Défendeur / Demandeur

Contre : ${extra.partieAdverse || PH("partie adverse")}

Devant : ${dossier?.juridiction || PH("juridiction saisie")}
Dossier n° ${dossier?.numero || PH("numéro de dossier")}

PLAISE AU TRIBUNAL,

RAPPEL DES FAITS ET DE LA PROCÉDURE

Attendu que ${PH("rappel des faits")} ;

DISCUSSION

I. Sur la recevabilité

Attendu que ${PH("argumentation sur la recevabilité")} ;

II. Sur le fond

Attendu que ${PH("argumentation au fond, moyens de droit et de fait")} ;

Attendu qu'il résulte de ce qui précède que les demandes formulées par ${client?.nom || PH("le concluant")} sont bien fondées ;

PAR CES MOTIFS,

Plaise au Tribunal :

- ${PH("dispositif — demandes précises")} ;
- Condamner ${extra.partieAdverse || PH("la partie adverse")} aux entiers dépens.

SOUS TOUTES RÉSERVES.

${lieu}, le ${date}
Maître ${avocat?.nom || PH("nom de l'avocat")}`;
  }

  return "";
}

function renderDocumentsGenerator() {
  const g = S.docgen;
  const dossier = S.dossiers.find((d) => d.id === g.dossierId);
  const client = S.clients.find((c) => c.id === dossier?.clientId);
  const currentUser = S.users.find((u) => u.id === S.currentUserId);
  const texte = buildDocument(g.modeleId, { dossier, client, avocat: currentUser, extra: g.extra });

  const needsDestinataire = g.modeleId === "mise-en-demeure" || g.modeleId === "assignation";
  const needsMontant = g.modeleId === "mise-en-demeure";
  const needsPartieAdverse = g.modeleId === "memoire-reponse" || g.modeleId === "conclusions";

  return `
    <h1 class="page-title" style="margin-bottom:.25rem;">Génération de documents</h1>
    <p class="row-sub2" style="margin-bottom:1.25rem;">Trame rédigée selon les formules classiques du style juridique francophone. Les mentions entre crochets sont à compléter — aucune donnée n'est inventée.</p>

    <div class="docgen-grid">
      <div>
        <label class="field">
          <span class="field-label">Modèle</span>
          <select id="docgen-modele" class="input" data-scope="docgen" data-field="modeleId">
            ${MODELES_DOCUMENTS.map((m) => `<option value="${m.id}" ${g.modeleId === m.id ? "selected" : ""}>${m.label}</option>`).join("")}
          </select>
        </label>
        <label class="field">
          <span class="field-label">Dossier</span>
          <select id="docgen-dossier" class="input" data-scope="docgen" data-field="dossierId">
            <option value="">— aucun —</option>
            ${S.dossiers.map((d) => `<option value="${d.id}" ${g.dossierId === d.id ? "selected" : ""}>${escapeHtml(d.numero + " — " + d.titre)}</option>`).join("")}
          </select>
        </label>

        ${needsDestinataire ? `
          <label class="field">
            <span class="field-label">Destinataire</span>
            <input id="docgen-destinataire" class="input" data-scope="docgen-extra" data-field="destinataire" value="${escapeHtml(g.extra.destinataire)}" />
          </label>
          <label class="field">
            <span class="field-label">Adresse du destinataire</span>
            <input id="docgen-adresse" class="input" data-scope="docgen-extra" data-field="adresseDestinataire" value="${escapeHtml(g.extra.adresseDestinataire)}" />
          </label>
        ` : ""}
        ${needsMontant ? `
          <label class="field">
            <span class="field-label">Montant dû (FCFA)</span>
            <input id="docgen-montant" type="number" class="input" data-scope="docgen-extra" data-field="montant" value="${escapeHtml(g.extra.montant)}" />
          </label>
          <label class="field">
            <span class="field-label">Délai accordé (jours)</span>
            <input id="docgen-delai" class="input" data-scope="docgen-extra" data-field="delai" value="${escapeHtml(g.extra.delai)}" placeholder="8" />
          </label>
        ` : ""}
        ${needsPartieAdverse ? `
          <label class="field">
            <span class="field-label">Partie adverse</span>
            <input id="docgen-partie" class="input" data-scope="docgen-extra" data-field="partieAdverse" value="${escapeHtml(g.extra.partieAdverse)}" />
          </label>
        ` : ""}
      </div>

      <div class="docgen-preview">
        <div class="docgen-preview-head">
          <span>Aperçu</span>
          <button id="btn-copy-doc" class="btn btn-outline" style="padding:.35rem .6rem;font-size:.75rem;" data-action="copy-doc">
            ${S.ui.docCopied ? icon("check", 13) + " Copié" : icon("copy", 13) + " Copier"}
          </button>
        </div>
        <pre id="docgen-pre" class="docgen-pre font-mono">${escapeHtml(texte)}</pre>
      </div>
    </div>
  `;
}

/* ---------------------------------------------------------
   MODALS (formulaires)
--------------------------------------------------------- */
function modalWrap(title, wide, bodyHtml) {
  return `
    <div class="modal-overlay" data-action="close-modal-backdrop">
      <div class="modal ${wide ? "wide" : ""}" data-stop-close>
        <div class="modal-header">
          <h3 class="modal-title">${title}</h3>
          <button class="modal-close" data-action="close-modal">${icon("x", 20)}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    </div>
  `;
}

function renderModal(currentUser) {
  const m = S.modal;
  if (m.type === "dossier") return renderDossierForm();
  if (m.type === "client") return renderClientForm();
  if (m.type === "delai") return renderDelaiForm();
  if (m.type === "audience") return renderAudienceForm();
  if (m.type === "facture") return renderFactureForm();
  return "";
}

function renderDossierForm() {
  const f = S.modal.form;
  if (S.clients.length === 0) {
    return modalWrap("Nouveau dossier", true, `<p class="warn-text">Créez d'abord un client dans l'onglet « Clients ».</p>`);
  }
  const valid = f.titre.trim() && f.clientId;
  return modalWrap("Nouveau dossier", true, `
    <label class="field">
      <span class="field-label">Intitulé du dossier</span>
      <input id="f-titre" class="input" data-scope="form" data-field="titre" value="${escapeHtml(f.titre)}" placeholder="Ex : BCC c/ Époux Nadjirongar — saisie immobilière" />
    </label>
    <div class="form-grid-2">
      <label class="field">
        <span class="field-label">Client</span>
        <select id="f-clientId" class="input" data-scope="form" data-field="clientId">
          ${S.clients.map((c) => `<option value="${c.id}" ${f.clientId === c.id ? "selected" : ""}>${escapeHtml(c.nom)}</option>`).join("")}
        </select>
      </label>
      <label class="field">
        <span class="field-label">Partie adverse (facultatif)</span>
        <input id="f-partieAdverse" class="input" data-scope="form" data-field="partieAdverse" value="${escapeHtml(f.partieAdverse)}" />
      </label>
      <label class="field">
        <span class="field-label">Type de dossier</span>
        <select id="f-type" class="input" data-scope="form" data-field="type">
          ${TYPES_DOSSIER.map((t) => `<option ${f.type === t ? "selected" : ""}>${t}</option>`).join("")}
        </select>
      </label>
      <label class="field">
        <span class="field-label">Juridiction</span>
        <select id="f-juridiction" class="input" data-scope="form" data-field="juridiction">
          ${JURIDICTIONS.map((j) => `<option ${f.juridiction === j ? "selected" : ""}>${j}</option>`).join("")}
        </select>
      </label>
      <label class="field">
        <span class="field-label">Avocat responsable</span>
        <select id="f-avocatResponsable" class="input" data-scope="form" data-field="avocatResponsable">
          ${S.users.map((u) => `<option value="${u.id}" ${f.avocatResponsable === u.id ? "selected" : ""}>${escapeHtml(u.nom)}</option>`).join("")}
        </select>
      </label>
    </div>
    <label class="field">
      <span class="field-label">Description / objet du litige</span>
      <textarea id="f-description" class="input" rows="3" data-scope="form" data-field="description">${escapeHtml(f.description)}</textarea>
    </label>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="close-modal">Annuler</button>
      <button class="btn btn-primary" data-action="save-dossier" ${valid ? "" : "disabled"}>Créer le dossier</button>
    </div>
  `);
}

function renderClientForm() {
  const f = S.modal.form;
  return modalWrap("Nouveau client", false, `
    <label class="field">
      <span class="field-label">Nom / Raison sociale</span>
      <input id="f-nom" class="input" data-scope="form" data-field="nom" value="${escapeHtml(f.nom)}" />
    </label>
    <label class="field">
      <span class="field-label">Type</span>
      <select id="f-ctype" class="input" data-scope="form" data-field="type">
        <option ${f.type === "Personne physique" ? "selected" : ""}>Personne physique</option>
        <option ${f.type === "Personne morale" ? "selected" : ""}>Personne morale</option>
      </select>
    </label>
    <label class="field">
      <span class="field-label">Téléphone</span>
      <input id="f-telephone" class="input" data-scope="form" data-field="telephone" value="${escapeHtml(f.telephone)}" placeholder="+235 …" />
    </label>
    <label class="field">
      <span class="field-label">Email</span>
      <input id="f-email" class="input" data-scope="form" data-field="email" value="${escapeHtml(f.email)}" />
    </label>
    <label class="field">
      <span class="field-label">Adresse</span>
      <input id="f-adresse" class="input" data-scope="form" data-field="adresse" value="${escapeHtml(f.adresse)}" />
    </label>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="close-modal">Annuler</button>
      <button class="btn btn-primary" data-action="save-client" ${f.nom.trim() ? "" : "disabled"}>Enregistrer</button>
    </div>
  `);
}

function renderDelaiForm() {
  const f = S.modal.form;
  if (S.dossiers.length === 0) {
    return modalWrap("Nouveau délai", false, `<p class="warn-text">Créez d'abord un dossier.</p>`);
  }
  const hint = (TYPES_DELAI.find((t) => t.label === f.type) || {}).hint;
  return modalWrap("Nouveau délai", false, `
    <label class="field">
      <span class="field-label">Dossier</span>
      <select id="f-dossierId" class="input" data-scope="form" data-field="dossierId">
        ${S.dossiers.map((d) => `<option value="${d.id}" ${f.dossierId === d.id ? "selected" : ""}>${escapeHtml(d.numero + " — " + d.titre)}</option>`).join("")}
      </select>
    </label>
    <label class="field">
      <span class="field-label">Type de délai</span>
      <select id="f-dtype" class="input" data-scope="form" data-field="type">
        ${TYPES_DELAI.map((t) => `<option ${f.type === t.label ? "selected" : ""}>${t.label}</option>`).join("")}
      </select>
    </label>
    ${hint ? `<p class="hint">${hint}</p>` : ""}
    <label class="field">
      <span class="field-label">Date d'échéance</span>
      <input id="f-dateEcheance" type="date" class="input" data-scope="form" data-field="dateEcheance" value="${escapeHtml(f.dateEcheance)}" />
    </label>
    <label class="field">
      <span class="field-label">Note (facultatif)</span>
      <textarea id="f-description" class="input" rows="2" data-scope="form" data-field="description">${escapeHtml(f.description)}</textarea>
    </label>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="close-modal">Annuler</button>
      <button class="btn btn-primary" data-action="save-delai">Enregistrer</button>
    </div>
  `);
}

function renderAudienceForm() {
  const f = S.modal.form;
  if (S.dossiers.length === 0) {
    return modalWrap("Nouvelle audience", false, `<p class="warn-text">Créez d'abord un dossier.</p>`);
  }
  return modalWrap("Nouvelle audience", false, `
    <label class="field">
      <span class="field-label">Dossier</span>
      <select id="f-dossierId" class="input" data-scope="form" data-field="dossierId">
        ${S.dossiers.map((d) => `<option value="${d.id}" ${f.dossierId === d.id ? "selected" : ""}>${escapeHtml(d.numero + " — " + d.titre)}</option>`).join("")}
      </select>
    </label>
    <div class="form-grid-2">
      <label class="field">
        <span class="field-label">Date</span>
        <input id="f-date" type="date" class="input" data-scope="form" data-field="date" value="${escapeHtml(f.date)}" />
      </label>
      <label class="field">
        <span class="field-label">Heure</span>
        <input id="f-heure" type="time" class="input" data-scope="form" data-field="heure" value="${escapeHtml(f.heure)}" />
      </label>
    </div>
    <label class="field">
      <span class="field-label">Type d'audience</span>
      <select id="f-typeAudience" class="input" data-scope="form" data-field="typeAudience">
        ${TYPES_AUDIENCE.map((t) => `<option ${f.typeAudience === t ? "selected" : ""}>${t}</option>`).join("")}
      </select>
    </label>
    <label class="field">
      <span class="field-label">Juridiction</span>
      <select id="f-juridiction" class="input" data-scope="form" data-field="juridiction">
        ${JURIDICTIONS.map((j) => `<option ${f.juridiction === j ? "selected" : ""}>${j}</option>`).join("")}
      </select>
    </label>
    <label class="field">
      <span class="field-label">Salle (facultatif)</span>
      <input id="f-salle" class="input" data-scope="form" data-field="salle" value="${escapeHtml(f.salle)}" />
    </label>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="close-modal">Annuler</button>
      <button class="btn btn-primary" data-action="save-audience">Enregistrer</button>
    </div>
  `);
}

function renderFactureForm() {
  const f = S.modal.form;
  if (S.dossiers.length === 0 || S.clients.length === 0) {
    return modalWrap("Nouvelle facture", false, `<p class="warn-text">Créez d'abord un client et un dossier.</p>`);
  }
  return modalWrap("Nouvelle facture", false, `
    <label class="field">
      <span class="field-label">Dossier</span>
      <select id="f-dossierId" class="input" data-scope="form" data-field="dossierId" data-linked-client="1">
        ${S.dossiers.map((d) => `<option value="${d.id}" ${f.dossierId === d.id ? "selected" : ""}>${escapeHtml(d.numero + " — " + d.titre)}</option>`).join("")}
      </select>
    </label>
    <label class="field">
      <span class="field-label">Client</span>
      <select id="f-clientId" class="input" data-scope="form" data-field="clientId">
        ${S.clients.map((c) => `<option value="${c.id}" ${f.clientId === c.id ? "selected" : ""}>${escapeHtml(c.nom)}</option>`).join("")}
      </select>
    </label>
    <div class="form-grid-2">
      <label class="field">
        <span class="field-label">Honoraires (FCFA)</span>
        <input id="f-montantHonoraires" type="number" class="input" data-scope="form" data-field="montantHonoraires" value="${escapeHtml(f.montantHonoraires)}" />
      </label>
      <label class="field">
        <span class="field-label">Débours (FCFA)</span>
        <input id="f-montantDebours" type="number" class="input" data-scope="form" data-field="montantDebours" value="${escapeHtml(f.montantDebours)}" />
      </label>
    </div>
    <label class="field">
      <span class="field-label">Mode de paiement</span>
      <select id="f-modePaiement" class="input" data-scope="form" data-field="modePaiement">
        ${["Virement bancaire", "Espèces", "Mobile money", "Chèque"].map((mp) => `<option ${f.modePaiement === mp ? "selected" : ""}>${mp}</option>`).join("")}
      </select>
    </label>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="close-modal">Annuler</button>
      <button class="btn btn-primary" data-action="save-facture" ${f.montantHonoraires ? "" : "disabled"}>Émettre la facture</button>
    </div>
  `);
}

/* ---------------------------------------------------------
   ACTIONS
--------------------------------------------------------- */
function openModal(type, payload) {
  payload = payload || {};
  let form;
  if (type === "dossier") {
    form = { titre: "", clientId: S.clients[0]?.id || "", type: TYPES_DOSSIER[0], juridiction: JURIDICTIONS[0], avocatResponsable: S.users[0]?.id || "", partieAdverse: "", description: "" };
  } else if (type === "client") {
    form = { nom: "", type: "Personne physique", telephone: "", email: "", adresse: "" };
  } else if (type === "delai") {
    form = { dossierId: payload.dossierId || S.dossiers[0]?.id || "", type: TYPES_DELAI[0].label, dateEcheance: todayISO(), description: "" };
  } else if (type === "audience") {
    form = { dossierId: payload.dossierId || S.dossiers[0]?.id || "", date: todayISO(), heure: "08:00", typeAudience: TYPES_AUDIENCE[0], juridiction: JURIDICTIONS[0], salle: "" };
  } else if (type === "facture") {
    form = { dossierId: payload.dossierId || S.dossiers[0]?.id || "", clientId: payload.clientId || S.clients[0]?.id || "", montantHonoraires: "", montantDebours: "", modePaiement: "Virement bancaire" };
  }
  S.modal = { type, form };
  render();
}
function closeModal() { S.modal = null; render(); }

function bindEvents() {
  root.onclick = (e) => {
    const overlay = e.target.closest("[data-action='close-modal-backdrop']");
    if (overlay && e.target === overlay) { closeModal(); return; }

    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.getAttribute("data-action");
    const id = el.getAttribute("data-id");

    switch (action) {
      case "select-user": {
        S.currentUserId = id; S.ui.showNewUser = false; S.ui.newUserNom = ""; render(); break;
      }
      case "show-new-user": S.ui.showNewUser = true; render(); break;
      case "hide-new-user": S.ui.showNewUser = false; render(); break;
      case "create-user": {
        const nom = S.ui.newUserNom.trim();
        if (!nom) break;
        const u = { id: uid(), nom, role: S.ui.newUserRole };
        persistUsers([...S.users, u]);
        S.currentUserId = u.id;
        S.ui.showNewUser = false; S.ui.newUserNom = "";
        render();
        break;
      }
      case "switch-user": S.currentUserId = null; render(); break;
      case "set-tab": {
        S.tab = el.getAttribute("data-tab"); S.selectedDossierId = null; render(); break;
      }
      case "go-dossier": S.selectedDossierId = id; S.tab = "dossiers"; render(); break;
      case "open-dossier": S.selectedDossierId = id; render(); break;
      case "back-dossiers": S.selectedDossierId = null; render(); break;
      case "open-modal": {
        const modal = el.getAttribute("data-modal");
        const payload = { dossierId: el.getAttribute("data-dossier-id") || undefined, clientId: el.getAttribute("data-client-id") || undefined };
        openModal(modal, payload);
        break;
      }
      case "close-modal": closeModal(); break;
      case "generate-doc": {
        S.docgen.dossierId = el.getAttribute("data-dossier-id");
        S.tab = "documents";
        render();
        break;
      }
      case "toggle-delai": {
        persistDelais(S.delais.map((d) => d.id === id ? { ...d, statut: d.statut === "Accompli" ? "À venir" : "Accompli" } : d));
        render();
        break;
      }
      case "delete-delai": persistDelais(S.delais.filter((d) => d.id !== id)); render(); break;
      case "delete-audience": persistAudiences(S.audiences.filter((a) => a.id !== id)); render(); break;
      case "delete-client": persistClients(S.clients.filter((c) => c.id !== id)); render(); break;
      case "mark-paid": {
        persistFactures(S.factures.map((f) => f.id === id ? { ...f, statut: "Payée", datePaiement: todayISO() } : f));
        render();
        break;
      }
      case "delete-facture": persistFactures(S.factures.filter((f) => f.id !== id)); render(); break;
      case "copy-doc": {
        const pre = document.getElementById("docgen-pre");
        const text = pre ? pre.textContent : "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        S.ui.docCopied = true; render();
        setTimeout(() => { S.ui.docCopied = false; render(); }, 1500);
        break;
      }
      case "save-dossier": {
        const f = S.modal.form;
        if (!f.titre.trim() || !f.clientId) break;
        const year = new Date().getFullYear();
        const seq = String(S.dossiers.filter((d) => d.numero.includes(String(year))).length + 1).padStart(3, "0");
        const d = { id: uid(), numero: `DOS-${year}-${seq}`, dateOuverture: todayISO(), statut: "Ouvert", ...f };
        persistDossiers([d, ...S.dossiers]);
        closeModal();
        break;
      }
      case "save-client": {
        const f = S.modal.form;
        if (!f.nom.trim()) break;
        persistClients([{ id: uid(), ...f }, ...S.clients]);
        closeModal();
        break;
      }
      case "save-delai": {
        const f = S.modal.form;
        persistDelais([{ id: uid(), statut: "À venir", ...f }, ...S.delais]);
        closeModal();
        break;
      }
      case "save-audience": {
        const f = S.modal.form;
        persistAudiences([{ id: uid(), ...f }, ...S.audiences]);
        closeModal();
        break;
      }
      case "save-facture": {
        const f = S.modal.form;
        if (!f.montantHonoraires) break;
        const seq = String(S.factures.length + 1).padStart(4, "0");
        persistFactures([{ id: uid(), numero: `FACT-${new Date().getFullYear()}-${seq}`, dateEmission: todayISO(), statut: "Émise", ...f }, ...S.factures]);
        closeModal();
        break;
      }
    }
  };

  root.oninput = handleFieldChange;
  root.onchange = handleFieldChange;
}

function handleFieldChange(e) {
  const el = e.target.closest("[data-scope]");
  if (!el) return;
  const scope = el.getAttribute("data-scope");
  const field = el.getAttribute("data-field");
  const value = el.value;

  if (scope === "ui") {
    S.ui[field] = value;
  } else if (scope === "form" && S.modal) {
    S.modal.form[field] = value;
    if (el.getAttribute("data-linked-client") && field === "dossierId") {
      const d = S.dossiers.find((x) => x.id === value);
      if (d) S.modal.form.clientId = d.clientId;
    }
  } else if (scope === "docgen") {
    S.docgen[field] = value;
  } else if (scope === "docgen-extra") {
    S.docgen.extra[field] = value;
  }
  render();
}

/* ---------------------------------------------------------
   BOOT
--------------------------------------------------------- */
render();
