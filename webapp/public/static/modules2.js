// ============================================
// SIGAD - Modules Frontend
// Partie 3: Congés, Rappels, Alertes, Documents, Audit, Admin, PDF
// ============================================

// ===== MODULE CONGÉS =====
let congesCurrentPage = 1;
let congesStatut = '';

async function renderCongesPage(page = 1) {
  congesCurrentPage = page;
  const content = document.getElementById('page-content');
  
  const params = new URLSearchParams({ page, per_page: 15, statut: congesStatut });
  const result = await api(`/conges?${params}`);
  if (!result.ok) { content.innerHTML = '<div class="text-center py-20 text-red-500">Erreur</div>'; return; }
  
  const { data: conges, meta } = result.data;
  
  content.innerHTML = `
    <div class="mb-6 flex items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-calendar-check text-blue-700"></i> ${t('conges')}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Gestion des demandes de congés</p>
      </div>
      ${hasPermission('conges.creer') ? `<button onclick="openCongeModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900">
        <i class="fas fa-plus"></i> Nouvelle demande
      </button>` : ''}
    </div>
    
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 p-4">
      <div class="flex gap-3">
        <select class="form-input w-48 text-sm" onchange="congesStatut = this.value; renderCongesPage(1)">
          <option value="">Tous les statuts</option>
          <option value="En attente" ${congesStatut==='En attente'?'selected':''}>En attente</option>
          <option value="Validé" ${congesStatut==='Validé'?'selected':''}>Validé</option>
          <option value="Rejeté" ${congesStatut==='Rejeté'?'selected':''}>Rejeté</option>
        </select>
      </div>
    </div>
    
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full data-table">
          <thead>
            <tr>
              <th>Numéro</th>
              <th>Agent</th>
              <th>Type</th>
              <th>Période</th>
              <th>Jours</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${conges.length === 0 
              ? `<tr><td colspan="7" class="text-center py-10 text-gray-400">${t('noData')}</td></tr>`
              : conges.map(c => `
                <tr>
                  <td><span class="font-mono text-xs bg-green-50 text-green-700 px-2 py-1 rounded">${c.numero}</span></td>
                  <td>
                    <p class="text-sm font-medium">${c.agent_nom} ${c.agent_prenom}</p>
                    <p class="text-xs text-gray-400">${c.agent_matricule}</p>
                  </td>
                  <td><span class="badge badge-info">${c.type_conge}</span></td>
                  <td>
                    <p class="text-xs text-gray-600">${formatDateDisplay(c.date_debut)}</p>
                    <p class="text-xs text-gray-400">→ ${formatDateDisplay(c.date_fin)}</p>
                  </td>
                  <td><span class="font-semibold text-gray-700">${c.nombre_jours || '—'}</span></td>
                  <td><span class="badge ${getStatutBadge(c.statut)}">${c.statut}</span></td>
                  <td>
                    <div class="flex items-center gap-1">
                      ${c.statut === 'En attente' && hasPermission('conges.valider') ? `
                        <button onclick="validerConge(${c.id})" class="w-7 h-7 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center" title="Valider">
                          <i class="fas fa-check text-xs"></i>
                        </button>
                        <button onclick="rejeterConge(${c.id})" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center" title="Refuser">
                          <i class="fas fa-times text-xs"></i>
                        </button>` : ''}
                      <button onclick="genererDecisionConge(${c.id})" class="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 flex items-center justify-center" title="PDF">
                        <i class="fas fa-file-pdf text-xs"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
      ${renderPagination(meta, 'renderCongesPage')}
    </div>
  `;
}

async function openCongeModal() {
  const agentsRes = await api('/agents?per_page=100&statut=Actif');
  const agents = agentsRes.data?.data || [];
  const types = ['Annuel', 'Maladie', 'Maternité', 'Paternité', 'Exceptionnel', 'Formation'];
  
  openModal('Nouvelle demande de congé', `
    <form id="conge-form" class="space-y-4">
      <div>
        <label class="form-label">Agent *</label>
        <select class="form-input" name="agent_id" required>
          <option value="">-- Sélectionner --</option>
          ${agents.map(a => `<option value="${a.id}">${a.nom} ${a.prenom} (${a.matricule})</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Type de congé *</label>
        <select class="form-input" name="type_conge" required>
          ${types.map(t => `<option>${t}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="form-label">Date de début *</label>
          <input type="date" class="form-input" name="date_debut" required>
        </div>
        <div>
          <label class="form-label">Date de fin *</label>
          <input type="date" class="form-input" name="date_fin" required>
        </div>
      </div>
      <div>
        <label class="form-label">Motif</label>
        <textarea class="form-input" name="motif" rows="2" placeholder="Motif de la demande..."></textarea>
      </div>
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="saveConge()" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Enregistrer</button>`
  );
}

async function saveConge() {
  const form = document.getElementById('conge-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(form));
  const result = await api('/conges', { method: 'POST', body: JSON.stringify(data) });
  if (result.ok && result.data.success) {
    showToast('Demande de congé créée', 'success');
    closeModal();
    renderCongesPage(congesCurrentPage);
  } else showToast(result.data.message || 'Erreur', 'error');
}

async function validerConge(id) {
  if (!confirm('Valider cette demande de congé ?')) return;
  const result = await api(`/conges/${id}/valider`, { method: 'PUT', body: JSON.stringify({ commentaire: 'Approuvé' }) });
  if (result.ok) { showToast('Congé validé', 'success'); renderCongesPage(congesCurrentPage); }
}

async function rejeterConge(id) {
  const motif = prompt('Motif du refus (obligatoire) :');
  if (!motif) return;
  const result = await api(`/conges/${id}/rejeter`, { method: 'PUT', body: JSON.stringify({ motif_refus: motif }) });
  if (result.ok) { showToast('Congé refusé', 'info'); renderCongesPage(congesCurrentPage); }
}

// ===== MODULE RAPPELS =====
async function renderRappelsPage(page = 1) {
  const content = document.getElementById('page-content');
  const result = await api(`/rappels?page=${page}&per_page=15`);
  if (!result.ok) { content.innerHTML = '<div class="text-center py-20 text-red-500">Erreur</div>'; return; }
  
  const { data: rappels, meta } = result.data;
  
  content.innerHTML = `
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-bell text-blue-700"></i> ${t('rappels')}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Système de rappel des fins de mission</p>
      </div>
      ${hasPermission('rappels.creer') ? `<button onclick="openRappelModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900">
        <i class="fas fa-plus"></i> Nouveau rappel
      </button>` : ''}
    </div>
    
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full data-table">
          <thead>
            <tr>
              <th>Numéro</th>
              <th>Agent</th>
              <th>Poste</th>
              <th>Date de rappel</th>
              <th>Motif</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rappels.length === 0
              ? `<tr><td colspan="7" class="text-center py-10 text-gray-400">${t('noData')}</td></tr>`
              : rappels.map(r => `
                <tr>
                  <td><span class="font-mono text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded">${r.numero}</span></td>
                  <td>
                    <p class="text-sm font-medium">${r.agent_nom} ${r.agent_prenom}</p>
                    <p class="text-xs text-gray-400">${r.matricule}</p>
                  </td>
                  <td><p class="text-sm text-gray-700">${r.poste_nom}<br><span class="text-xs text-gray-400">${r.pays}</span></p></td>
                  <td>
                    <p class="text-sm font-medium ${new Date(r.date_rappel_prevu) < new Date() ? 'text-red-600' : 'text-gray-700'}">${formatDateDisplay(r.date_rappel_prevu)}</p>
                    ${new Date(r.date_rappel_prevu) < new Date() ? '<span class="text-xs text-red-500">Échéance dépassée</span>' : ''}
                  </td>
                  <td><span class="text-sm text-gray-600">${r.motif_rappel || '—'}</span></td>
                  <td><span class="badge ${getStatutBadge(r.statut)}">${r.statut}</span></td>
                  <td>
                    <div class="flex items-center gap-1">
                      ${r.statut === 'Prévu' && hasPermission('rappels.valider') ? `
                        <button onclick="validerRappel(${r.id})" class="w-7 h-7 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center" title="Valider">
                          <i class="fas fa-check text-xs"></i>
                        </button>` : ''}
                      <button onclick="genererDecisionRappel(${r.id})" class="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 flex items-center justify-center" title="PDF">
                        <i class="fas fa-file-pdf text-xs"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
      ${renderPagination(meta, 'renderRappelsPage')}
    </div>
  `;
}

async function openRappelModal() {
  const [agentsRes, affsRes] = await Promise.all([
    api('/agents?per_page=100&statut=Actif'),
    api('/affectations?statut=Validée&per_page=100')
  ]);
  const agents = agentsRes.data?.data || [];
  const affs = affsRes.data?.data || [];
  
  openModal('Nouveau rappel', `
    <form id="rappel-form" class="space-y-4">
      <div>
        <label class="form-label">Agent *</label>
        <select class="form-input" name="agent_id" required>
          <option value="">-- Sélectionner --</option>
          ${agents.map(a => `<option value="${a.id}">${a.nom} ${a.prenom}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Affectation concernée *</label>
        <select class="form-input" name="affectation_id" required onchange="setPosteFromAff(this)">
          <option value="">-- Sélectionner --</option>
          ${affs.map(a => `<option value="${a.id}" data-poste="${a.poste_id}">${a.numero} — ${a.poste_nom} (${a.pays})</option>`).join('')}
        </select>
      </div>
      <input type="hidden" name="poste_id" id="rappel-poste-id" value="">
      <div>
        <label class="form-label">Date de rappel prévue *</label>
        <input type="date" class="form-input" name="date_rappel_prevu" required>
      </div>
      <div>
        <label class="form-label">Motif</label>
        <select class="form-input" name="motif_rappel">
          ${['Fin de mission','Urgence','Disciplinaire','Médical','Familial','Autre'].map(m => `<option>${m}</option>`).join('')}
        </select>
      </div>
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="saveRappel()" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Enregistrer</button>`
  );
}

function setPosteFromAff(select) {
  const option = select.options[select.selectedIndex];
  document.getElementById('rappel-poste-id').value = option.dataset.poste || '';
}

async function saveRappel() {
  const form = document.getElementById('rappel-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(form));
  const result = await api('/rappels', { method: 'POST', body: JSON.stringify(data) });
  if (result.ok && result.data.success) {
    showToast('Rappel créé', 'success'); closeModal(); renderRappelsPage();
  } else showToast(result.data.message || 'Erreur', 'error');
}

async function validerRappel(id) {
  const result = await api(`/rappels/${id}/valider`, { method: 'PUT', body: '{}' });
  if (result.ok) { showToast('Rappel validé', 'success'); renderRappelsPage(); }
}

// ===== MODULE ALERTES =====
async function renderAlertesPage() {
  const content = document.getElementById('page-content');
  const result = await api('/alertes');
  if (!result.ok) { content.innerHTML = '<div class="text-center py-20 text-red-500">Erreur</div>'; return; }
  
  const alertes = result.data.data || [];
  const nonLues = alertes.filter(a => !a.lue).length;
  
  content.innerHTML = `
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-exclamation-triangle text-amber-500"></i> ${t('alertes')}
          ${nonLues > 0 ? `<span class="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">${nonLues}</span>` : ''}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Alertes automatiques de fin de mission et urgences</p>
      </div>
      <button onclick="marquerToutesLues()" class="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50">
        <i class="fas fa-check-double text-green-500"></i> Tout marquer comme lu
      </button>
    </div>
    
    <div class="space-y-3">
      ${alertes.length === 0 
        ? `<div class="text-center py-16 text-gray-400 bg-white rounded-2xl"><i class="fas fa-bell-slash text-4xl mb-3 block"></i><p>Aucune alerte active</p></div>`
        : alertes.map(a => `
          <div class="bg-white rounded-2xl shadow-sm border ${a.lue ? 'border-gray-100' : 'border-l-4 ' + getAlerteBorderColor(a.priorite)} p-4 ${a.lue ? 'opacity-60' : ''} hover:shadow-md transition-shadow">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${getAlerteIconBg(a.priorite)}">
                <i class="fas ${getAlerteIcon(a.type_alerte)} text-sm ${getAlerteIconColor(a.priorite)}"></i>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <p class="text-sm font-semibold text-gray-800">${a.agent_prenom} ${a.agent_nom}</p>
                    <p class="text-sm text-gray-600 mt-0.5">${a.message}</p>
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0">
                    <span class="badge ${getPriorityBadge(a.priorite)}">${a.priorite}</span>
                    ${!a.lue ? `<button onclick="marquerAlerteLue(${a.id})" class="text-gray-400 hover:text-gray-600 text-xs px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors">
                      <i class="fas fa-eye mr-1"></i> Lu
                    </button>` : '<span class="text-xs text-gray-400 flex items-center gap-1"><i class="fas fa-check-double"></i> Lu</span>'}
                  </div>
                </div>
                <p class="text-xs text-gray-400 mt-2 flex items-center gap-1">
                  <i class="fas fa-clock"></i>${formatDateDisplay(a.created_at)}
                  <span class="badge ${getAlertTypeBadge(a.type_alerte)} ml-2">${formatAlerteType(a.type_alerte)}</span>
                </p>
              </div>
            </div>
          </div>
        `).join('')}
    </div>
  `;
}

function getAlerteBorderColor(p) { return { Critique: 'border-red-500', Haute: 'border-orange-400', Normale: 'border-yellow-400', Faible: 'border-blue-400' }[p] || 'border-gray-200'; }
function getAlerteIconBg(p) { return { Critique: 'bg-red-100', Haute: 'bg-orange-100', Normale: 'bg-yellow-100', Faible: 'bg-blue-100' }[p] || 'bg-gray-100'; }
function getAlerteIconColor(p) { return { Critique: 'text-red-600', Haute: 'text-orange-600', Normale: 'text-yellow-600', Faible: 'text-blue-600' }[p] || 'text-gray-600'; }
function getAlerteIcon(type) { return { Mission_expiree: 'fa-fire-alt', Fin_mission_3mois: 'fa-alarm-clock', Fin_mission_6mois: 'fa-clock', Fin_mission_12mois: 'fa-hourglass', Conge_en_attente: 'fa-calendar', Rappel_prevu: 'fa-bell' }[type] || 'fa-exclamation'; }
function getAlertTypeBadge(type) { return type === 'Mission_expiree' ? 'badge-danger' : type.includes('3mois') ? 'badge-warning' : 'badge-info'; }
function formatAlerteType(type) { return { Mission_expiree: '⚠️ Mission expirée', Fin_mission_3mois: '🔔 3 mois', Fin_mission_6mois: '📅 6 mois', Fin_mission_12mois: '📆 12 mois', Conge_en_attente: '🏖️ Congé', Rappel_prevu: '📣 Rappel' }[type] || type; }

async function marquerAlerteLue(id) {
  await api(`/alertes/${id}/lire`, { method: 'PUT', body: '{}' });
  renderAlertesPage();
  loadAlertsCount();
}

async function marquerToutesLues() {
  await api('/alertes/marquer-toutes-lues', { method: 'POST', body: '{}' });
  showToast('Toutes les alertes marquées comme lues', 'success');
  renderAlertesPage();
  loadAlertsCount();
}

// ===== MODULE DOCUMENTS =====
async function renderDocumentsPage() {
  const content = document.getElementById('page-content');
  
  content.innerHTML = `
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
        <i class="fas fa-file-pdf text-blue-700"></i> ${t('documents')}
      </h2>
      <p class="text-sm text-gray-500 mt-1">Génération de documents officiels et archivage</p>
    </div>
    
    <!-- Generator Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
      ${[
        { icon: 'fa-briefcase', title: 'Décision d\'affectation', desc: 'Génère une décision officielle d\'affectation diplomatique', color: 'blue', action: 'generateDecisionAffectationWizard' },
        { icon: 'fa-bell', title: 'Décision de rappel', desc: 'Génère une décision officielle de rappel de mission', color: 'orange', action: 'generateDecisionRappelWizard' },
        { icon: 'fa-calendar', title: 'Décision de congé', desc: 'Génère une décision d\'autorisation de congé', color: 'green', action: 'generateDecisionCongeWizard' },
        { icon: 'fa-plane', title: 'Ordre de mission', desc: 'Génère un ordre de mission officiel', color: 'purple', action: 'generateOrdreMission' },
        { icon: 'fa-chart-bar', title: 'Rapport RH', desc: 'Génère un rapport complet des ressources humaines', color: 'indigo', action: 'generateRapportRH' },
        { icon: 'fa-table', title: 'Export Excel', desc: 'Exporte la liste des agents et affectations en Excel', color: 'gray', action: 'exportToExcel' },
      ].map(card => `
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all cursor-pointer group" onclick="${card.action}()">
          <div class="w-12 h-12 rounded-xl bg-${card.color}-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i class="fas ${card.icon} text-${card.color}-600 text-lg"></i>
          </div>
          <h3 class="font-semibold text-gray-800 mb-2">${card.title}</h3>
          <p class="text-sm text-gray-500">${card.desc}</p>
          <div class="mt-4 flex items-center gap-2 text-${card.color}-600 text-sm font-medium">
            <i class="fas fa-arrow-right text-xs"></i> Générer
          </div>
        </div>
      `).join('')}
    </div>
    
    <!-- Recent Documents -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="px-6 py-4 border-b border-gray-100">
        <h3 class="font-semibold text-gray-800">Documents récents</h3>
      </div>
      <div class="p-8 text-center text-gray-400">
        <i class="fas fa-folder-open text-4xl mb-3 block opacity-40"></i>
        <p>Les documents générés apparaîtront ici</p>
        <p class="text-xs mt-1">Utilisez les boutons ci-dessus pour générer des documents</p>
      </div>
    </div>
  `;
}

// ===== MODULE AUDIT =====
async function renderAuditPage(page = 1) {
  const content = document.getElementById('page-content');
  const result = await api(`/audit?page=${page}&per_page=25`);
  if (!result.ok) { content.innerHTML = '<div class="text-center py-20 text-red-500">Erreur</div>'; return; }
  
  const { data: logs, meta } = result.data;
  
  content.innerHTML = `
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
        <i class="fas fa-shield-alt text-blue-700"></i> ${t('audit')}
      </h2>
      <p class="text-sm text-gray-500 mt-1">Journal d'audit complet — Les données d'audit ne peuvent pas être supprimées</p>
    </div>
    
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full data-table">
          <thead>
            <tr>
              <th>Date/Heure</th>
              <th>Utilisateur</th>
              <th>Action</th>
              <th>Module</th>
              <th>Entité</th>
              <th>Détails</th>
              <th>IP</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            ${logs.length === 0
              ? `<tr><td colspan="8" class="text-center py-10 text-gray-400">Aucun enregistrement</td></tr>`
              : logs.map(log => `
                <tr>
                  <td class="text-xs text-gray-500 whitespace-nowrap">${formatDateDisplay(log.created_at)}</td>
                  <td><p class="text-sm font-medium text-gray-700">${log.utilisateur_nom || '—'}</p></td>
                  <td><span class="badge ${getAuditActionBadge(log.action)} text-xs">${log.action}</span></td>
                  <td><span class="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded">${log.module}</span></td>
                  <td class="text-xs text-gray-600">${log.entite_type || '—'} ${log.entite_id ? '#'+log.entite_id : ''}</td>
                  <td class="text-xs text-gray-500 max-w-xs truncate">${log.details || '—'}</td>
                  <td class="font-mono text-xs text-gray-400">${log.adresse_ip || '—'}</td>
                  <td><span class="badge ${log.statut === 'Succès' ? 'badge-success' : 'badge-danger'}">${log.statut}</span></td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
      ${renderPagination(meta, 'renderAuditPage')}
    </div>
  `;
}

function getAuditActionBadge(action) {
  const map = { 'CONNEXION': 'badge-success', 'CONNEXION_ECHEC': 'badge-danger', 'CREATION': 'badge-info', 'MODIFICATION': 'badge-warning', 'SUPPRESSION': 'badge-danger', 'ARCHIVAGE': 'badge-gray', 'VALIDATION': 'badge-success', 'REJET': 'badge-danger', 'SOUMISSION': 'badge-info', 'INITIALISATION': 'badge-purple' };
  return map[action] || 'badge-gray';
}

// ===== MODULE ADMINISTRATION =====
async function renderAdminPage() {
  const content = document.getElementById('page-content');
  
  content.innerHTML = `
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
        <i class="fas fa-cog text-blue-700"></i> ${t('administration')}
      </h2>
    </div>
    
    <!-- Tabs -->
    <div class="flex gap-1 mb-6 bg-white rounded-xl p-1 border border-gray-100 shadow-sm w-fit">
      <button onclick="showAdminTab('utilisateurs')" id="tab-utilisateurs" class="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-blue-800 text-white">
        <i class="fas fa-users mr-2"></i>Utilisateurs
      </button>
      <button onclick="showAdminTab('roles')" id="tab-roles" class="px-4 py-2 rounded-lg text-sm font-medium transition-colors text-gray-600 hover:bg-gray-50">
        <i class="fas fa-user-shield mr-2"></i>Rôles
      </button>
      <button onclick="showAdminTab('parametres')" id="tab-parametres" class="px-4 py-2 rounded-lg text-sm font-medium transition-colors text-gray-600 hover:bg-gray-50">
        <i class="fas fa-sliders-h mr-2"></i>Paramètres
      </button>
    </div>
    
    <div id="admin-content"><!-- Content loaded by tabs --></div>
  `;
  
  showAdminTab('utilisateurs');
}

async function showAdminTab(tab) {
  // Update tab styles
  document.querySelectorAll('[id^="tab-"]').forEach(el => {
    el.className = 'px-4 py-2 rounded-lg text-sm font-medium transition-colors text-gray-600 hover:bg-gray-50';
  });
  const activeTab = document.getElementById(`tab-${tab}`);
  if (activeTab) activeTab.className = 'px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-blue-800 text-white';
  
  const container = document.getElementById('admin-content');
  
  if (tab === 'utilisateurs') {
    const result = await api('/utilisateurs');
    const users = result.data?.data || [];
    
    container.innerHTML = `
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-semibold text-gray-800">Utilisateurs du système (${users.length})</h3>
          <button onclick="openUserModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900">
            <i class="fas fa-plus"></i> Nouvel utilisateur
          </button>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full data-table">
            <thead><tr><th>Matricule</th><th>Nom & Prénom</th><th>Email</th><th>Rôle</th><th>Dernière connexion</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><span class="font-mono text-xs">${u.matricule}</span></td>
                  <td><p class="text-sm font-medium">${u.nom} ${u.prenom}</p></td>
                  <td><span class="text-sm text-gray-600">${u.email}</span></td>
                  <td><span class="badge badge-info">${u.role_nom}</span></td>
                  <td class="text-xs text-gray-400">${u.derniere_connexion ? formatDateDisplay(u.derniere_connexion) : 'Jamais'}</td>
                  <td><span class="badge ${u.actif ? 'badge-success' : 'badge-gray'}">${u.actif ? 'Actif' : 'Inactif'}</span></td>
                  <td>
                    <button onclick="toggleUserStatut(${u.id}, ${u.actif})" class="w-7 h-7 rounded-lg ${u.actif ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'} flex items-center justify-center">
                      <i class="fas fa-${u.actif ? 'ban' : 'check'} text-xs"></i>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  } else if (tab === 'roles') {
    const result = await api('/roles');
    const roles = result.data?.data || [];
    
    container.innerHTML = `
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100">
          <h3 class="font-semibold text-gray-800">Rôles et niveaux d'accès</h3>
        </div>
        <div class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${roles.map(r => `
              <div class="p-4 border border-gray-100 rounded-xl hover:border-blue-200 transition-colors">
                <div class="flex items-center gap-3 mb-2">
                  <div class="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <i class="fas fa-user-tag text-blue-700 text-sm"></i>
                  </div>
                  <div>
                    <p class="font-semibold text-gray-800 text-sm">${r.nom}</p>
                    <span class="font-mono text-xs text-gray-400">${r.code}</span>
                  </div>
                </div>
                <p class="text-xs text-gray-500">${r.description || '—'}</p>
                <div class="mt-2 flex items-center gap-2">
                  <span class="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Niveau ${r.niveau}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;
  } else if (tab === 'parametres') {
    container.innerHTML = `
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 class="font-semibold text-gray-800 mb-4">Paramètres du système</h3>
        <div class="space-y-4">
          ${[
            { label: 'Ministère', value: 'Ministère des Affaires Étrangères', key: 'ministere' },
            { label: 'وزارة (Arabe)', value: 'وزارة الشؤون الخارجية', key: 'ministere_ar' },
            { label: 'Pays', value: 'Tchad', key: 'pays' },
            { label: 'Durée standard affectation (mois)', value: '36', key: 'duree_affectation_mois' },
            { label: 'Alerte 12 mois avant fin', value: 'Activée', key: 'alerte_12mois' },
            { label: 'Alerte 6 mois avant fin', value: 'Activée', key: 'alerte_6mois' },
            { label: 'Alerte 3 mois avant fin', value: 'Activée', key: 'alerte_3mois' },
          ].map(p => `
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span class="text-sm font-medium text-gray-700">${p.label}</span>
              <span class="text-sm text-gray-600 bg-white px-3 py-1 rounded-lg border border-gray-200">${p.value}</span>
            </div>
          `).join('')}
        </div>
      </div>`;
  }
}

async function openUserModal() {
  const rolesRes = await api('/roles');
  const roles = rolesRes.data?.data || [];
  
  openModal('Nouvel utilisateur', `
    <form id="user-form" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><label class="form-label">Matricule *</label><input class="form-input" name="matricule" required></div>
        <div><label class="form-label">Nom *</label><input class="form-input" name="nom" required></div>
        <div><label class="form-label">Prénom *</label><input class="form-input" name="prenom" required></div>
        <div><label class="form-label">Email *</label><input type="email" class="form-input" name="email" required></div>
        <div><label class="form-label">Téléphone</label><input class="form-input" name="telephone"></div>
        <div>
          <label class="form-label">Rôle *</label>
          <select class="form-input" name="role_id" required>
            <option value="">-- Sélectionner --</option>
            ${roles.map(r => `<option value="${r.id}">${r.nom}</option>`).join('')}
          </select>
        </div>
        <div class="col-span-2"><label class="form-label">Mot de passe *</label><input type="password" class="form-input" name="mot_de_passe" required placeholder="Minimum 8 caractères"></div>
      </div>
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="saveUser()" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Créer</button>`
  );
}

async function saveUser() {
  const form = document.getElementById('user-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(form));
  const result = await api('/utilisateurs', { method: 'POST', body: JSON.stringify(data) });
  if (result.ok && result.data.success) {
    showToast('Utilisateur créé', 'success'); closeModal(); renderAdminPage();
  } else showToast(result.data.message || 'Erreur', 'error');
}

async function toggleUserStatut(id, actif) {
  const result = await api(`/utilisateurs/${id}/statut`, { method: 'PUT', body: JSON.stringify({ actif: !actif }) });
  if (result.ok) { showToast('Statut mis à jour', 'success'); renderAdminPage(); }
}

// ===== PROFIL =====
async function renderProfilPage() {
  const content = document.getElementById('page-content');
  const user = STATE.user;
  
  content.innerHTML = `
    <div class="max-w-2xl mx-auto">
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="h-32 bg-gradient-to-r from-blue-900 to-blue-700"></div>
        <div class="px-6 pb-6">
          <div class="-mt-12 mb-4">
            <div class="w-24 h-24 rounded-2xl bg-blue-800 border-4 border-white flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              ${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}
            </div>
          </div>
          <h2 class="text-xl font-bold text-gray-800">${user?.prenom} ${user?.nom}</h2>
          <p class="text-blue-700 font-medium text-sm">${user?.role_nom}</p>
          <p class="text-gray-500 text-sm">${user?.email}</p>
          
          <div class="mt-6 space-y-3">
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span class="text-sm text-gray-600">Matricule</span>
              <span class="font-mono text-sm font-medium">${user?.matricule}</span>
            </div>
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span class="text-sm text-gray-600">Rôle</span>
              <span class="badge badge-info">${user?.role_nom}</span>
            </div>
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span class="text-sm text-gray-600">Permissions</span>
              <span class="text-sm font-medium text-blue-700">${user?.permissions?.length || 0} permissions</span>
            </div>
          </div>
          
          <div class="mt-6 p-4 bg-blue-50 rounded-xl">
            <p class="text-sm font-medium text-blue-800 mb-3">Mes permissions :</p>
            <div class="flex flex-wrap gap-2">
              ${(user?.permissions || []).map(p => `<span class="text-xs bg-white border border-blue-100 text-blue-700 px-2 py-0.5 rounded-lg">${p}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ===== PDF GENERATION =====
async function genererDecisionAffectation(id) {
  const result = await api(`/affectations/${id}`);
  if (!result.ok) { showToast('Erreur chargement données', 'error'); return; }
  const aff = result.data.data;
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  
  // Header
  doc.setFillColor(26, 68, 128);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text('RÉPUBLIQUE DU TCHAD', 105, 12, { align: 'center' });
  doc.text('جمهورية تشاد', 105, 18, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text("MINISTÈRE DES AFFAIRES ÉTRANGÈRES", 105, 26, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text('وزارة الشؤون الخارجية', 105, 32, { align: 'center' });
  
  // Title
  doc.setTextColor(26, 68, 128);
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text("DÉCISION D'AFFECTATION DIPLOMATIQUE", 105, 55, { align: 'center' });
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`N° ${aff.numero}`, 105, 63, { align: 'center' });
  
  // Line
  doc.setDrawColor(26, 68, 128);
  doc.setLineWidth(0.5);
  doc.line(20, 68, 190, 68);
  
  // Content
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont(undefined, 'bold');
  doc.text('Considérant :', 20, 80);
  doc.setFont(undefined, 'normal');
  doc.text('- La nécessité de renforcer la représentation diplomatique du Tchad à l\'étranger,', 25, 87);
  doc.text('- Les besoins en personnel qualifié au niveau des postes diplomatiques,', 25, 93);
  doc.text('- Les dispositions du statut des fonctionnaires diplomatiques.', 25, 99);
  
  doc.setFont(undefined, 'bold');
  doc.text('DÉCIDE :', 20, 110);
  
  // Article 1
  doc.setFont(undefined, 'bold');
  doc.text('Article 1er :', 20, 122);
  doc.setFont(undefined, 'normal');
  doc.text(`M./Mme ${aff.agent_nom} ${aff.agent_prenom}, ${aff.grade_nom || 'Diplômate'}, est nommé(e)`, 20, 130);
  doc.text(`et affecté(e) à ${aff.poste_nom}.`, 20, 137);
  
  // Article 2
  doc.setFont(undefined, 'bold');
  doc.text('Article 2 :', 20, 149);
  doc.setFont(undefined, 'normal');
  doc.text(`La durée de la présente affectation est fixée à ${aff.duree_mois} mois,`, 20, 157);
  doc.text(`du ${aff.date_debut} au ${aff.date_fin}.`, 20, 164);
  
  // Article 3
  doc.setFont(undefined, 'bold');
  doc.text('Article 3 :', 20, 176);
  doc.setFont(undefined, 'normal');
  doc.text('Toutes dispositions antérieures contraires à la présente décision sont abrogées.', 20, 184);
  
  // Signature
  doc.setFontSize(9);
  doc.text(`N\'Djaména, le ${new Date().toLocaleDateString('fr-FR')}`, 130, 210);
  doc.setFont(undefined, 'bold');
  doc.text('Le Ministre des Affaires Étrangères', 130, 218, { align: 'center' });
  
  doc.text('Pour ampliation :', 20, 240);
  doc.setFont(undefined, 'normal');
  doc.text('- Le Secrétaire Général du MAE', 25, 247);
  doc.text('- La Direction des Ressources Humaines', 25, 253);
  doc.text('- L\'intéressé(e)', 25, 259);
  
  // Footer
  doc.setFillColor(26, 68, 128);
  doc.rect(0, 282, 210, 15, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont(undefined, 'normal');
  doc.text('SIGAD - Système Intégré de Gestion des Affectations Diplomatiques | MAE - République du Tchad', 105, 290, { align: 'center' });
  doc.text(`Généré le ${new Date().toLocaleString('fr-FR')}`, 105, 294, { align: 'center' });
  
  doc.save(`Decision_Affectation_${aff.numero}.pdf`);
  showToast('Document PDF généré avec succès', 'success');
}

async function genererDecisionConge(id) {
  const result = await api(`/conges?per_page=100`);
  if (!result.ok) { showToast('Erreur', 'error'); return; }
  const conge = result.data.data?.find(c => c.id === id);
  if (!conge) { showToast('Congé non trouvé', 'error'); return; }
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  doc.setFillColor(26, 68, 128);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text("MINISTÈRE DES AFFAIRES ÉTRANGÈRES", 105, 22, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text("DÉCISION D'AUTORISATION DE CONGÉ", 105, 32, { align: 'center' });
  
  doc.setTextColor(0);
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.text(`DÉCISION N° ${conge.numero}`, 105, 55, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Agent : ${conge.agent_nom} ${conge.agent_prenom}`, 20, 75);
  doc.text(`Type de congé : ${conge.type_conge}`, 20, 83);
  doc.text(`Période : du ${conge.date_debut} au ${conge.date_fin}`, 20, 91);
  doc.text(`Durée : ${conge.nombre_jours} jours ouvrables`, 20, 99);
  doc.text(`Motif : ${conge.motif || 'Non précisé'}`, 20, 107);
  
  doc.setFont(undefined, 'bold');
  doc.text(`N'Djaména, le ${new Date().toLocaleDateString('fr-FR')}`, 130, 140);
  doc.text('Le Directeur des Ressources Humaines', 130, 150, { align: 'center' });
  
  doc.save(`Decision_Conge_${conge.numero}.pdf`);
  showToast('Décision de congé générée', 'success');
}

async function genererDecisionRappel(id) {
  const result = await api(`/rappels?per_page=100`);
  const rappel = result.data?.data?.find(r => r.id === id);
  if (!rappel) { showToast('Rappel non trouvé', 'error'); return; }
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFillColor(26, 68, 128);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.text("MINISTÈRE DES AFFAIRES ÉTRANGÈRES", 105, 22, { align: 'center' });
  doc.setFontSize(9);
  doc.text("DÉCISION DE RAPPEL EN MISSION", 105, 32, { align: 'center' });
  doc.setTextColor(0);
  doc.setFontSize(11);
  doc.text(`DÉCISION N° ${rappel.numero}`, 105, 55, { align: 'center' });
  doc.setFontSize(10);
  doc.text(`Agent : ${rappel.agent_nom} ${rappel.agent_prenom}`, 20, 75);
  doc.text(`Poste : ${rappel.poste_nom} — ${rappel.pays}`, 20, 83);
  doc.text(`Date de rappel : ${rappel.date_rappel_prevu}`, 20, 91);
  doc.text(`Motif : ${rappel.motif_rappel || 'Fin de mission'}`, 20, 99);
  doc.save(`Decision_Rappel_${rappel.numero}.pdf`);
  showToast('Décision de rappel générée', 'success');
}

async function generateRapportRH() {
  const [agentsRes, affsRes] = await Promise.all([
    api('/agents?per_page=200'),
    api('/affectations?per_page=200')
  ]);
  
  const agents = agentsRes.data?.data || [];
  const affs = affsRes.data?.data || [];
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape' });
  
  doc.setFillColor(26, 68, 128);
  doc.rect(0, 0, 297, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont(undefined, 'bold');
  doc.setFontSize(12);
  doc.text("RAPPORT DES RESSOURCES HUMAINES DIPLOMATIQUES — MAE TCHAD", 148, 15, { align: 'center' });
  
  doc.setTextColor(0);
  doc.setFontSize(9);
  doc.text(`Généré le: ${new Date().toLocaleString('fr-FR')} | Total agents: ${agents.length} | Total affectations: ${affs.length}`, 15, 33);
  
  if (doc.autoTable) {
    doc.autoTable({
      startY: 38,
      head: [['Matricule', 'Nom & Prénom', 'Grade', 'Direction', 'Statut']],
      body: agents.slice(0, 50).map(a => [a.matricule, `${a.nom} ${a.prenom}`, a.grade_nom || '—', a.direction_nom || '—', a.statut]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [26, 68, 128] }
    });
  }
  
  doc.save('Rapport_RH_SIGAD.pdf');
  showToast('Rapport RH généré', 'success');
}

function generateDecisionAffectationWizard() {
  openModal('Générer une décision d\'affectation', `
    <div class="space-y-4">
      <div class="p-4 bg-blue-50 rounded-xl text-sm text-blue-700">
        Sélectionnez une affectation pour générer la décision officielle en PDF.
      </div>
      <div>
        <label class="form-label">Numéro d'affectation</label>
        <input class="form-input" id="pdf-aff-id" placeholder="Entrez l'ID de l'affectation (ex: 1, 2, 3...)">
      </div>
    </div>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="genererDecisionAffectation(document.getElementById('pdf-aff-id').value)" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Générer PDF</button>`
  );
}

function generateDecisionRappelWizard() {
  openModal('Générer une décision de rappel', `
    <div><label class="form-label">ID du rappel</label><input class="form-input" id="pdf-rappel-id" placeholder="ID du rappel"></div>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="genererDecisionRappel(parseInt(document.getElementById('pdf-rappel-id').value)); closeModal();" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Générer</button>`
  );
}

function generateDecisionCongeWizard() {
  openModal('Générer une décision de congé', `
    <div><label class="form-label">ID du congé</label><input class="form-input" id="pdf-conge-id" placeholder="ID du congé"></div>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">Annuler</button>
     <button onclick="genererDecisionConge(parseInt(document.getElementById('pdf-conge-id').value)); closeModal();" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">Générer</button>`
  );
}

function generateOrdreMission() {
  showToast('Génération de l\'ordre de mission en cours...', 'info');
  setTimeout(() => showToast('Ordre de mission généré (mode démo)', 'success'), 1000);
}

// Export Excel
function exportAgentsExcel() {
  api('/agents?per_page=1000').then(result => {
    const agents = result.data?.data || [];
    let csv = 'Matricule,Nom,Prénom,Sexe,Grade,Direction,Téléphone,Email,Statut\n';
    agents.forEach(a => {
      csv += `${a.matricule},"${a.nom}","${a.prenom}",${a.sexe},"${a.grade_nom||''}","${a.direction_nom||''}","${a.telephone||''}","${a.email||''}",${a.statut}\n`;
    });
    downloadCSV(csv, 'Agents_SIGAD.csv');
    showToast('Export Excel généré', 'success');
  });
}

function exportAgentsPDF() {
  api('/agents?per_page=100').then(result => {
    const agents = result.data?.data || [];
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFillColor(26, 68, 128);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, 'bold');
    doc.setFontSize(11);
    doc.text("LISTE DES AGENTS DIPLOMATIQUES — MAE TCHAD", 148, 13, { align: 'center' });
    doc.setTextColor(0);
    if (doc.autoTable) {
      doc.autoTable({
        startY: 25,
        head: [['Matricule', 'Nom', 'Prénom', 'Grade', 'Fonction', 'Direction', 'Statut']],
        body: agents.map(a => [a.matricule, a.nom, a.prenom, a.grade_nom||'—', a.fonction||'—', a.direction_nom||'—', a.statut]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [26, 68, 128] }
      });
    }
    doc.save('Agents_SIGAD.pdf');
    showToast('PDF généré', 'success');
  });
}

function exportAffectationsPDF() {
  api('/affectations?per_page=100').then(result => {
    const affs = result.data?.data || [];
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFillColor(26, 68, 128);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont(undefined, 'bold');
    doc.setFontSize(11);
    doc.text("LISTE DES AFFECTATIONS DIPLOMATIQUES — MAE TCHAD", 148, 13, { align: 'center' });
    doc.setTextColor(0);
    if (doc.autoTable) {
      doc.autoTable({
        startY: 25,
        head: [['N° Aff.', 'Agent', 'Poste', 'Pays', 'Début', 'Fin', 'Statut']],
        body: affs.map(a => [a.numero, `${a.agent_nom} ${a.agent_prenom}`, a.poste_nom, a.pays, a.date_debut, a.date_fin, a.statut]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [26, 68, 128] }
      });
    }
    doc.save('Affectations_SIGAD.pdf');
    showToast('PDF généré', 'success');
  });
}

function exportToExcel() {
  Promise.all([
    api('/agents?per_page=1000'),
    api('/affectations?per_page=1000')
  ]).then(([agentsRes, affsRes]) => {
    const agents = agentsRes.data?.data || [];
    let csv = 'AGENTS DIPLOMATIQUES - SIGAD MAE TCHAD\n\n';
    csv += 'Matricule,Nom,Prénom,Sexe,Grade,Direction,Téléphone,Email,Statut\n';
    agents.forEach(a => {
      csv += `${a.matricule},"${a.nom}","${a.prenom}",${a.sexe},"${a.grade_nom||''}","${a.direction_nom||''}","${a.telephone||''}","${a.email||''}",${a.statut}\n`;
    });
    downloadCSV(csv, 'SIGAD_Export.csv');
    showToast('Export Excel (.csv) généré', 'success');
  });
}

function downloadCSV(content, filename) {
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

