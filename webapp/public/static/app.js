// ============================================
// SIGAD - Application Frontend JavaScript
// Partie 1: Core, Auth, Navigation, Dashboard
// ============================================

'use strict';

// ===== ÉTAT GLOBAL =====
const STATE = {
  token: localStorage.getItem('sigad_token'),
  user: null,
  currentPage: 'dashboard',
  lang: localStorage.getItem('sigad_lang') || 'fr',
  charts: {},
  data: {}
};

// ===== TRADUCTIONS BILINGUES =====
const TRANSLATIONS = {
  fr: {
    dashboard: 'Tableau de bord', agents: 'Agents', postes: 'Postes diplomatiques',
    affectations: 'Affectations', conges: 'Congés', rappels: 'Rappels',
    alertes: 'Alertes', documents: 'Documents', audit: 'Journal d\'audit',
    administration: 'Administration', profil: 'Mon profil',
    totalAgents: 'Total agents', affectationsActives: 'Affectations actives',
    affectationsExpirees: 'Affectations expirées', congesAttente: 'Congés en attente',
    rappelsEnCours: 'Rappels en cours', alertesNonLues: 'Alertes non lues',
    bienvenue: 'Bienvenue dans SIGAD', ministereTitre: 'Ministère des Affaires Étrangères',
    republique: 'République du Tchad', search: 'Rechercher...', actions: 'Actions',
    nouveau: 'Nouveau', modifier: 'Modifier', supprimer: 'Supprimer',
    valider: 'Valider', rejeter: 'Rejeter', soumettre: 'Soumettre',
    exportPDF: 'Export PDF', exportExcel: 'Export Excel', filtres: 'Filtres',
    statut: 'Statut', date: 'Date', agent: 'Agent', poste: 'Poste',
    pays: 'Pays', continent: 'Continent', type: 'Type', grade: 'Grade',
    direction: 'Direction', matricule: 'Matricule', nom: 'Nom', prenom: 'Prénom',
    email: 'Email', telephone: 'Téléphone', dateDebut: 'Date de début',
    dateFin: 'Date de fin', duree: 'Durée', motif: 'Motif',
    commentaire: 'Commentaire', save: 'Enregistrer', cancel: 'Annuler',
    close: 'Fermer', confirm: 'Confirmer', loading: 'Chargement...',
    noData: 'Aucune donnée disponible', success: 'Succès', error: 'Erreur',
    warning: 'Avertissement', info: 'Information',
    page: 'Page', de: 'de', resultatsPar: 'Résultats par page',
    affichant: 'Affichage', a: 'à', sur: 'sur', resultats: 'résultats',
    brouillon: 'Brouillon', enValidation: 'En validation', validee: 'Validée',
    rejetee: 'Rejetée', terminee: 'Terminée', enAttente: 'En attente',
    valide: 'Validé', rejete: 'Rejeté', prevu: 'Prévu', enCours: 'En cours',
    execute: 'Exécuté', actif: 'Actif', inactif: 'Inactif',
    masculin: 'Masculin', feminin: 'Féminin',
    moisMission: 'mois de mission', finMission: 'Fin de mission',
    workflow: 'Workflow de validation', historique: 'Historique',
    apercu: 'Aperçu', details: 'Détails',
  },
  ar: {
    dashboard: 'لوحة القيادة', agents: 'الدبلوماسيون', postes: 'المواقع الدبلوماسية',
    affectations: 'التعيينات', conges: 'الإجازات', rappels: 'الاستدعاءات',
    alertes: 'التنبيهات', documents: 'الوثائق', audit: 'سجل المراجعة',
    administration: 'الإدارة', profil: 'ملفي الشخصي',
    totalAgents: 'إجمالي الدبلوماسيين', affectationsActives: 'التعيينات النشطة',
    affectationsExpirees: 'التعيينات المنتهية', congesAttente: 'الإجازات المعلقة',
    rappelsEnCours: 'الاستدعاءات الجارية', alertesNonLues: 'التنبيهات غير المقروءة',
    bienvenue: 'مرحباً بكم في سيغاد', ministereTitre: 'وزارة الشؤون الخارجية',
    republique: 'جمهورية تشاد', search: 'بحث...', actions: 'إجراءات',
    nouveau: 'جديد', modifier: 'تعديل', supprimer: 'حذف',
    valider: 'موافقة', rejeter: 'رفض', soumettre: 'إرسال',
    exportPDF: 'تصدير PDF', exportExcel: 'تصدير Excel', filtres: 'تصفية',
    statut: 'الحالة', date: 'التاريخ', agent: 'الدبلوماسي', poste: 'الموقع',
    pays: 'البلد', continent: 'القارة', type: 'النوع', grade: 'الرتبة',
    direction: 'المديرية', matricule: 'الرقم الوظيفي', nom: 'اسم العائلة', prenom: 'الاسم',
    email: 'البريد الإلكتروني', telephone: 'الهاتف', dateDebut: 'تاريخ البداية',
    dateFin: 'تاريخ النهاية', duree: 'المدة', motif: 'السبب',
    commentaire: 'تعليق', save: 'حفظ', cancel: 'إلغاء',
    close: 'إغلاق', confirm: 'تأكيد', loading: 'جارٍ التحميل...',
    noData: 'لا توجد بيانات', success: 'نجاح', error: 'خطأ',
    warning: 'تحذير', info: 'معلومات',
    page: 'صفحة', de: 'من', resultatsPar: 'نتائج في الصفحة',
    affichant: 'عرض', a: 'إلى', sur: 'من', resultats: 'نتائج',
    brouillon: 'مسودة', enValidation: 'قيد المراجعة', validee: 'معتمد',
    rejetee: 'مرفوض', terminee: 'منتهي', enAttente: 'قيد الانتظار',
    valide: 'موافق عليه', rejete: 'مرفوض', prevu: 'مخطط', enCours: 'جارٍ',
    execute: 'منفذ', actif: 'نشط', inactif: 'غير نشط',
    masculin: 'ذكر', feminin: 'أنثى',
    moisMission: 'أشهر مهمة', finMission: 'نهاية المهمة',
    workflow: 'مسار الاعتماد', historique: 'السجل',
    apercu: 'ملخص', details: 'تفاصيل',
  }
};

function t(key) {
  return TRANSLATIONS[STATE.lang][key] || TRANSLATIONS.fr[key] || key;
}

// ===== NAVIGATION =====
const NAV_ITEMS = [
  { id: 'dashboard', icon: 'fa-chart-pie', key: 'dashboard', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AGENT','AUDITEUR'] },
  { id: 'agents', icon: 'fa-users', key: 'agents', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AGENT','AUDITEUR'] },
  { id: 'postes', icon: 'fa-globe', key: 'postes', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AUDITEUR'] },
  { id: 'affectations', icon: 'fa-briefcase', key: 'affectations', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AGENT','AUDITEUR'] },
  { id: 'conges', icon: 'fa-calendar-check', key: 'conges', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AGENT','AUDITEUR'] },
  { id: 'rappels', icon: 'fa-bell', key: 'rappels', roles: ['ADMIN','DRH','SG','CABINET','AUDITEUR'] },
  { id: 'alertes', icon: 'fa-exclamation-triangle', key: 'alertes', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE'] },
  { id: 'documents', icon: 'fa-file-pdf', key: 'documents', roles: ['ADMIN','DRH','SG','CABINET','AMBASSADE','AGENT','AUDITEUR'] },
  { id: 'audit', icon: 'fa-shield-alt', key: 'audit', roles: ['ADMIN','AUDITEUR','DRH'] },
  { id: 'administration', icon: 'fa-cog', key: 'administration', roles: ['ADMIN'] },
];

function renderNavigation() {
  const user = STATE.user;
  if (!user) return;
  
  const navEl = document.getElementById('nav-items');
  if (!navEl) return;
  
  const items = NAV_ITEMS.filter(item => 
    item.roles.includes(user.role_code) || user.role_code === 'ADMIN'
  );
  
  navEl.innerHTML = items.map(item => `
    <button onclick="showPage('${item.id}')" 
      class="nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-blue-100 hover:text-white transition-all ${STATE.currentPage === item.id ? 'active' : ''}"
      id="nav-${item.id}">
      <i class="fas ${item.icon} w-5 text-center text-sm flex-shrink-0"></i>
      <span class="sidebar-text text-sm font-medium">${t(item.key)}</span>
    </button>
  `).join('');
}

function showPage(pageId) {
  STATE.currentPage = pageId;
  renderNavigation();
  document.getElementById('page-title-header').textContent = t(pageId);
  
  const content = document.getElementById('page-content');
  content.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner"></div></div>`;
  content.className = 'page-enter';
  
  switch(pageId) {
    case 'dashboard': renderDashboard(); break;
    case 'agents': renderAgentsPage(); break;
    case 'postes': renderPostesPage(); break;
    case 'affectations': renderAffectationsPage(); break;
    case 'conges': renderCongesPage(); break;
    case 'rappels': renderRappelsPage(); break;
    case 'alertes': renderAlertesPage(); break;
    case 'documents': renderDocumentsPage(); break;
    case 'audit': renderAuditPage(); break;
    case 'administration': renderAdminPage(); break;
    case 'profil': renderProfilPage(); break;
    default: content.innerHTML = `<div class="text-center py-20 text-gray-500">Page en construction</div>`;
  }
  
  closeUserMenu();
}

// ===== API CALLS =====
async function api(endpoint, options = {}) {
  const baseUrl = window.location.origin;
  const url = `${baseUrl}/api${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...(STATE.token ? { 'Authorization': `Bearer ${STATE.token}` } : {}),
    ...(options.headers || {})
  };
  
  try {
    const response = await fetch(url, { ...options, headers });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: { success: false, message: 'Erreur réseau' } };
  }
}

// ===== AUTH =====
async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const spinner = document.getElementById('login-spinner');
  const btnText = document.getElementById('login-btn-text');
  const errorEl = document.getElementById('login-error');
  
  btn.disabled = true;
  spinner.classList.remove('hidden');
  btnText.textContent = 'Connexion...';
  errorEl.classList.add('hidden');
  
  const email = document.getElementById('login-email').value;
  const mot_de_passe = document.getElementById('login-password').value;
  
  const result = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, mot_de_passe })
  });
  
  if (result.ok && result.data.success) {
    STATE.token = result.data.token;
    STATE.user = result.data.user;
    localStorage.setItem('sigad_token', STATE.token);
    
    document.getElementById('login-page').style.display = 'none';
    initializeApp();
  } else {
    errorEl.textContent = result.data.message || 'Identifiants invalides';
    errorEl.classList.remove('hidden');
  }
  
  btn.disabled = false;
  spinner.classList.add('hidden');
  btnText.textContent = 'Se connecter';
}

function logout() {
  STATE.token = null;
  STATE.user = null;
  localStorage.removeItem('sigad_token');
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('app').style.opacity = '0';
}

function togglePasswordVisibility() {
  const input = document.getElementById('login-password');
  const icon = document.getElementById('eye-icon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'fas fa-eye-slash';
  } else {
    input.type = 'password';
    icon.className = 'fas fa-eye';
  }
}

// ===== INITIALIZATION =====
async function initializeApp() {
  if (!STATE.token) {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('app').style.opacity = '0';
    return;
  }
  
  // Verify token
  const meResult = await api('/auth/me');
  if (!meResult.ok || !meResult.data.success) {
    logout();
    return;
  }
  
  STATE.user = meResult.data.data;
  document.getElementById('app').style.opacity = '1';
  document.getElementById('login-page').style.display = 'none';
  
  // Update UI
  const initials = (STATE.user.prenom[0] + STATE.user.nom[0]).toUpperCase();
  document.getElementById('user-avatar').textContent = initials;
  document.getElementById('header-avatar').textContent = initials;
  document.getElementById('user-name-sidebar').textContent = `${STATE.user.prenom} ${STATE.user.nom}`;
  document.getElementById('user-role-sidebar').textContent = STATE.user.role_nom;
  document.getElementById('header-username').textContent = `${STATE.user.prenom} ${STATE.user.nom}`;
  document.getElementById('dd-username').textContent = `${STATE.user.prenom} ${STATE.user.nom}`;
  document.getElementById('dd-email').textContent = STATE.user.email;
  document.getElementById('dd-role').textContent = STATE.user.role_nom;
  
  renderNavigation();
  
  // Load alerts count
  loadAlertsCount();
  
  // Show dashboard
  showPage('dashboard');
}

async function loadAlertsCount() {
  const result = await api('/alertes?non_lues=1');
  if (result.ok && result.data.success) {
    const count = result.data.data?.length || 0;
    const badge = document.getElementById('alert-badge');
    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : count;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }
}

// ===== DASHBOARD =====
async function renderDashboard() {
  const content = document.getElementById('page-content');
  
  const result = await api('/dashboard/stats');
  if (!result.ok || !result.data.success) {
    content.innerHTML = `<div class="text-center py-20 text-red-500"><i class="fas fa-exclamation-triangle text-3xl mb-3"></i><p>Erreur lors du chargement</p></div>`;
    return;
  }
  
  const stats = result.data.data;
  const kpis = stats.kpis;
  const alertes = stats.alertes_recentes || [];
  const congesRecents = stats.conges_recents || [];
  
  content.innerHTML = `
    <!-- En-tête Dashboard -->
    <div class="mb-6">
      <div class="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl p-6 text-white relative overflow-hidden">
        <div class="relative z-10">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <i class="fas fa-chart-pie text-xl"></i>
            </div>
            <div>
              <h1 class="text-xl font-bold">${t('bienvenue')}, ${STATE.user?.prenom || ''} !</h1>
              <p class="text-blue-200 text-sm">${t('ministereTitre')} — ${t('republique')}</p>
            </div>
          </div>
          <p class="text-blue-200 text-sm mt-2 font-arabic">الوزارة الشؤون الخارجية — جمهورية تشاد</p>
        </div>
        <div class="absolute right-0 top-0 w-64 h-full opacity-10">
          <div class="w-64 h-64 rounded-full bg-white absolute -right-20 -top-10"></div>
        </div>
      </div>
    </div>
    
    <!-- KPI Cards -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      ${renderKPICard('fa-users', kpis.total_agents, t('totalAgents'), '#1e40af', '#dbeafe')}
      ${renderKPICard('fa-briefcase', kpis.affectations_actives, t('affectationsActives'), '#065f46', '#d1fae5')}
      ${renderKPICard('fa-clock', kpis.affectations_expirees, t('affectationsExpirees'), '#92400e', '#fef3c7')}
      ${renderKPICard('fa-calendar-times', kpis.conges_en_attente, t('congesAttente'), '#6b21a8', '#ede9fe')}
      ${renderKPICard('fa-bell', kpis.rappels_en_cours, t('rappelsEnCours'), '#0e7490', '#cffafe')}
      ${renderKPICard('fa-exclamation-circle', kpis.alertes_non_lues, t('alertesNonLues'), '#991b1b', '#fee2e2')}
    </div>
    
    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <!-- Chart Continents -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <i class="fas fa-globe text-blue-600"></i>
          Répartition par continent
        </h3>
        <div class="relative h-52">
          <canvas id="chart-continent"></canvas>
        </div>
      </div>
      
      <!-- Chart Types -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <i class="fas fa-building text-blue-600"></i>
          Répartition par type de poste
        </h3>
        <div class="relative h-52">
          <canvas id="chart-types"></canvas>
        </div>
      </div>
      
      <!-- Chart Évolution -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <i class="fas fa-chart-line text-blue-600"></i>
          Évolution des affectations (12 mois)
        </h3>
        <div class="relative h-52">
          <canvas id="chart-evolution"></canvas>
        </div>
      </div>
      
      <!-- Top Pays -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <i class="fas fa-flag text-blue-600"></i>
          Top 5 pays d'affectation
        </h3>
        <div class="space-y-3">
          ${(stats.graphiques?.top_pays || []).map((p, i) => `
            <div class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center">${i+1}</span>
              <div class="flex-1">
                <div class="flex justify-between items-center mb-1">
                  <span class="text-sm font-medium text-gray-700">${p.pays}</span>
                  <span class="text-sm text-blue-600 font-semibold">${p.total}</span>
                </div>
                <div class="w-full bg-gray-100 rounded-full h-2">
                  <div class="bg-blue-500 h-2 rounded-full" style="width:${Math.min(100, (p.total / (kpis.affectations_actives || 1)) * 100)}%"></div>
                </div>
              </div>
            </div>
          `).join('')}
          ${(stats.graphiques?.top_pays || []).length === 0 ? '<p class="text-gray-400 text-sm text-center py-4">Aucune donnée</p>' : ''}
        </div>
      </div>
    </div>
    
    <!-- Alerts & Recent -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      <!-- Alertes récentes -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-semibold text-gray-800 flex items-center gap-2">
            <i class="fas fa-exclamation-triangle text-amber-500"></i>
            ${t('alertes')} actives
            <span class="ml-1 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium">${alertes.length}</span>
          </h3>
          <button onclick="showPage('alertes')" class="text-blue-600 text-sm hover:underline">Voir tout</button>
        </div>
        <div class="divide-y divide-gray-50">
          ${alertes.length === 0 
            ? '<p class="px-6 py-8 text-gray-400 text-sm text-center">Aucune alerte active</p>'
            : alertes.slice(0,5).map(a => `
              <div class="px-6 py-3 hover:bg-gray-50 transition-colors">
                <div class="flex items-start gap-3">
                  <div class="w-2 h-2 rounded-full mt-2 flex-shrink-0 ${a.priorite === 'Critique' ? 'bg-red-500' : a.priorite === 'Haute' ? 'bg-orange-500' : 'bg-yellow-500'}"></div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm text-gray-700 leading-snug">${a.message}</p>
                    <div class="flex items-center gap-2 mt-1">
                      <span class="text-xs text-gray-400">${formatDateDisplay(a.created_at)}</span>
                      <span class="badge ${getPriorityBadge(a.priorite)}">${a.priorite}</span>
                    </div>
                  </div>
                </div>
              </div>
            `).join('')}
        </div>
      </div>
      
      <!-- Congés en attente -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-semibold text-gray-800 flex items-center gap-2">
            <i class="fas fa-calendar-check text-green-500"></i>
            Congés en attente
            <span class="ml-1 bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-medium">${congesRecents.length}</span>
          </h3>
          <button onclick="showPage('conges')" class="text-blue-600 text-sm hover:underline">Voir tout</button>
        </div>
        <div class="divide-y divide-gray-50">
          ${congesRecents.length === 0
            ? '<p class="px-6 py-8 text-gray-400 text-sm text-center">Aucun congé en attente</p>'
            : congesRecents.map(c => `
              <div class="px-6 py-3 hover:bg-gray-50 transition-colors">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-sm font-medium text-gray-800">${c.agent_prenom} ${c.agent_nom}</p>
                    <p class="text-xs text-gray-500">${c.type_conge} • ${c.nombre_jours || '?'} jours</p>
                  </div>
                  <div class="text-right">
                    <span class="badge badge-warning">${t('enAttente')}</span>
                    <p class="text-xs text-gray-400 mt-1">${formatDateDisplay(c.date_debut)}</p>
                  </div>
                </div>
              </div>
            `).join('')}
        </div>
      </div>
    </div>
  `;
  
  // Render charts
  requestAnimationFrame(() => {
    renderDashboardCharts(stats.graphiques);
  });
}

function renderKPICard(icon, value, label, textColor, bgColor) {
  return `
    <div class="stat-card bg-white rounded-2xl shadow-sm border border-gray-100 p-4 cursor-pointer">
      <div class="flex items-center gap-3 mb-3">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:${bgColor}">
          <i class="fas ${icon} text-sm" style="color:${textColor}"></i>
        </div>
      </div>
      <p class="text-2xl font-bold" style="color:${textColor}">${value || 0}</p>
      <p class="text-xs text-gray-500 mt-1 leading-tight">${label}</p>
    </div>
  `;
}

function renderDashboardCharts(graphiques) {
  if (!graphiques) return;
  
  const colors = ['#1d4ed8','#0891b2','#059669','#d97706','#7c3aed','#dc2626','#db2777','#ea580c'];
  
  // Chart continents
  const contCtx = document.getElementById('chart-continent');
  if (contCtx && graphiques.par_continent?.length > 0) {
    if (STATE.charts.continent) STATE.charts.continent.destroy();
    STATE.charts.continent = new Chart(contCtx, {
      type: 'doughnut',
      data: {
        labels: graphiques.par_continent.map(d => d.continent),
        datasets: [{ data: graphiques.par_continent.map(d => d.total), backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 11 }, padding: 12 } } } }
    });
  }
  
  // Chart types
  const typeCtx = document.getElementById('chart-types');
  if (typeCtx && graphiques.par_type?.length > 0) {
    if (STATE.charts.types) STATE.charts.types.destroy();
    STATE.charts.types = new Chart(typeCtx, {
      type: 'bar',
      data: {
        labels: graphiques.par_type.map(d => d.type),
        datasets: [{ label: 'Affectations', data: graphiques.par_type.map(d => d.total), backgroundColor: colors.slice(0,4), borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });
  }
  
  // Chart évolution
  const evoCtx = document.getElementById('chart-evolution');
  if (evoCtx) {
    if (STATE.charts.evolution) STATE.charts.evolution.destroy();
    const moisData = graphiques.par_mois || [];
    STATE.charts.evolution = new Chart(evoCtx, {
      type: 'line',
      data: {
        labels: moisData.map(d => d.mois),
        datasets: [{ label: 'Affectations', data: moisData.map(d => d.total), borderColor: '#1d4ed8', backgroundColor: 'rgba(29,78,216,0.1)', fill: true, tension: 0.4, pointRadius: 4 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    });
  }
}

// ===== UTILITIES =====
function formatDateDisplay(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}

function getStatutBadge(statut) {
  const map = {
    'Validée': 'badge-success', 'Validé': 'badge-success', 'Approuvé': 'badge-success',
    'Brouillon': 'badge-gray', 'En attente': 'badge-warning', 'En validation': 'badge-warning',
    'Rejetée': 'badge-danger', 'Rejeté': 'badge-danger',
    'Terminée': 'badge-info', 'Exécuté': 'badge-info',
    'Actif': 'badge-success', 'Inactif': 'badge-gray',
    'Prévu': 'badge-info', 'En cours': 'badge-warning',
    'Annulée': 'badge-gray', 'Annulé': 'badge-gray'
  };
  return map[statut] || 'badge-gray';
}

function getPriorityBadge(priorite) {
  const map = { 'Critique': 'badge-danger', 'Haute': 'badge-warning', 'Normale': 'badge-info', 'Faible': 'badge-gray' };
  return map[priorite] || 'badge-gray';
}

function showToast(message, type = 'success', duration = 3000) {
  const container = document.getElementById('toast-container');
  const id = 'toast-' + Date.now();
  const icons = { success: 'fa-check-circle text-green-500', error: 'fa-times-circle text-red-500', warning: 'fa-exclamation-triangle text-amber-500', info: 'fa-info-circle text-blue-500' };
  
  const toast = document.createElement('div');
  toast.id = id;
  toast.className = 'flex items-center gap-3 bg-white shadow-xl border border-gray-100 rounded-xl px-4 py-3 min-w-72 max-w-sm transition-all';
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info} text-lg flex-shrink-0"></i><span class="text-sm text-gray-700 flex-1">${message}</span><button onclick="this.closest('[id]').remove()" class="text-gray-300 hover:text-gray-500 ml-2"><i class="fas fa-times text-xs"></i></button>`;
  
  container.appendChild(toast);
  setTimeout(() => { if (document.getElementById(id)) document.getElementById(id).remove(); }, duration);
}

function openModal(title, content, actions = '') {
  const container = document.getElementById('modal-container');
  container.innerHTML = `
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-screen overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h3 class="text-lg font-semibold text-gray-800">${title}</h3>
          <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600 w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="flex-1 overflow-y-auto p-6">${content}</div>
        ${actions ? `<div class="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 flex-shrink-0">${actions}</div>` : ''}
      </div>
    </div>
  `;
}

function closeModal() {
  document.getElementById('modal-container').innerHTML = '';
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('collapsed');
}

function toggleUserMenu() {
  document.getElementById('user-dropdown').classList.toggle('hidden');
}

function closeUserMenu() {
  document.getElementById('user-dropdown').classList.add('hidden');
}

function toggleLanguage() {
  STATE.lang = STATE.lang === 'fr' ? 'ar' : 'fr';
  localStorage.setItem('sigad_lang', STATE.lang);
  document.getElementById('lang-label').textContent = STATE.lang === 'fr' ? 'عربي' : 'Français';
  
  if (STATE.lang === 'ar') {
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
  } else {
    document.documentElement.setAttribute('dir', 'ltr');
    document.documentElement.setAttribute('lang', 'fr');
  }
  
  renderNavigation();
  showPage(STATE.currentPage);
}

function renderPagination(meta, onPageChange) {
  if (!meta || meta.total_pages <= 1) return '';
  return `
    <div class="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50">
      <p class="text-sm text-gray-600">
        ${t('affichant')} ${((meta.page - 1) * meta.per_page) + 1}–${Math.min(meta.page * meta.per_page, meta.total)} ${t('sur')} ${meta.total} ${t('resultats')}
      </p>
      <div class="flex items-center gap-1">
        <button onclick="${onPageChange}(${meta.page - 1})" ${meta.page <= 1 ? 'disabled' : ''} class="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-sm disabled:opacity-40 hover:bg-blue-50 hover:border-blue-300">
          <i class="fas fa-chevron-left text-xs"></i>
        </button>
        ${Array.from({length: Math.min(5, meta.total_pages)}, (_, i) => {
          const p = Math.max(1, Math.min(meta.page - 2, meta.total_pages - 4)) + i;
          return `<button onclick="${onPageChange}(${p})" class="w-8 h-8 rounded-lg border text-sm ${p === meta.page ? 'bg-blue-800 border-blue-800 text-white' : 'border-gray-200 hover:bg-blue-50'}">${p}</button>`;
        }).join('')}
        <button onclick="${onPageChange}(${meta.page + 1})" ${meta.page >= meta.total_pages ? 'disabled' : ''} class="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-sm disabled:opacity-40 hover:bg-blue-50 hover:border-blue-300">
          <i class="fas fa-chevron-right text-xs"></i>
        </button>
      </div>
    </div>
  `;
}

// Close menu when clicking outside
document.addEventListener('click', (e) => {
  const menu = document.getElementById('user-menu-container');
  if (menu && !menu.contains(e.target)) closeUserMenu();
});

// ===== INITIALIZATION =====
window.addEventListener('DOMContentLoaded', () => {
  if (STATE.lang === 'ar') {
    document.documentElement.setAttribute('dir', 'rtl');
    document.getElementById('lang-label').textContent = 'Français';
  }
  document.getElementById('app').style.opacity = '0';
  document.getElementById('app').style.transition = 'opacity 0.3s ease';
  initializeApp();
});

