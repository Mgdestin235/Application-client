// ============================================
// SIGAD - Modules Frontend
// Partie 2: Agents, Postes, Affectations
// ============================================

// ===== MODULE AGENTS =====
let agentsCurrentPage = 1;
let agentsSearch = '';
let agentsStatut = '';

async function renderAgentsPage(page = 1) {
  agentsCurrentPage = page;
  const content = document.getElementById('page-content');
  
  const params = new URLSearchParams({ page, per_page: 15, search: agentsSearch, statut: agentsStatut });
  const result = await api(`/agents?${params}`);
  
  if (!result.ok) {
    content.innerHTML = `<div class="text-center py-20 text-red-500">Erreur de chargement</div>`;
    return;
  }
  
  const { data: agents, meta } = result.data;
  const canCreate = hasPermission('agents.creer');
  
  content.innerHTML = `
    <div class="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-users text-blue-700"></i> ${t('agents')}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Gestion du personnel diplomatique</p>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="exportAgentsPDF()" class="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <i class="fas fa-file-pdf text-red-500"></i> PDF
        </button>
        <button onclick="exportAgentsExcel()" class="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <i class="fas fa-file-excel text-green-600"></i> Excel
        </button>
        ${canCreate ? `<button onclick="openAgentModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900 transition-colors">
          <i class="fas fa-plus"></i> Nouvel agent
        </button>` : ''}
      </div>
    </div>
    
    <!-- Filters -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 p-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex-1 min-w-52 relative">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input type="text" id="agents-search" value="${agentsSearch}" placeholder="${t('search')}" 
            class="form-input pl-9 text-sm" oninput="debounce(() => { agentsSearch = this.value; renderAgentsPage(1); }, 400)()">
        </div>
        <select id="agents-statut" class="form-input w-40 text-sm" onchange="agentsStatut = this.value; renderAgentsPage(1)">
          <option value="">Tous les statuts</option>
          <option value="Actif" ${agentsStatut==='Actif'?'selected':''}>Actif</option>
          <option value="Inactif" ${agentsStatut==='Inactif'?'selected':''}>Inactif</option>
          <option value="Retraité" ${agentsStatut==='Retraité'?'selected':''}>Retraité</option>
        </select>
        <button onclick="agentsSearch=''; agentsStatut=''; renderAgentsPage(1)" class="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50">
          <i class="fas fa-times mr-1"></i> Réinitialiser
        </button>
      </div>
    </div>
    
    <!-- Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full data-table">
          <thead>
            <tr>
              <th>Matricule</th>
              <th>Nom & Prénom</th>
              <th>Grade</th>
              <th>Direction</th>
              <th>Téléphone</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${agents.length === 0 
              ? `<tr><td colspan="7" class="text-center py-10 text-gray-400">${t('noData')}</td></tr>`
              : agents.map(agent => `
                <tr>
                  <td>
                    <span class="font-mono text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-lg">${agent.matricule}</span>
                  </td>
                  <td>
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style="background:${agent.sexe==='M'?'#1d4ed8':'#7c3aed'}">
                        ${agent.nom[0]}${agent.prenom[0]}
                      </div>
                      <div>
                        <p class="text-sm font-semibold text-gray-800">${agent.nom} ${agent.prenom}</p>
                        <p class="text-xs text-gray-500">${agent.fonction || '—'} • ${agent.sexe === 'M' ? 'M.' : 'Mme'}</p>
                      </div>
                    </div>
                  </td>
                  <td><span class="text-sm text-gray-600">${agent.grade_nom || '—'}</span></td>
                  <td><span class="text-xs text-gray-500">${agent.direction_nom || '—'}</span></td>
                  <td><span class="text-sm text-gray-600">${agent.telephone || '—'}</span></td>
                  <td><span class="badge ${getStatutBadge(agent.statut)}">${agent.statut}</span></td>
                  <td>
                    <div class="flex items-center gap-1">
                      <button onclick="viewAgent(${agent.id})" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors" title="Voir">
                        <i class="fas fa-eye text-xs"></i>
                      </button>
                      ${hasPermission('agents.modifier') ? `<button onclick="openAgentModal(${agent.id})" class="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 flex items-center justify-center transition-colors" title="Modifier">
                        <i class="fas fa-pencil text-xs"></i>
                      </button>` : ''}
                      ${hasPermission('agents.supprimer') ? `<button onclick="deleteAgent(${agent.id}, '${agent.nom} ${agent.prenom}')" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors" title="Archiver">
                        <i class="fas fa-archive text-xs"></i>
                      </button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
      ${renderPagination(meta, 'renderAgentsPage')}
    </div>
  `;
}

async function viewAgent(id) {
  const result = await api(`/agents/${id}`);
  if (!result.ok) return showToast('Erreur lors du chargement', 'error');
  
  const agent = result.data.data;
  const aff = agent.affectations || [];
  
  openModal(`Dossier Agent — ${agent.prenom} ${agent.nom}`, `
    <div class="grid grid-cols-2 gap-6">
      <div class="col-span-2 flex items-center gap-4 p-4 bg-blue-50 rounded-xl">
        <div class="w-16 h-16 rounded-xl flex items-center justify-center text-white text-xl font-bold" style="background:${agent.sexe==='M'?'#1d4ed8':'#7c3aed'}">
          ${agent.nom[0]}${agent.prenom[0]}
        </div>
        <div>
          <h3 class="text-lg font-bold text-gray-800">${agent.nom} ${agent.prenom}</h3>
          <p class="text-sm text-blue-700">${agent.grade_nom || '—'} • ${agent.fonction || '—'}</p>
          <span class="badge ${getStatutBadge(agent.statut)} mt-1">${agent.statut}</span>
        </div>
      </div>
      
      <div>
        <p class="form-label">Matricule</p><p class="text-sm font-mono bg-gray-50 px-3 py-2 rounded-lg">${agent.matricule}</p>
      </div>
      <div>
        <p class="form-label">Nationalité</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${agent.nationalite || '—'}</p>
      </div>
      <div>
        <p class="form-label">Date de naissance</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${formatDateDisplay(agent.date_naissance)}</p>
      </div>
      <div>
        <p class="form-label">Situation familiale</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${agent.situation_familiale || '—'} ${agent.nombre_enfants ? `• ${agent.nombre_enfants} enfant(s)` : ''}</p>
      </div>
      <div>
        <p class="form-label">Téléphone</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${agent.telephone || '—'}</p>
      </div>
      <div>
        <p class="form-label">Email</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${agent.email || '—'}</p>
      </div>
      <div>
        <p class="form-label">Direction</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${agent.direction_nom || '—'}</p>
      </div>
      <div>
        <p class="form-label">Date d'intégration</p><p class="text-sm px-3 py-2 rounded-lg bg-gray-50">${formatDateDisplay(agent.date_integration)}</p>
      </div>
    </div>
    
    <div class="mt-6">
      <h4 class="font-semibold text-gray-700 mb-3 flex items-center gap-2">
        <i class="fas fa-history text-blue-600"></i> Historique des affectations (${aff.length})
      </h4>
      ${aff.length === 0 ? '<p class="text-gray-400 text-sm text-center py-4">Aucune affectation</p>' 
        : `<div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="bg-gray-50"><th class="px-3 py-2 text-left text-xs font-medium text-gray-500">Poste</th><th class="px-3 py-2 text-left text-xs font-medium text-gray-500">Période</th><th class="px-3 py-2 text-left text-xs font-medium text-gray-500">Statut</th></tr></thead><tbody>
          ${aff.map(a => `<tr class="border-t border-gray-100"><td class="px-3 py-2">${a.poste_nom}, ${a.pays}</td><td class="px-3 py-2">${formatDateDisplay(a.date_debut)} → ${formatDateDisplay(a.date_fin)}</td><td class="px-3 py-2"><span class="badge ${getStatutBadge(a.statut)}">${a.statut}</span></td></tr>`).join('')}
        </tbody></table></div>`}
    </div>
  `);
}

async function openAgentModal(id = null) {
  // Load references
  const [gradesRes, dirsRes] = await Promise.all([
    api('/agents/ref/grades'),
    api('/agents/ref/directions')
  ]);
  
  const grades = gradesRes.data?.data || [];
  const directions = dirsRes.data?.data || [];
  
  let agent = {};
  if (id) {
    const res = await api(`/agents/${id}`);
    if (res.ok) agent = res.data.data;
  }
  
  const formId = 'agent-form';
  openModal(
    id ? `Modifier l'agent ${agent.nom || ''}` : 'Nouvel agent diplomatique',
    `<form id="${formId}" class="grid grid-cols-2 gap-4">
      <div>
        <label class="form-label">Matricule *</label>
        <input class="form-input" name="matricule" value="${agent.matricule || ''}" required ${id ? 'readonly' : ''}>
      </div>
      <div>
        <label class="form-label">Nom *</label>
        <input class="form-input" name="nom" value="${agent.nom || ''}" required>
      </div>
      <div>
        <label class="form-label">Prénom *</label>
        <input class="form-input" name="prenom" value="${agent.prenom || ''}" required>
      </div>
      <div>
        <label class="form-label">Sexe *</label>
        <select class="form-input" name="sexe" required>
          <option value="">-- Sélectionner --</option>
          <option value="M" ${agent.sexe==='M'?'selected':''}>Masculin</option>
          <option value="F" ${agent.sexe==='F'?'selected':''}>Féminin</option>
        </select>
      </div>
      <div>
        <label class="form-label">Date de naissance *</label>
        <input type="date" class="form-input" name="date_naissance" value="${agent.date_naissance || ''}" required>
      </div>
      <div>
        <label class="form-label">Nationalité</label>
        <input class="form-input" name="nationalite" value="${agent.nationalite || 'Tchadienne'}">
      </div>
      <div>
        <label class="form-label">Grade</label>
        <select class="form-input" name="grade_id">
          <option value="">-- Sélectionner --</option>
          ${grades.map(g => `<option value="${g.id}" ${agent.grade_id==g.id?'selected':''}>${g.nom}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Fonction</label>
        <input class="form-input" name="fonction" value="${agent.fonction || ''}">
      </div>
      <div>
        <label class="form-label">Direction</label>
        <select class="form-input" name="direction_id">
          <option value="">-- Sélectionner --</option>
          ${directions.map(d => `<option value="${d.id}" ${agent.direction_id==d.id?'selected':''}>${d.nom}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Date d'intégration</label>
        <input type="date" class="form-input" name="date_integration" value="${agent.date_integration || ''}">
      </div>
      <div>
        <label class="form-label">Situation familiale</label>
        <select class="form-input" name="situation_familiale">
          <option value="">-- Sélectionner --</option>
          ${['Célibataire','Marié','Divorcé','Veuf'].map(s => `<option ${agent.situation_familiale===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Nombre d'enfants</label>
        <input type="number" class="form-input" name="nombre_enfants" value="${agent.nombre_enfants || 0}" min="0">
      </div>
      <div>
        <label class="form-label">Téléphone</label>
        <input class="form-input" name="telephone" value="${agent.telephone || ''}">
      </div>
      <div>
        <label class="form-label">Email</label>
        <input type="email" class="form-input" name="email" value="${agent.email || ''}">
      </div>
      <div class="col-span-2">
        <label class="form-label">Adresse</label>
        <input class="form-input" name="adresse" value="${agent.adresse || ''}">
      </div>
      ${id ? `<div>
        <label class="form-label">Statut</label>
        <select class="form-input" name="statut">
          ${['Actif','Inactif','Retraité','Décédé'].map(s => `<option ${agent.statut===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>` : ''}
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50">${t('cancel')}</button>
     <button onclick="saveAgent(${id || 'null'})" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900">${t('save')}</button>`
  );
}

async function saveAgent(id) {
  const form = document.getElementById('agent-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  
  const data = Object.fromEntries(new FormData(form));
  // Convert empty strings to null
  Object.keys(data).forEach(k => { if (data[k] === '') data[k] = null; });
  
  const method = id ? 'PUT' : 'POST';
  const endpoint = id ? `/agents/${id}` : '/agents';
  const result = await api(endpoint, { method, body: JSON.stringify(data) });
  
  if (result.ok && result.data.success) {
    showToast(result.data.message || 'Agent enregistré', 'success');
    closeModal();
    renderAgentsPage(agentsCurrentPage);
  } else {
    showToast(result.data.message || 'Erreur lors de l\'enregistrement', 'error');
  }
}

async function deleteAgent(id, nom) {
  if (!confirm(`Archiver l'agent ${nom} ?`)) return;
  const result = await api(`/agents/${id}`, { method: 'DELETE' });
  if (result.ok) { showToast('Agent archivé', 'success'); renderAgentsPage(agentsCurrentPage); }
  else showToast('Erreur', 'error');
}

// ===== MODULE POSTES =====
let postesCurrentPage = 1;
let postesSearch = '';

async function renderPostesPage(page = 1) {
  postesCurrentPage = page;
  const content = document.getElementById('page-content');
  
  const params = new URLSearchParams({ page, per_page: 12, search: postesSearch });
  const result = await api(`/postes?${params}`);
  
  if (!result.ok) {
    content.innerHTML = `<div class="text-center py-20 text-red-500">Erreur de chargement</div>`;
    return;
  }
  
  const { data: postes, meta } = result.data;
  
  content.innerHTML = `
    <div class="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-globe text-blue-700"></i> ${t('postes')}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Référentiel des postes diplomatiques</p>
      </div>
      ${hasPermission('postes.creer') ? `<button onclick="openPosteModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900 transition-colors">
        <i class="fas fa-plus"></i> Nouveau poste
      </button>` : ''}
    </div>
    
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 p-4">
      <div class="relative max-w-md">
        <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
        <input type="text" id="postes-search" value="${postesSearch}" placeholder="Rechercher un poste..." 
          class="form-input pl-9 text-sm" oninput="debounce(() => { postesSearch = this.value; renderPostesPage(1); }, 400)()">
      </div>
    </div>
    
    <!-- Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${postes.length === 0 
        ? `<div class="col-span-3 text-center py-16 text-gray-400 bg-white rounded-2xl">${t('noData')}</div>`
        : postes.map(poste => `
          <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
            <div class="h-2 ${getNiveauRisqueColor(poste.niveau_risque)}"></div>
            <div class="p-5">
              <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0 mr-3">
                  <h3 class="font-semibold text-gray-800 text-sm leading-snug">${poste.nom}</h3>
                  <p class="text-xs text-gray-500 mt-1">
                    <i class="fas fa-map-marker-alt text-blue-400 mr-1"></i>${poste.ville}, ${poste.pays}
                  </p>
                </div>
                <span class="badge ${getTypeBadge(poste.type)} flex-shrink-0 text-xs">${poste.type}</span>
              </div>
              
              <div class="flex items-center gap-3 mb-3 text-xs text-gray-600">
                <span class="flex items-center gap-1">
                  <i class="fas fa-globe text-gray-400"></i>${poste.continent}
                </span>
                <span class="flex items-center gap-1">
                  <i class="fas fa-users text-gray-400"></i>${poste.agents_actifs || 0}/${poste.nombre_postes} agents
                </span>
              </div>
              
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1">
                  <i class="fas fa-shield-alt text-xs ${getNiveauRisqueIcon(poste.niveau_risque)}"></i>
                  <span class="text-xs text-gray-500">Risque: ${poste.niveau_risque}</span>
                </div>
                <div class="flex items-center gap-1">
                  <button onclick="viewPoste(${poste.id})" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center">
                    <i class="fas fa-eye text-xs"></i>
                  </button>
                  ${hasPermission('postes.modifier') ? `<button onclick="openPosteModal(${poste.id})" class="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 flex items-center justify-center">
                    <i class="fas fa-pencil text-xs"></i>
                  </button>` : ''}
                </div>
              </div>
            </div>
          </div>
        `).join('')}
    </div>
    ${renderPagination(meta, 'renderPostesPage')}
  `;
}

function getNiveauRisqueColor(niveau) {
  const map = { 'Faible': 'bg-green-500', 'Moyen': 'bg-yellow-500', 'Élevé': 'bg-orange-500', 'Critique': 'bg-red-600' };
  return map[niveau] || 'bg-gray-400';
}

function getNiveauRisqueIcon(niveau) {
  const map = { 'Faible': 'text-green-500', 'Moyen': 'text-yellow-500', 'Élevé': 'text-orange-500', 'Critique': 'text-red-500' };
  return map[niveau] || 'text-gray-400';
}

function getTypeBadge(type) {
  const map = { 'Ambassade': 'badge-info', 'Consulat': 'badge-success', 'Mission permanente': 'badge-purple', 'Organisation internationale': 'badge-warning' };
  return map[type] || 'badge-gray';
}

async function viewPoste(id) {
  const result = await api(`/postes/${id}`);
  if (!result.ok) return;
  const poste = result.data.data;
  const agents = poste.agents_actuels || [];
  
  openModal(`${poste.nom}`, `
    <div class="grid grid-cols-2 gap-4">
      <div class="col-span-2 p-4 bg-blue-50 rounded-xl flex items-center gap-4">
        <div class="w-14 h-14 rounded-xl bg-blue-800 flex items-center justify-center text-white text-2xl">
          <i class="fas fa-${poste.type === 'Ambassade' ? 'flag' : 'building'}"></i>
        </div>
        <div>
          <h3 class="text-lg font-bold text-gray-800">${poste.nom}</h3>
          <p class="text-sm text-gray-600">${poste.ville}, ${poste.pays} — ${poste.continent}</p>
          <span class="badge ${getTypeBadge(poste.type)} mt-1">${poste.type}</span>
        </div>
      </div>
      <div><p class="form-label">Niveau de risque</p><p class="text-sm px-3 py-2 bg-gray-50 rounded-lg">${poste.niveau_risque}</p></div>
      <div><p class="form-label">Postes disponibles</p><p class="text-sm px-3 py-2 bg-gray-50 rounded-lg">${poste.nombre_postes}</p></div>
      <div><p class="form-label">Email</p><p class="text-sm px-3 py-2 bg-gray-50 rounded-lg">${poste.email || '—'}</p></div>
      <div><p class="form-label">Téléphone</p><p class="text-sm px-3 py-2 bg-gray-50 rounded-lg">${poste.telephone || '—'}</p></div>
    </div>
    <div class="mt-4">
      <h4 class="font-semibold text-gray-700 mb-2 flex items-center gap-2">
        <i class="fas fa-users text-blue-600"></i> Agents actuels (${agents.length})
      </h4>
      ${agents.length === 0 ? '<p class="text-gray-400 text-sm text-center py-3">Aucun agent actuellement</p>' 
        : `<div class="space-y-2">${agents.map(a => `<div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"><div class="w-7 h-7 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center font-bold">${a.nom[0]}</div><div><p class="text-sm font-medium">${a.nom} ${a.prenom}</p><p class="text-xs text-gray-500">${a.grade_nom || '—'}</p></div></div>`).join('')}</div>`}
    </div>
  `);
}

async function openPosteModal(id = null) {
  let poste = {};
  if (id) {
    const res = await api(`/postes/${id}`);
    if (res.ok) poste = res.data.data;
  }
  
  const continents = ['Afrique', 'Europe', 'Amérique', 'Asie', 'Océanie', 'Moyen-Orient'];
  const types = ['Ambassade', 'Consulat', 'Mission permanente', 'Organisation internationale'];
  const risques = ['Faible', 'Moyen', 'Élevé', 'Critique'];
  
  openModal(
    id ? 'Modifier le poste' : 'Nouveau poste diplomatique',
    `<form id="poste-form" class="grid grid-cols-2 gap-4">
      <div class="col-span-2">
        <label class="form-label">Nom du poste *</label>
        <input class="form-input" name="nom" value="${poste.nom || ''}" required placeholder="Ambassade du Tchad en...">
      </div>
      <div>
        <label class="form-label">Pays *</label>
        <input class="form-input" name="pays" value="${poste.pays || ''}" required>
      </div>
      <div>
        <label class="form-label">Ville *</label>
        <input class="form-input" name="ville" value="${poste.ville || ''}" required>
      </div>
      <div>
        <label class="form-label">Continent *</label>
        <select class="form-input" name="continent" required>
          <option value="">-- Sélectionner --</option>
          ${continents.map(c => `<option ${poste.continent===c?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Type *</label>
        <select class="form-input" name="type" required>
          <option value="">-- Sélectionner --</option>
          ${types.map(t => `<option ${poste.type===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Niveau de risque</label>
        <select class="form-input" name="niveau_risque">
          ${risques.map(r => `<option ${(poste.niveau_risque||'Faible')===r?'selected':''}>${r}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="form-label">Nombre de postes</label>
        <input type="number" class="form-input" name="nombre_postes" value="${poste.nombre_postes || 1}" min="1">
      </div>
      <div>
        <label class="form-label">Téléphone</label>
        <input class="form-input" name="telephone" value="${poste.telephone || ''}">
      </div>
      <div>
        <label class="form-label">Email</label>
        <input type="email" class="form-input" name="email" value="${poste.email || ''}">
      </div>
      <div class="col-span-2">
        <label class="form-label">Adresse</label>
        <input class="form-input" name="adresse" value="${poste.adresse || ''}">
      </div>
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">${t('cancel')}</button>
     <button onclick="savePoste(${id || 'null'})" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">${t('save')}</button>`
  );
}

async function savePoste(id) {
  const form = document.getElementById('poste-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  
  const data = Object.fromEntries(new FormData(form));
  Object.keys(data).forEach(k => { if (data[k] === '') data[k] = null; });
  
  const method = id ? 'PUT' : 'POST';
  const result = await api(id ? `/postes/${id}` : '/postes', { method, body: JSON.stringify(data) });
  
  if (result.ok && result.data.success) {
    showToast(result.data.message || 'Poste enregistré', 'success');
    closeModal();
    renderPostesPage(postesCurrentPage);
  } else {
    showToast(result.data.message || 'Erreur', 'error');
  }
}

// ===== MODULE AFFECTATIONS =====
let affCurrentPage = 1;
let affSearch = '';
let affStatut = '';

async function renderAffectationsPage(page = 1) {
  affCurrentPage = page;
  const content = document.getElementById('page-content');
  
  const params = new URLSearchParams({ page, per_page: 15, search: affSearch, statut: affStatut });
  const result = await api(`/affectations?${params}`);
  
  if (!result.ok) {
    content.innerHTML = `<div class="text-center py-20 text-red-500">Erreur de chargement</div>`;
    return;
  }
  
  const { data: affs, meta } = result.data;
  
  content.innerHTML = `
    <div class="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-briefcase text-blue-700"></i> ${t('affectations')}
        </h2>
        <p class="text-sm text-gray-500 mt-1">Gestion des affectations diplomatiques (durée standard: 36 mois)</p>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="exportAffectationsPDF()" class="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50">
          <i class="fas fa-file-pdf text-red-500"></i> PDF
        </button>
        ${hasPermission('affectations.creer') ? `<button onclick="openAffectationModal()" class="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium hover:bg-blue-900">
          <i class="fas fa-plus"></i> Nouvelle affectation
        </button>` : ''}
      </div>
    </div>
    
    <!-- Filters -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 p-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex-1 min-w-52 relative">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
          <input type="text" value="${affSearch}" placeholder="Agent, matricule, numéro..." 
            class="form-input pl-9 text-sm" oninput="debounce(() => { affSearch = this.value; renderAffectationsPage(1); }, 400)()">
        </div>
        <select class="form-input w-44 text-sm" onchange="affStatut = this.value; renderAffectationsPage(1)">
          <option value="">Tous les statuts</option>
          ${['Brouillon','En validation','Validée','Rejetée','Terminée'].map(s => 
            `<option ${affStatut===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
    </div>
    
    <!-- Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full data-table">
          <thead>
            <tr>
              <th>N° Affectation</th>
              <th>Agent</th>
              <th>Poste</th>
              <th>Période</th>
              <th>Durée</th>
              <th>Statut</th>
              <th>Étape</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${affs.length === 0 
              ? `<tr><td colspan="8" class="text-center py-10 text-gray-400">${t('noData')}</td></tr>`
              : affs.map(aff => `
                <tr>
                  <td><span class="font-mono text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">${aff.numero}</span></td>
                  <td>
                    <div>
                      <p class="text-sm font-medium text-gray-800">${aff.agent_nom} ${aff.agent_prenom}</p>
                      <p class="text-xs text-gray-400">${aff.agent_matricule}</p>
                    </div>
                  </td>
                  <td>
                    <div>
                      <p class="text-sm text-gray-700">${aff.poste_nom}</p>
                      <p class="text-xs text-gray-400">${aff.pays || ''}</p>
                    </div>
                  </td>
                  <td>
                    <p class="text-xs text-gray-600">${formatDateDisplay(aff.date_debut)}</p>
                    <p class="text-xs text-gray-400">→ ${formatDateDisplay(aff.date_fin)}</p>
                  </td>
                  <td><span class="text-sm text-gray-600">${aff.duree_mois} mois</span></td>
                  <td><span class="badge ${getStatutBadge(aff.statut)}">${aff.statut}</span></td>
                  <td><span class="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded-lg">${aff.etape_validation}</span></td>
                  <td>
                    <div class="flex items-center gap-1">
                      <button onclick="viewAffectation(${aff.id})" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center" title="Voir">
                        <i class="fas fa-eye text-xs"></i>
                      </button>
                      ${aff.statut === 'Brouillon' ? `
                        <button onclick="soumettreAffectation(${aff.id}, '${aff.numero}')" class="w-7 h-7 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center" title="Soumettre">
                          <i class="fas fa-paper-plane text-xs"></i>
                        </button>` : ''}
                      ${aff.statut === 'En validation' && hasPermission('affectations.valider') ? `
                        <button onclick="validerAffectation(${aff.id}, '${aff.numero}')" class="w-7 h-7 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center" title="Valider">
                          <i class="fas fa-check text-xs"></i>
                        </button>
                        <button onclick="rejeterAffectation(${aff.id})" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center" title="Rejeter">
                          <i class="fas fa-times text-xs"></i>
                        </button>` : ''}
                      <button onclick="genererDecisionAffectation(${aff.id})" class="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 flex items-center justify-center" title="PDF">
                        <i class="fas fa-file-pdf text-xs"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
      ${renderPagination(meta, 'renderAffectationsPage')}
    </div>
  `;
}

async function viewAffectation(id) {
  const result = await api(`/affectations/${id}`);
  if (!result.ok) return;
  const aff = result.data.data;
  const workflow = aff.workflow || [];
  
  openModal(`Affectation ${aff.numero}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-3">
        <div class="col-span-2 p-4 bg-blue-50 rounded-xl">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-xs text-blue-600 font-medium">AGENT</p>
              <p class="text-sm font-bold text-gray-800">${aff.agent_nom} ${aff.agent_prenom}</p>
              <p class="text-xs text-gray-500">${aff.agent_matricule} • ${aff.grade_nom || '—'}</p>
            </div>
            <div>
              <p class="text-xs text-blue-600 font-medium">POSTE</p>
              <p class="text-sm font-bold text-gray-800">${aff.poste_nom}</p>
              <p class="text-xs text-gray-500">${aff.pays}, ${aff.ville || ''}</p>
            </div>
          </div>
        </div>
        <div><p class="form-label">Date de début</p><p class="text-sm bg-gray-50 px-3 py-2 rounded-lg">${formatDateDisplay(aff.date_debut)}</p></div>
        <div><p class="form-label">Date de fin</p><p class="text-sm bg-gray-50 px-3 py-2 rounded-lg">${formatDateDisplay(aff.date_fin)}</p></div>
        <div><p class="form-label">Durée</p><p class="text-sm bg-gray-50 px-3 py-2 rounded-lg">${aff.duree_mois} mois</p></div>
        <div><p class="form-label">Statut</p><span class="badge ${getStatutBadge(aff.statut)}">${aff.statut}</span></div>
      </div>
      
      <!-- Workflow Timeline -->
      <div>
        <h4 class="font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <i class="fas fa-project-diagram text-blue-600"></i> Workflow de validation
        </h4>
        <div class="relative">
          <div class="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
          ${workflow.map(w => `
            <div class="relative flex items-start gap-4 mb-3 pl-10">
              <div class="absolute left-2 w-5 h-5 rounded-full flex items-center justify-center border-2 ${w.action === 'Approuvé' || w.action === 'Validé' ? 'bg-green-500 border-green-500' : w.action === 'Rejeté' ? 'bg-red-500 border-red-500' : 'bg-blue-500 border-blue-500'}">
                <i class="fas ${w.action === 'Approuvé' || w.action === 'Validé' ? 'fa-check' : w.action === 'Rejeté' ? 'fa-times' : 'fa-arrow-right'} text-white text-xs"></i>
              </div>
              <div class="flex-1 bg-gray-50 rounded-xl p-3">
                <div class="flex items-center justify-between mb-1">
                  <span class="text-sm font-medium text-gray-800">${w.etape}</span>
                  <span class="text-xs text-gray-400">${formatDateDisplay(w.date_action)}</span>
                </div>
                <p class="text-xs text-gray-600">${w.valideur_prenom} ${w.valideur_nom} • ${w.role_nom}</p>
                ${w.commentaire ? `<p class="text-xs text-gray-500 mt-1 italic">"${w.commentaire}"</p>` : ''}
                <span class="badge ${getStatutBadge(w.action)} mt-1">${w.action}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `);
}

async function openAffectationModal() {
  // Load agents and postes
  const [agentsRes, postesRes] = await Promise.all([
    api('/agents?per_page=100&statut=Actif'),
    api('/postes?per_page=100')
  ]);
  
  const agents = agentsRes.data?.data || [];
  const postes = postesRes.data?.data || [];
  
  // Calculate end date
  const today = new Date().toISOString().split('T')[0];
  
  openModal(
    'Nouvelle affectation diplomatique',
    `<form id="aff-form" class="space-y-4">
      <div class="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
        <i class="fas fa-info-circle mr-2"></i>
        <strong>Règle métier :</strong> La durée standard d'affectation est de <strong>36 mois</strong>. La date de fin est calculée automatiquement.
      </div>
      
      <div>
        <label class="form-label">Agent * </label>
        <select class="form-input" name="agent_id" required onchange="updateAgentInfo(this.value)">
          <option value="">-- Sélectionner un agent --</option>
          ${agents.map(a => `<option value="${a.id}">${a.nom} ${a.prenom} (${a.matricule})</option>`).join('')}
        </select>
      </div>
      
      <div>
        <label class="form-label">Poste diplomatique *</label>
        <select class="form-input" name="poste_id" required>
          <option value="">-- Sélectionner un poste --</option>
          ${postes.map(p => `<option value="${p.id}">${p.nom} — ${p.pays}</option>`).join('')}
        </select>
      </div>
      
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="form-label">Date de début *</label>
          <input type="date" class="form-input" name="date_debut" id="aff-date-debut" value="${today}" required 
            onchange="calculateEndDate()">
        </div>
        <div>
          <label class="form-label">Durée (mois)</label>
          <input type="number" class="form-input" name="duree_mois" id="aff-duree" value="36" min="1" max="72"
            onchange="calculateEndDate()">
        </div>
      </div>
      
      <div>
        <label class="form-label">Date de fin (calculée automatiquement)</label>
        <input type="text" class="form-input bg-gray-50 text-gray-600" id="aff-date-fin-display" readonly placeholder="Calculée automatiquement" value="${formatDateDisplay(new Date(new Date(today).setMonth(new Date(today).getMonth() + 36)).toISOString())}">
      </div>
      
      <div>
        <label class="form-label">Motif de l'affectation</label>
        <textarea class="form-input" name="motif" rows="2" placeholder="Motif de l'affectation..."></textarea>
      </div>
    </form>`,
    `<button onclick="closeModal()" class="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600">${t('cancel')}</button>
     <button onclick="saveAffectation()" class="px-4 py-2 bg-blue-800 text-white rounded-xl text-sm font-medium">${t('save')}</button>`
  );
}

function calculateEndDate() {
  const debut = document.getElementById('aff-date-debut')?.value;
  const duree = parseInt(document.getElementById('aff-duree')?.value || '36');
  if (debut && duree) {
    const end = new Date(debut);
    end.setMonth(end.getMonth() + duree);
    const display = document.getElementById('aff-date-fin-display');
    if (display) display.value = formatDateDisplay(end.toISOString());
  }
}

async function saveAffectation() {
  const form = document.getElementById('aff-form');
  if (!form.checkValidity()) { form.reportValidity(); return; }
  
  const data = Object.fromEntries(new FormData(form));
  data.duree_mois = parseInt(data.duree_mois) || 36;
  
  const result = await api('/affectations', { method: 'POST', body: JSON.stringify(data) });
  
  if (result.ok && result.data.success) {
    showToast('Affectation créée avec succès', 'success');
    closeModal();
    renderAffectationsPage(affCurrentPage);
  } else {
    showToast(result.data.message || 'Erreur', 'error');
  }
}

async function soumettreAffectation(id, numero) {
  if (!confirm(`Soumettre l'affectation ${numero} pour validation ?`)) return;
  const result = await api(`/affectations/${id}/soumettre`, { method: 'PUT', body: JSON.stringify({ commentaire: 'Soumission pour validation' }) });
  if (result.ok) { showToast('Affectation soumise', 'success'); renderAffectationsPage(affCurrentPage); }
  else showToast(result.data.message || 'Erreur', 'error');
}

async function validerAffectation(id, numero) {
  const commentaire = prompt(`Commentaire pour valider l'affectation ${numero} :`);
  if (commentaire === null) return;
  
  const result = await api(`/affectations/${id}/valider`, { method: 'PUT', body: JSON.stringify({ commentaire: commentaire || 'Validé' }) });
  if (result.ok) { showToast('Affectation validée', 'success'); renderAffectationsPage(affCurrentPage); }
  else showToast(result.data.message || 'Erreur', 'error');
}

async function rejeterAffectation(id) {
  const commentaire = prompt('Motif du rejet (obligatoire) :');
  if (!commentaire) { showToast('Motif requis', 'warning'); return; }
  
  const result = await api(`/affectations/${id}/rejeter`, { method: 'PUT', body: JSON.stringify({ commentaire }) });
  if (result.ok) { showToast('Affectation rejetée', 'info'); renderAffectationsPage(affCurrentPage); }
  else showToast(result.data.message || 'Erreur', 'error');
}

// Utility: debounce
let debounceTimers = {};
function debounce(fn, delay) {
  return function() {
    const id = fn.toString().slice(0, 20);
    clearTimeout(debounceTimers[id]);
    debounceTimers[id] = setTimeout(() => fn.apply(this, arguments), delay);
  };
}

function hasPermission(perm) {
  return STATE.user?.role_code === 'ADMIN' || (STATE.user?.permissions || []).includes(perm);
}

