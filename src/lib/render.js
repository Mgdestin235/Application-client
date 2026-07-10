import { ROLE_LABELS, can } from './permissions.js';

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const h = escapeHtml;

export function fmtMoney(n) {
  const num = Number(n || 0);
  return num.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' FCFA';
}

export function fmtDate(d) {
  if (!d) return '—';
  const date = new Date(d.length === 10 ? d + 'T00:00:00' : d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateTime(d) {
  if (!d) return '—';
  const date = new Date(d.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const NAV_ITEMS = [
  { href: '/', label: 'Tableau de bord', icon: 'grid', cap: null },
  { href: '/clients', label: 'Clients', icon: 'users', cap: 'gererClients' },
  { href: '/dossiers', label: 'Dossiers & procédures', icon: 'folder', cap: 'voirDossiers' },
  { href: '/audiences', label: 'Audiences', icon: 'calendar', cap: 'gererAgenda' },
  { href: '/actes', label: 'Actes juridiques', icon: 'file-text', cap: 'preparerBrouillonActes' },
  { href: '/assistant-ia', label: 'Assistant IA', icon: 'sparkles', cap: 'utiliserIA' },
  { href: '/finances', label: 'Comptabilité', icon: 'wallet', cap: 'voirFinances' },
  { href: '/archives', label: 'Archives', icon: 'archive', cap: 'accederArchives' },
  { href: '/recherche', label: 'Recherche', icon: 'search', cap: null },
  { href: '/rapports', label: 'Rapports', icon: 'bar-chart', cap: 'voirRapportsActivite' },
  { href: '/utilisateurs', label: 'Utilisateurs', icon: 'user-cog', cap: 'gererUtilisateurs' },
];

const ICONS = {
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  'file-text': '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M9 13h6M9 17h6M9 9h1"/>',
  sparkles: '<path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/><path d="M19 15l.7 2.1L22 18l-2.3.9L19 21l-.7-2.1L16 18l2.3-.9z"/>',
  wallet: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5z"/><path d="M17 12h.01"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
  'bar-chart': '<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-4"/>',
  'user-cog': '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a5 5 0 0 1 5-5h1"/><circle cx="18" cy="17" r="3"/><path d="M18 14v1M18 19v1M21 17h-1M16 17h-1M20.1 15.5l-.87.5M15.77 18l-.87.5M15.77 15.5l.87.5M20.1 18l-.87-.5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  scale: '<path d="M12 3v18M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0zM3 21h18M5 7h14M8 4l4-1 4 1"/>',
};

function icon(name, cls = '') {
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}
export { icon };

export function badge(label, tone = 'neutral') {
  return `<span class="badge badge--${tone}">${h(label)}</span>`;
}

export const STATUT_DOSSIER_TONE = {
  en_preparation: ['En préparation', 'neutral'],
  en_cours: ['En cours', 'info'],
  suspendu: ['Suspendu', 'warning'],
  juge: ['Jugé', 'success'],
  clos: ['Clos', 'neutral'],
  archive: ['Archivé', 'neutral'],
};

export function layout({ title, user, active, content, notifCount = 0, theme = 'light' }) {
  const cabinetNom = process.env.CABINET_NOM || "Cabinet d'Avocats";
  const navHtml = NAV_ITEMS.filter((item) => !item.cap || can(user.role_code, item.cap))
    .map(
      (item) => `
      <a href="${item.href}" class="nav-item ${active === item.href ? 'nav-item--active' : ''}">
        ${icon(item.icon)}
        <span>${h(item.label)}</span>
      </a>`
    )
    .join('');

  return `<!doctype html>
<html lang="fr" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)} — Thémis Tchad</title>
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0f2a3d">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/icon-192.svg">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<div class="app-shell">
  <aside class="sidebar" id="sidebar">
    <div class="sidebar__brand">
      ${icon('scale', 'brand-icon')}
      <div>
        <strong>Thémis Tchad</strong>
        <small>${h(cabinetNom)}</small>
      </div>
    </div>
    <nav class="sidebar__nav">${navHtml}</nav>
    <div class="sidebar__footer">
      <small>Espace OHADA &middot; République du Tchad</small>
    </div>
  </aside>

  <div class="main-col">
    <header class="topbar">
      <button class="icon-btn only-mobile" id="btn-toggle-sidebar" aria-label="Menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
      <div class="topbar__title">${h(title)}</div>
      <div class="topbar__actions">
        <button class="icon-btn" id="btn-theme-toggle" aria-label="Basculer le thème">
          ${icon('sun', 'icon-sun')}${icon('moon', 'icon-moon')}
        </button>
        <div class="notif-wrap">
          <button class="icon-btn" id="btn-notif" aria-label="Notifications">
            ${icon('bell')}
            ${notifCount > 0 ? `<span class="notif-dot">${notifCount > 9 ? '9+' : notifCount}</span>` : ''}
          </button>
          <div class="notif-panel" id="notif-panel" hidden>
            <div class="notif-panel__header">Notifications</div>
            <div class="notif-panel__list" id="notif-list">
              <div class="notif-empty">Chargement…</div>
            </div>
          </div>
        </div>
        <div class="user-chip">
          <span class="avatar" style="background:${h(user.avatar_couleur || '#0f6b5c')}">${h((user.prenom || '?')[0])}${h((user.nom || '?')[0])}</span>
          <div class="user-chip__meta">
            <strong>${h(user.prenom)} ${h(user.nom)}</strong>
            <small>${h(ROLE_LABELS[user.role_code] || user.role_code)}</small>
          </div>
        </div>
        <form method="post" action="/deconnexion">
          <button class="icon-btn" title="Déconnexion" aria-label="Déconnexion">${icon('logout')}</button>
        </form>
      </div>
    </header>
    <main class="content">
      ${content}
    </main>
  </div>
</div>
<div class="toast-container" id="toast-container"></div>
<script src="/js/app.js" defer></script>
</body>
</html>`;
}

export function authLayout({ title, content }) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title)} — Thémis Tchad</title>
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0f2a3d">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css">
</head>
<body class="auth-body">
  ${content}
<script src="/js/app.js" defer></script>
</body>
</html>`;
}

export function card(inner, cls = '') {
  return `<div class="card ${cls}">${inner}</div>`;
}
