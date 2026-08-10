import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS
app.use('/api/*', cors())

// Fichiers statiques
app.use('/static/*', serveStatic({ root: './' }))

// ===================== HELPERS =====================
function jsonOk(data: any, meta?: any) {
  return { success: true, data, ...(meta ? { meta } : {}) }
}
function jsonErr(message: string, status = 400) {
  return { success: false, message }
}

function paginate(total: number, page: number, perPage: number) {
  return {
    total,
    page,
    per_page: perPage,
    total_pages: Math.ceil(total / perPage)
  }
}

async function logAudit(db: D1Database, userId: number | null, userName: string, action: string, module: string, entiteType: string | null, entiteId: number | null, details: string, ip: string = '0.0.0.0') {
  try {
    await db.prepare(
      `INSERT INTO audit_logs (utilisateur_id, utilisateur_nom, action, module, entite_type, entite_id, details, adresse_ip, statut) VALUES (?,?,?,?,?,?,?,?,'Succès')`
    ).bind(userId, userName, action, module, entiteType, entiteId, details, ip).run()
  } catch (e) { /* ignore */ }
}

// ===================== AUTH =====================
app.post('/api/auth/login', async (c) => {
  const body = await c.req.json()
  const { email, mot_de_passe } = body

  if (!email || !mot_de_passe) {
    return c.json(jsonErr('Email et mot de passe requis'), 400)
  }

  const user = await c.env.DB.prepare(`
    SELECT u.*, r.code as role_code, r.nom as role_nom FROM utilisateurs u
    LEFT JOIN roles r ON u.role_id = r.id
    WHERE u.email = ? AND u.actif = 1
  `).bind(email).first() as any

  if (!user || user.mot_de_passe !== mot_de_passe) {
    await logAudit(c.env.DB, null, email, 'CONNEXION_ECHEC', 'AUTH', 'SESSION', null, `Tentative de connexion échouée: ${email}`, c.req.header('CF-Connecting-IP') || '0.0.0.0')
    return c.json(jsonErr('Email ou mot de passe incorrect'), 401)
  }

  // Update last connection
  await c.env.DB.prepare(`UPDATE utilisateurs SET derniere_connexion = CURRENT_TIMESTAMP WHERE id = ?`).bind(user.id).run()

  // Get permissions
  const permsResult = await c.env.DB.prepare(`SELECT permission FROM role_permissions WHERE role_code = ?`).bind(user.role_code).all()
  const permissions = permsResult.results.map((p: any) => p.permission)

  // Simple token (base64 of user id + timestamp)
  const token = btoa(`${user.id}:${user.email}:${Date.now()}`)

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CONNEXION', 'AUTH', 'SESSION', null, `Connexion réussie: ${email}`)

  return c.json({
    success: true,
    token,
    user: {
      id: user.id,
      matricule: user.matricule,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      role_code: user.role_code,
      role_nom: user.role_nom,
      permissions
    }
  })
})

// Middleware auth (vérification token simple)
async function authMiddleware(c: any, next: any) {
  const authHeader = c.req.header('Authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json(jsonErr('Non authentifié', 401), 401)
  }

  const token = authHeader.replace('Bearer ', '')
  try {
    const decoded = atob(token)
    const parts = decoded.split(':')
    const userId = parseInt(parts[0])
    if (!userId) throw new Error('Invalid token')

    const user = await c.env.DB.prepare(`
      SELECT u.*, r.code as role_code, r.nom as role_nom FROM utilisateurs u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND u.actif = 1
    `).bind(userId).first() as any

    if (!user) throw new Error('User not found')

    const permsResult = await c.env.DB.prepare(`SELECT permission FROM role_permissions WHERE role_code = ?`).bind(user.role_code).all()
    const permissions = permsResult.results.map((p: any) => p.permission)

    c.set('user', {
      id: user.id,
      matricule: user.matricule,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      role_code: user.role_code,
      role_nom: user.role_nom,
      permissions
    })
    await next()
  } catch (e) {
    return c.json(jsonErr('Token invalide', 401), 401)
  }
}

app.get('/api/auth/me', authMiddleware, async (c) => {
  return c.json(jsonOk(c.get('user')))
})

// ===================== DASHBOARD =====================
app.get('/api/dashboard/stats', authMiddleware, async (c) => {
  const db = c.env.DB

  const [totalAgents, affActives, affExpirees, congesAttente, rappelsEnCours, alertesNonLues] = await Promise.all([
    db.prepare(`SELECT COUNT(*) as cnt FROM agents WHERE statut='Actif'`).first() as any,
    db.prepare(`SELECT COUNT(*) as cnt FROM affectations WHERE statut='Validée' AND date_fin >= date('now')`).first() as any,
    db.prepare(`SELECT COUNT(*) as cnt FROM affectations WHERE statut='Validée' AND date_fin < date('now')`).first() as any,
    db.prepare(`SELECT COUNT(*) as cnt FROM conges WHERE statut='En attente'`).first() as any,
    db.prepare(`SELECT COUNT(*) as cnt FROM rappels WHERE statut='Prévu'`).first() as any,
    db.prepare(`SELECT COUNT(*) as cnt FROM alertes WHERE lue=0`).first() as any,
  ])

  // Graphiques
  const [parContinent, parType, parMois, topPays] = await Promise.all([
    db.prepare(`SELECT p.continent, COUNT(*) as total FROM affectations a JOIN postes p ON a.poste_id=p.id WHERE a.statut='Validée' GROUP BY p.continent ORDER BY total DESC`).all(),
    db.prepare(`SELECT p.type, COUNT(*) as total FROM affectations a JOIN postes p ON a.poste_id=p.id WHERE a.statut='Validée' GROUP BY p.type ORDER BY total DESC`).all(),
    db.prepare(`SELECT strftime('%Y-%m', date_debut) as mois, COUNT(*) as total FROM affectations WHERE date_debut >= date('now', '-12 months') GROUP BY mois ORDER BY mois`).all(),
    db.prepare(`SELECT p.pays, COUNT(*) as total FROM affectations a JOIN postes p ON a.poste_id=p.id WHERE a.statut='Validée' GROUP BY p.pays ORDER BY total DESC LIMIT 5`).all(),
  ])

  const alertesRecentes = await db.prepare(`
    SELECT al.*, ag.nom as agent_nom, ag.prenom as agent_prenom 
    FROM alertes al LEFT JOIN agents ag ON al.agent_id=ag.id 
    WHERE al.lue=0 ORDER BY al.created_at DESC LIMIT 5
  `).all()

  const congesRecents = await db.prepare(`
    SELECT c.*, ag.nom as agent_nom, ag.prenom as agent_prenom 
    FROM conges c LEFT JOIN agents ag ON c.agent_id=ag.id 
    WHERE c.statut='En attente' ORDER BY c.created_at DESC LIMIT 5
  `).all()

  return c.json(jsonOk({
    kpis: {
      total_agents: (totalAgents as any)?.cnt || 0,
      affectations_actives: (affActives as any)?.cnt || 0,
      affectations_expirees: (affExpirees as any)?.cnt || 0,
      conges_en_attente: (congesAttente as any)?.cnt || 0,
      rappels_en_cours: (rappelsEnCours as any)?.cnt || 0,
      alertes_non_lues: (alertesNonLues as any)?.cnt || 0,
    },
    graphiques: {
      par_continent: parContinent.results,
      par_type: parType.results,
      par_mois: parMois.results,
      top_pays: topPays.results,
    },
    alertes_recentes: alertesRecentes.results,
    conges_recents: congesRecents.results
  }))
})

// ===================== AGENTS =====================
app.get('/api/agents/ref/grades', authMiddleware, async (c) => {
  const result = await c.env.DB.prepare(`SELECT * FROM grades ORDER BY niveau DESC`).all()
  return c.json(jsonOk(result.results))
})

app.get('/api/agents/ref/directions', authMiddleware, async (c) => {
  const result = await c.env.DB.prepare(`SELECT * FROM directions ORDER BY nom`).all()
  return c.json(jsonOk(result.results))
})

app.get('/api/agents', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '15')
  const search = c.req.query('search') || ''
  const statut = c.req.query('statut') || ''
  const offset = (page - 1) * perPage

  let where = '1=1'
  const params: any[] = []

  if (search) {
    where += ` AND (a.nom LIKE ? OR a.prenom LIKE ? OR a.matricule LIKE ? OR a.fonction LIKE ?)`
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }
  if (statut) {
    where += ` AND a.statut = ?`
    params.push(statut)
  }

  const countResult = await c.env.DB.prepare(
    `SELECT COUNT(*) as cnt FROM agents a WHERE ${where}`
  ).bind(...params).first() as any

  const agents = await c.env.DB.prepare(`
    SELECT a.*, g.nom as grade_nom, d.nom as direction_nom 
    FROM agents a 
    LEFT JOIN grades g ON a.grade_id=g.id 
    LEFT JOIN directions d ON a.direction_id=d.id
    WHERE ${where}
    ORDER BY a.nom, a.prenom
    LIMIT ? OFFSET ?
  `).bind(...params, perPage, offset).all()

  return c.json({
    success: true,
    data: agents.results,
    meta: paginate(countResult?.cnt || 0, page, perPage)
  })
})

app.get('/api/agents/:id', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'))
  const agent = await c.env.DB.prepare(`
    SELECT a.*, g.nom as grade_nom, d.nom as direction_nom 
    FROM agents a 
    LEFT JOIN grades g ON a.grade_id=g.id 
    LEFT JOIN directions d ON a.direction_id=d.id
    WHERE a.id = ?
  `).bind(id).first()

  if (!agent) return c.json(jsonErr('Agent non trouvé', 404), 404)

  const affectations = await c.env.DB.prepare(`
    SELECT af.*, p.nom as poste_nom, p.pays FROM affectations af
    LEFT JOIN postes p ON af.poste_id=p.id
    WHERE af.agent_id = ? ORDER BY af.date_debut DESC
  `).bind(id).all()

  return c.json(jsonOk({ ...agent, affectations: affectations.results }))
})

app.post('/api/agents', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()
  const { matricule, nom, prenom, sexe, date_naissance, nationalite, grade_id, fonction, direction_id, date_integration, telephone, email, adresse, situation_familiale, nombre_enfants } = body

  if (!matricule || !nom || !prenom) return c.json(jsonErr('Matricule, nom et prénom requis'), 400)

  const existing = await c.env.DB.prepare(`SELECT id FROM agents WHERE matricule = ?`).bind(matricule).first()
  if (existing) return c.json(jsonErr('Ce matricule existe déjà'), 400)

  const result = await c.env.DB.prepare(`
    INSERT INTO agents (matricule, nom, prenom, sexe, date_naissance, nationalite, grade_id, fonction, direction_id, date_integration, telephone, email, adresse, situation_familiale, nombre_enfants)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).bind(matricule, nom, prenom, sexe || 'M', date_naissance, nationalite || 'Tchadienne', grade_id, fonction, direction_id, date_integration, telephone, email, adresse, situation_familiale, nombre_enfants || 0).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'AGENTS', 'Agent', result.meta.last_row_id as number, `Création agent ${matricule} - ${nom} ${prenom}`)

  return c.json({ success: true, message: 'Agent créé avec succès', data: { id: result.meta.last_row_id } })
})

app.put('/api/agents/:id', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()

  const agent = await c.env.DB.prepare(`SELECT * FROM agents WHERE id = ?`).bind(id).first() as any
  if (!agent) return c.json(jsonErr('Agent non trouvé', 404), 404)

  await c.env.DB.prepare(`
    UPDATE agents SET nom=?, prenom=?, sexe=?, date_naissance=?, nationalite=?, grade_id=?, fonction=?, direction_id=?, date_integration=?, telephone=?, email=?, adresse=?, situation_familiale=?, nombre_enfants=?, statut=?
    WHERE id=?
  `).bind(body.nom, body.prenom, body.sexe, body.date_naissance, body.nationalite, body.grade_id, body.fonction, body.direction_id, body.date_integration, body.telephone, body.email, body.adresse, body.situation_familiale, body.nombre_enfants || 0, body.statut || 'Actif', id).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'MODIFICATION', 'AGENTS', 'Agent', id, `Modification agent ${agent.matricule}`)

  return c.json({ success: true, message: 'Agent modifié avec succès' })
})

app.delete('/api/agents/:id', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE agents SET statut='Inactif' WHERE id=?`).bind(id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'ARCHIVAGE', 'AGENTS', 'Agent', id, `Archivage agent #${id}`)
  return c.json({ success: true, message: 'Agent archivé' })
})

// ===================== POSTES =====================
app.get('/api/postes', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '12')
  const search = c.req.query('search') || ''
  const offset = (page - 1) * perPage

  let where = '1=1'
  const params: any[] = []
  if (search) {
    where += ` AND (p.nom LIKE ? OR p.pays LIKE ? OR p.ville LIKE ?)`
    params.push(`%${search}%`, `%${search}%`, `%${search}%`)
  }

  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM postes p WHERE ${where}`).bind(...params).first() as any

  const postes = await c.env.DB.prepare(`
    SELECT p.*, 
      (SELECT COUNT(*) FROM affectations a WHERE a.poste_id=p.id AND a.statut='Validée' AND a.date_fin >= date('now')) as agents_actifs
    FROM postes p WHERE ${where}
    ORDER BY p.nom LIMIT ? OFFSET ?
  `).bind(...params, perPage, offset).all()

  return c.json({ success: true, data: postes.results, meta: paginate(countResult?.cnt || 0, page, perPage) })
})

app.get('/api/postes/:id', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'))
  const poste = await c.env.DB.prepare(`SELECT * FROM postes WHERE id = ?`).bind(id).first()
  if (!poste) return c.json(jsonErr('Poste non trouvé', 404), 404)

  const agents = await c.env.DB.prepare(`
    SELECT ag.nom, ag.prenom, g.nom as grade_nom FROM affectations a
    JOIN agents ag ON a.agent_id=ag.id
    LEFT JOIN grades g ON ag.grade_id=g.id
    WHERE a.poste_id=? AND a.statut='Validée' AND a.date_fin >= date('now')
  `).bind(id).all()

  return c.json(jsonOk({ ...poste, agents_actuels: agents.results }))
})

app.post('/api/postes', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()
  const result = await c.env.DB.prepare(`
    INSERT INTO postes (nom, pays, ville, continent, type, niveau_risque, nombre_postes, telephone, email, adresse)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `).bind(body.nom, body.pays, body.ville, body.continent, body.type, body.niveau_risque || 'Faible', body.nombre_postes || 1, body.telephone, body.email, body.adresse).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'POSTES', 'Poste', result.meta.last_row_id as number, `Création poste: ${body.nom}`)
  return c.json({ success: true, message: 'Poste créé', data: { id: result.meta.last_row_id } })
})

app.put('/api/postes/:id', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()
  await c.env.DB.prepare(`
    UPDATE postes SET nom=?, pays=?, ville=?, continent=?, type=?, niveau_risque=?, nombre_postes=?, telephone=?, email=?, adresse=? WHERE id=?
  `).bind(body.nom, body.pays, body.ville, body.continent, body.type, body.niveau_risque, body.nombre_postes || 1, body.telephone, body.email, body.adresse, id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'MODIFICATION', 'POSTES', 'Poste', id, `Modification poste #${id}`)
  return c.json({ success: true, message: 'Poste modifié' })
})

// ===================== AFFECTATIONS =====================
app.get('/api/affectations', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '15')
  const search = c.req.query('search') || ''
  const statut = c.req.query('statut') || ''
  const offset = (page - 1) * perPage

  let where = '1=1'
  const params: any[] = []
  if (search) {
    where += ` AND (ag.nom LIKE ? OR ag.prenom LIKE ? OR ag.matricule LIKE ? OR a.numero LIKE ?)`
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`)
  }
  if (statut) { where += ` AND a.statut = ?`; params.push(statut) }

  const countResult = await c.env.DB.prepare(`
    SELECT COUNT(*) as cnt FROM affectations a
    JOIN agents ag ON a.agent_id=ag.id
    WHERE ${where}
  `).bind(...params).first() as any

  const affs = await c.env.DB.prepare(`
    SELECT a.*, ag.nom as agent_nom, ag.prenom as agent_prenom, ag.matricule as agent_matricule,
      p.nom as poste_nom, p.pays, p.ville
    FROM affectations a
    JOIN agents ag ON a.agent_id=ag.id
    JOIN postes p ON a.poste_id=p.id
    WHERE ${where}
    ORDER BY a.created_at DESC LIMIT ? OFFSET ?
  `).bind(...params, perPage, offset).all()

  return c.json({ success: true, data: affs.results, meta: paginate(countResult?.cnt || 0, page, perPage) })
})

app.get('/api/affectations/:id', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'))
  const aff = await c.env.DB.prepare(`
    SELECT a.*, ag.nom as agent_nom, ag.prenom as agent_prenom, ag.matricule as agent_matricule,
      g.nom as grade_nom, p.nom as poste_nom, p.pays, p.ville
    FROM affectations a
    JOIN agents ag ON a.agent_id=ag.id
    LEFT JOIN grades g ON ag.grade_id=g.id
    JOIN postes p ON a.poste_id=p.id
    WHERE a.id = ?
  `).bind(id).first()
  if (!aff) return c.json(jsonErr('Affectation non trouvée', 404), 404)

  const workflow = await c.env.DB.prepare(`
    SELECT w.*, u.nom as valideur_nom, u.prenom as valideur_prenom, r.nom as role_nom
    FROM affectations_workflow w
    LEFT JOIN utilisateurs u ON w.valideur_id=u.id
    LEFT JOIN roles r ON u.role_id=r.id
    WHERE w.affectation_id = ? ORDER BY w.date_action ASC
  `).bind(id).all()

  return c.json(jsonOk({ ...aff, workflow: workflow.results }))
})

app.post('/api/affectations', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()
  
  const year = new Date().getFullYear()
  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM affectations WHERE numero LIKE ?`).bind(`AFF-${year}-%`).first() as any
  const numero = `AFF-${year}-${String((countResult?.cnt || 0) + 1).padStart(3, '0')}`

  // Calculate date_fin
  const debut = new Date(body.date_debut)
  debut.setMonth(debut.getMonth() + (body.duree_mois || 36))
  const dateFin = debut.toISOString().split('T')[0]

  const result = await c.env.DB.prepare(`
    INSERT INTO affectations (numero, agent_id, poste_id, date_debut, date_fin, duree_mois, statut, etape_validation, motif, created_by)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `).bind(numero, body.agent_id, body.poste_id, body.date_debut, dateFin, body.duree_mois || 36, 'Brouillon', 'DRH', body.motif, user.id).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'AFFECTATIONS', 'Affectation', result.meta.last_row_id as number, `Création affectation ${numero}`)

  return c.json({ success: true, message: 'Affectation créée', data: { id: result.meta.last_row_id, numero } })
})

app.put('/api/affectations/:id/soumettre', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()

  const aff = await c.env.DB.prepare(`SELECT * FROM affectations WHERE id=?`).bind(id).first() as any
  if (!aff) return c.json(jsonErr('Non trouvé', 404), 404)
  if (aff.statut !== 'Brouillon') return c.json(jsonErr('Seuls les brouillons peuvent être soumis'), 400)

  await c.env.DB.prepare(`UPDATE affectations SET statut='En validation', etape_validation='DRH', updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(id).run()
  await c.env.DB.prepare(`INSERT INTO affectations_workflow (affectation_id, etape, action, valideur_id, commentaire) VALUES (?,?,?,?,?)`).bind(id, 'DRH', 'Soumis', user.id, body.commentaire || 'Soumission pour validation').run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'SOUMISSION', 'AFFECTATIONS', 'Affectation', id, `Soumission affectation ${aff.numero}`)
  return c.json({ success: true, message: 'Affectation soumise pour validation' })
})

app.put('/api/affectations/:id/valider', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()

  const aff = await c.env.DB.prepare(`SELECT * FROM affectations WHERE id=?`).bind(id).first() as any
  if (!aff) return c.json(jsonErr('Non trouvé', 404), 404)

  // Workflow: DRH -> SG -> CABINET -> Validée
  const steps: Record<string, string> = { 'DRH': 'SG', 'SG': 'CABINET', 'CABINET': 'Terminé' }
  const nextStep = steps[aff.etape_validation]
  const newStatut = nextStep === 'Terminé' ? 'Validée' : 'En validation'
  const newEtape = nextStep === 'Terminé' ? 'Terminé' : nextStep

  await c.env.DB.prepare(`UPDATE affectations SET statut=?, etape_validation=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(newStatut, newEtape, id).run()
  await c.env.DB.prepare(`INSERT INTO affectations_workflow (affectation_id, etape, action, valideur_id, commentaire) VALUES (?,?,?,?,?)`).bind(id, aff.etape_validation, 'Approuvé', user.id, body.commentaire || 'Validé').run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'VALIDATION', 'AFFECTATIONS', 'Affectation', id, `Validation ${aff.numero} - Étape ${aff.etape_validation}`)
  return c.json({ success: true, message: `Affectation validée (étape ${aff.etape_validation})` })
})

app.put('/api/affectations/:id/rejeter', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()

  const aff = await c.env.DB.prepare(`SELECT * FROM affectations WHERE id=?`).bind(id).first() as any
  if (!aff) return c.json(jsonErr('Non trouvé', 404), 404)

  await c.env.DB.prepare(`UPDATE affectations SET statut='Rejetée', updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(id).run()
  await c.env.DB.prepare(`INSERT INTO affectations_workflow (affectation_id, etape, action, valideur_id, commentaire) VALUES (?,?,?,?,?)`).bind(id, aff.etape_validation, 'Rejeté', user.id, body.commentaire).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'REJET', 'AFFECTATIONS', 'Affectation', id, `Rejet ${aff.numero}: ${body.commentaire}`)
  return c.json({ success: true, message: 'Affectation rejetée' })
})

// ===================== CONGÉS =====================
app.get('/api/conges', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '15')
  const statut = c.req.query('statut') || ''
  const offset = (page - 1) * perPage
  const user = c.get('user')

  let where = '1=1'
  const params: any[] = []
  if (statut) { where += ` AND c.statut = ?`; params.push(statut) }
  // Les agents ne voient que leurs propres congés
  if (user.role_code === 'AGENT') {
    const agentResult = await c.env.DB.prepare(`SELECT id FROM agents WHERE email = ?`).bind(user.email).first() as any
    if (agentResult) { where += ` AND c.agent_id = ?`; params.push(agentResult.id) }
  }

  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM conges c WHERE ${where}`).bind(...params).first() as any
  const conges = await c.env.DB.prepare(`
    SELECT c.*, ag.nom as agent_nom, ag.prenom as agent_prenom, ag.matricule as agent_matricule
    FROM conges c LEFT JOIN agents ag ON c.agent_id=ag.id
    WHERE ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?
  `).bind(...params, perPage, offset).all()

  return c.json({ success: true, data: conges.results, meta: paginate(countResult?.cnt || 0, page, perPage) })
})

app.post('/api/conges', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()

  const year = new Date().getFullYear()
  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM conges WHERE numero LIKE ?`).bind(`CNG-${year}-%`).first() as any
  const numero = `CNG-${year}-${String((countResult?.cnt || 0) + 1).padStart(3, '0')}`

  const debut = new Date(body.date_debut)
  const fin = new Date(body.date_fin)
  const nombreJours = Math.ceil((fin.getTime() - debut.getTime()) / (1000 * 60 * 60 * 24)) + 1

  const result = await c.env.DB.prepare(`
    INSERT INTO conges (numero, agent_id, type_conge, date_debut, date_fin, nombre_jours, motif, statut)
    VALUES (?,?,?,?,?,?,?,'En attente')
  `).bind(numero, body.agent_id, body.type_conge, body.date_debut, body.date_fin, nombreJours, body.motif).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'CONGES', 'Congé', result.meta.last_row_id as number, `Création congé ${numero}`)
  return c.json({ success: true, message: 'Demande créée', data: { id: result.meta.last_row_id, numero } })
})

app.put('/api/conges/:id/valider', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE conges SET statut='Validé', valideur_id=?, date_validation=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'VALIDATION', 'CONGES', 'Congé', id, `Validation congé #${id}`)
  return c.json({ success: true, message: 'Congé validé' })
})

app.put('/api/conges/:id/rejeter', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()
  await c.env.DB.prepare(`UPDATE conges SET statut='Rejeté', motif_refus=?, valideur_id=?, date_validation=CURRENT_TIMESTAMP WHERE id=?`).bind(body.motif_refus, user.id, id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'REJET', 'CONGES', 'Congé', id, `Rejet congé #${id}: ${body.motif_refus}`)
  return c.json({ success: true, message: 'Congé rejeté' })
})

// ===================== RAPPELS =====================
app.get('/api/rappels', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '15')
  const offset = (page - 1) * perPage

  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM rappels`).first() as any
  const rappels = await c.env.DB.prepare(`
    SELECT r.*, ag.nom as agent_nom, ag.prenom as agent_prenom, ag.matricule,
      p.nom as poste_nom, p.pays
    FROM rappels r
    LEFT JOIN agents ag ON r.agent_id=ag.id
    LEFT JOIN postes p ON r.poste_id=p.id
    ORDER BY r.date_rappel_prevu ASC LIMIT ? OFFSET ?
  `).bind(perPage, offset).all()

  return c.json({ success: true, data: rappels.results, meta: paginate(countResult?.cnt || 0, page, perPage) })
})

app.post('/api/rappels', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()

  const year = new Date().getFullYear()
  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM rappels WHERE numero LIKE ?`).bind(`RAP-${year}-%`).first() as any
  const numero = `RAP-${year}-${String((countResult?.cnt || 0) + 1).padStart(3, '0')}`

  const result = await c.env.DB.prepare(`
    INSERT INTO rappels (numero, agent_id, affectation_id, poste_id, date_rappel_prevu, motif_rappel, statut)
    VALUES (?,?,?,?,?,?,'Prévu')
  `).bind(numero, body.agent_id, body.affectation_id, body.poste_id, body.date_rappel_prevu, body.motif_rappel).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'RAPPELS', 'Rappel', result.meta.last_row_id as number, `Création rappel ${numero}`)
  return c.json({ success: true, message: 'Rappel créé', data: { id: result.meta.last_row_id, numero } })
})

app.put('/api/rappels/:id/valider', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE rappels SET statut='Exécuté', valideur_id=?, date_execution=CURRENT_TIMESTAMP WHERE id=?`).bind(user.id, id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'VALIDATION', 'RAPPELS', 'Rappel', id, `Exécution rappel #${id}`)
  return c.json({ success: true, message: 'Rappel exécuté' })
})

// ===================== ALERTES =====================
app.get('/api/alertes', authMiddleware, async (c) => {
  const nonLues = c.req.query('non_lues')
  let where = '1=1'
  const params: any[] = []
  if (nonLues === '1') { where += ' AND al.lue = 0'; }

  const alertes = await c.env.DB.prepare(`
    SELECT al.*, ag.nom as agent_nom, ag.prenom as agent_prenom
    FROM alertes al LEFT JOIN agents ag ON al.agent_id=ag.id
    WHERE ${where} ORDER BY al.created_at DESC LIMIT 50
  `).bind(...params).all()

  return c.json(jsonOk(alertes.results))
})

app.put('/api/alertes/:id/lire', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE alertes SET lue=1 WHERE id=?`).bind(id).run()
  return c.json({ success: true })
})

app.post('/api/alertes/marquer-toutes-lues', authMiddleware, async (c) => {
  await c.env.DB.prepare(`UPDATE alertes SET lue=1`).run()
  return c.json({ success: true, message: 'Toutes les alertes marquées comme lues' })
})

// ===================== AUDIT =====================
app.get('/api/audit', authMiddleware, async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const perPage = parseInt(c.req.query('per_page') || '25')
  const offset = (page - 1) * perPage

  const countResult = await c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM audit_logs`).first() as any
  const logs = await c.env.DB.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(perPage, offset).all()

  return c.json({ success: true, data: logs.results, meta: paginate(countResult?.cnt || 0, page, perPage) })
})

// ===================== UTILISATEURS =====================
app.get('/api/utilisateurs', authMiddleware, async (c) => {
  const users = await c.env.DB.prepare(`
    SELECT u.id, u.matricule, u.nom, u.prenom, u.email, u.telephone, u.actif, u.derniere_connexion, r.nom as role_nom, r.code as role_code
    FROM utilisateurs u LEFT JOIN roles r ON u.role_id=r.id
    ORDER BY u.nom
  `).all()
  return c.json(jsonOk(users.results))
})

app.post('/api/utilisateurs', authMiddleware, async (c) => {
  const user = c.get('user')
  const body = await c.req.json()

  const existing = await c.env.DB.prepare(`SELECT id FROM utilisateurs WHERE email=? OR matricule=?`).bind(body.email, body.matricule).first()
  if (existing) return c.json(jsonErr('Email ou matricule déjà utilisé'), 400)

  const result = await c.env.DB.prepare(`
    INSERT INTO utilisateurs (matricule, nom, prenom, email, telephone, mot_de_passe, role_id, actif)
    VALUES (?,?,?,?,?,?,?,1)
  `).bind(body.matricule, body.nom, body.prenom, body.email, body.telephone, body.mot_de_passe, body.role_id).run()

  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'CREATION', 'UTILISATEURS', 'Utilisateur', result.meta.last_row_id as number, `Création utilisateur ${body.email}`)
  return c.json({ success: true, message: 'Utilisateur créé', data: { id: result.meta.last_row_id } })
})

app.put('/api/utilisateurs/:id/statut', authMiddleware, async (c) => {
  const user = c.get('user')
  const id = parseInt(c.req.param('id'))
  const body = await c.req.json()
  await c.env.DB.prepare(`UPDATE utilisateurs SET actif=? WHERE id=?`).bind(body.actif ? 1 : 0, id).run()
  await logAudit(c.env.DB, user.id, `${user.prenom} ${user.nom}`, 'MODIFICATION', 'UTILISATEURS', 'Utilisateur', id, `Changement statut utilisateur #${id}: ${body.actif ? 'Activé' : 'Désactivé'}`)
  return c.json({ success: true, message: 'Statut mis à jour' })
})

// ===================== RÔLES =====================
app.get('/api/roles', authMiddleware, async (c) => {
  const roles = await c.env.DB.prepare(`SELECT * FROM roles ORDER BY niveau DESC`).all()
  return c.json(jsonOk(roles.results))
})

// ===================== PAGE PRINCIPALE =====================
app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>e-SIGAD - Système Intégré de Gestion des Affectations Diplomatiques</title>
  <meta name="description" content="Système de gestion des affectations diplomatiques - Ministère des Affaires Étrangères du Tchad">
  <link rel="canonical" href="https://www.e-SIGAD.td">
  
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js"></script>
  
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            primary: { 50:'#eff6ff',100:'#dbeafe',200:'#bfdbfe',300:'#93c5fd',400:'#60a5fa',500:'#3b82f6',600:'#1d4ed8',700:'#1e40af',800:'#1e3a8a',900:'#1e2f5e' },
            gov: { light:'#e8f0fe',DEFAULT:'#1a4480',dark:'#0d2b5a' }
          }
        }
      }
    }
  </script>
  
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+Arabic:wght@400;500;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', sans-serif; background: #f1f5f9; }
    .font-arabic { font-family: 'Noto Sans Arabic', sans-serif; }
    #sidebar { transition: transform 0.3s ease, width 0.3s ease; }
    #sidebar.collapsed { width: 64px !important; }
    #sidebar.collapsed .sidebar-text { display: none; }
    #sidebar.collapsed .sidebar-logo-text { display: none; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: #f1f5f9; }
    ::-webkit-scrollbar-thumb { background: #94a3b8; border-radius: 3px; }
    .page-enter { animation: fadeSlideIn 0.3s ease; }
    @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .stat-card { transition: transform 0.2s, box-shadow 0.2s; }
    .stat-card:hover { transform: translateY(-2px); box-shadow: 0 10px 25px rgba(0,0,0,0.1); }
    .data-table th { background: #1a4480; color: white; font-weight: 500; padding: 12px 16px; text-align: left; }
    .data-table tr:hover td { background: #eff6ff; }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid #e2e8f0; }
    .badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 9999px; font-size: 0.75rem; font-weight: 500; }
    .badge-success { background: #d1fae5; color: #065f46; }
    .badge-warning { background: #fef3c7; color: #92400e; }
    .badge-danger { background: #fee2e2; color: #991b1b; }
    .badge-info { background: #dbeafe; color: #1e40af; }
    .badge-gray { background: #f1f5f9; color: #475569; }
    .badge-purple { background: #ede9fe; color: #5b21b6; }
    .modal-overlay { background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); }
    .form-input { border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 12px; width: 100%; transition: border-color 0.2s; }
    .form-input:focus { outline: none; border-color: #1a4480; box-shadow: 0 0 0 3px rgba(26,68,128,0.1); }
    .form-label { font-size: 0.875rem; font-weight: 500; color: #374151; margin-bottom: 4px; display: block; }
    .spinner { border: 3px solid #f3f4f6; border-top: 3px solid #1a4480; border-radius: 50%; width: 24px; height: 24px; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .nav-item.active { background: rgba(255,255,255,0.15); border-right: 3px solid white; }
    .nav-item:hover { background: rgba(255,255,255,0.1); }
    @media print { #sidebar, #header, .no-print { display: none !important; } #main-content { margin: 0 !important; } }
  </style>
</head>
<body class="min-h-screen">

<div id="app" class="flex min-h-screen">
  <aside id="sidebar" class="w-64 min-h-screen flex-shrink-0 flex flex-col" style="background: linear-gradient(180deg, #0d2b5a 0%, #1a4480 60%, #1e3a8a 100%);">
    <div class="px-4 py-5 border-b border-blue-700">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
          <span class="text-blue-800 font-bold text-sm">TD</span>
        </div>
        <div class="sidebar-logo-text">
          <div class="text-white font-bold text-sm leading-tight">e-SIGAD</div>
          <div class="text-blue-300 text-xs leading-tight">MAE - Tchad</div>
        </div>
      </div>
    </div>
    <nav class="flex-1 overflow-y-auto py-4 px-2">
      <div id="nav-items"></div>
    </nav>
    <div class="px-4 py-4 border-t border-blue-700" id="sidebar-user">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-full bg-blue-400 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0" id="user-avatar">--</div>
        <div class="sidebar-text min-w-0">
          <div class="text-white text-sm font-medium truncate" id="user-name-sidebar">Chargement...</div>
          <div class="text-blue-300 text-xs truncate" id="user-role-sidebar">--</div>
        </div>
      </div>
    </div>
  </aside>
  
  <div class="flex-1 flex flex-col min-w-0">
    <header id="header" class="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm sticky top-0 z-40">
      <div class="flex items-center gap-4">
        <button onclick="toggleSidebar()" class="text-gray-500 hover:text-gray-700 transition-colors">
          <i class="fas fa-bars text-lg"></i>
        </button>
        <div id="breadcrumb" class="text-gray-600 text-sm hidden md:flex items-center gap-2">
          <i class="fas fa-home text-gray-400"></i>
          <span class="text-gray-400">/</span>
          <span id="page-title-header" class="text-gray-700 font-medium">Tableau de bord</span>
        </div>
      </div>
      <div class="flex items-center gap-4">
        <button onclick="toggleLanguage()" class="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-700 transition-colors border border-gray-200 rounded-lg px-3 py-1.5">
          <i class="fas fa-globe text-xs"></i>
          <span id="lang-label">عربي</span>
        </button>
        <div class="relative">
          <button onclick="showPage('alertes')" class="relative text-gray-500 hover:text-blue-700 transition-colors">
            <i class="fas fa-bell text-lg"></i>
            <span id="alert-badge" class="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center hidden">0</span>
          </button>
        </div>
        <div class="relative" id="user-menu-container">
          <button onclick="toggleUserMenu()" class="flex items-center gap-2 text-sm text-gray-700 hover:text-blue-700">
            <div class="w-8 h-8 rounded-full bg-blue-800 text-white flex items-center justify-center text-xs font-semibold" id="header-avatar">--</div>
            <span class="hidden md:block font-medium" id="header-username">...</span>
            <i class="fas fa-chevron-down text-xs text-gray-400"></i>
          </button>
          <div id="user-dropdown" class="hidden absolute right-0 top-10 bg-white rounded-xl shadow-xl border border-gray-100 w-56 z-50 overflow-hidden">
            <div class="px-4 py-3 border-b bg-gray-50">
              <p class="text-sm font-semibold text-gray-800" id="dd-username">--</p>
              <p class="text-xs text-gray-500" id="dd-email">--</p>
              <p class="text-xs text-blue-600 font-medium" id="dd-role">--</p>
            </div>
            <div class="py-1">
              <button onclick="showPage('profil')" class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-2">
                <i class="fas fa-user w-4 text-gray-400"></i> Mon profil
              </button>
              <button onclick="logout()" class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                <i class="fas fa-sign-out-alt w-4"></i> Déconnexion
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
    <main id="main-content" class="flex-1 overflow-auto p-6">
      <div id="page-content" class="page-enter"></div>
    </main>
  </div>
</div>

<div id="toast-container" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2"></div>
<div id="modal-container"></div>

<!-- Page de connexion -->
<div id="login-page" class="fixed inset-0 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center z-50 p-4">
  <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
    <div class="bg-gradient-to-r from-blue-900 to-blue-700 px-8 py-8 text-center">
      <div class="w-16 h-16 rounded-2xl bg-white mx-auto mb-4 flex items-center justify-center shadow-lg">
        <span class="text-blue-800 font-bold text-2xl">TD</span>
      </div>
      <h1 class="text-white text-xl font-bold">e-SIGAD</h1>
      <p class="text-blue-200 text-sm mt-1">Système Intégré de Gestion des Affectations Diplomatiques</p>
      <p class="text-blue-300 text-xs mt-1 font-arabic">وزارة الشؤون الخارجية - جمهورية تشاد</p>
      <p class="text-blue-400 text-xs mt-1">www.e-SIGAD.td</p>
    </div>
    <div class="px-8 py-8">
      <h2 class="text-gray-800 text-lg font-semibold mb-6">Connexion</h2>
      <div id="login-error" class="hidden bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm"></div>
      <form onsubmit="handleLogin(event)" id="login-form">
        <div class="mb-4">
          <label class="form-label">Adresse email</label>
          <input type="email" id="login-email" class="form-input" placeholder="exemple@mae.td" required autocomplete="username">
        </div>
        <div class="mb-4">
          <label class="form-label">Mot de passe</label>
          <div class="relative">
            <input type="password" id="login-password" class="form-input pr-10" placeholder="••••••••" required autocomplete="current-password">
            <button type="button" onclick="togglePasswordVisibility()" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <i class="fas fa-eye" id="eye-icon"></i>
            </button>
          </div>
        </div>
        <button type="submit" id="login-btn" class="w-full bg-blue-800 hover:bg-blue-900 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
          <span id="login-btn-text">Se connecter</span>
          <div id="login-spinner" class="spinner w-4 h-4 hidden" style="border-color: rgba(255,255,255,0.3); border-top-color: white;"></div>
        </button>
      </form>
      <div class="mt-6 p-4 bg-blue-50 rounded-xl">
        <p class="text-xs text-blue-700 font-medium mb-2">Comptes de démonstration :</p>
        <div class="grid grid-cols-2 gap-1 text-xs text-blue-600">
          <div class="cursor-pointer hover:text-blue-800" onclick="fillLogin('admin@mae.td')">admin@mae.td</div><div>Admin@SIGAD2024</div>
          <div class="cursor-pointer hover:text-blue-800" onclick="fillLogin('drh@mae.td')">drh@mae.td</div><div>Admin@SIGAD2024</div>
          <div class="cursor-pointer hover:text-blue-800" onclick="fillLogin('agent@mae.td')">agent@mae.td</div><div>Admin@SIGAD2024</div>
        </div>
      </div>
    </div>
  </div>
</div>

<script>
function fillLogin(email) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = 'Admin@SIGAD2024';
}
</script>

<script src="/static/app.js"></script>
<script src="/static/modules.js"></script>
<script src="/static/modules2.js"></script>
</body>
</html>`)
})

export default app

