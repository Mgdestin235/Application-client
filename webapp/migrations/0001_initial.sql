-- =====================================================
-- SIGAD - Schéma initial de la base de données
-- =====================================================

-- Rôles
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  nom TEXT NOT NULL,
  description TEXT,
  niveau INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  matricule TEXT UNIQUE NOT NULL,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  mot_de_passe TEXT NOT NULL,
  telephone TEXT,
  role_id INTEGER REFERENCES roles(id),
  actif INTEGER DEFAULT 1,
  derniere_connexion DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Grades
CREATE TABLE IF NOT EXISTS grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  niveau INTEGER DEFAULT 1
);

-- Directions
CREATE TABLE IF NOT EXISTS directions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  chef_id INTEGER
);

-- Agents
CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  matricule TEXT UNIQUE NOT NULL,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  sexe TEXT CHECK(sexe IN ('M', 'F')) DEFAULT 'M',
  date_naissance DATE,
  nationalite TEXT DEFAULT 'Tchadienne',
  situation_familiale TEXT,
  nombre_enfants INTEGER DEFAULT 0,
  telephone TEXT,
  email TEXT,
  adresse TEXT,
  grade_id INTEGER REFERENCES grades(id),
  fonction TEXT,
  direction_id INTEGER REFERENCES directions(id),
  date_integration DATE,
  statut TEXT DEFAULT 'Actif',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Postes diplomatiques
CREATE TABLE IF NOT EXISTS postes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  pays TEXT NOT NULL,
  ville TEXT NOT NULL,
  continent TEXT NOT NULL,
  type TEXT NOT NULL,
  niveau_risque TEXT DEFAULT 'Faible',
  nombre_postes INTEGER DEFAULT 1,
  telephone TEXT,
  email TEXT,
  adresse TEXT,
  statut TEXT DEFAULT 'Actif',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Affectations
CREATE TABLE IF NOT EXISTS affectations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  agent_id INTEGER REFERENCES agents(id),
  poste_id INTEGER REFERENCES postes(id),
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  duree_mois INTEGER DEFAULT 36,
  statut TEXT DEFAULT 'Brouillon',
  etape_validation TEXT DEFAULT 'DRH',
  motif TEXT,
  created_by INTEGER REFERENCES utilisateurs(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Workflow validation affectations
CREATE TABLE IF NOT EXISTS affectations_workflow (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  affectation_id INTEGER REFERENCES affectations(id),
  etape TEXT NOT NULL,
  action TEXT NOT NULL,
  valideur_id INTEGER REFERENCES utilisateurs(id),
  commentaire TEXT,
  date_action DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Congés
CREATE TABLE IF NOT EXISTS conges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  agent_id INTEGER REFERENCES agents(id),
  type_conge TEXT NOT NULL,
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  nombre_jours INTEGER,
  motif TEXT,
  statut TEXT DEFAULT 'En attente',
  motif_refus TEXT,
  valideur_id INTEGER REFERENCES utilisateurs(id),
  date_validation DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Rappels
CREATE TABLE IF NOT EXISTS rappels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  agent_id INTEGER REFERENCES agents(id),
  affectation_id INTEGER REFERENCES affectations(id),
  poste_id INTEGER REFERENCES postes(id),
  date_rappel_prevu DATE NOT NULL,
  motif_rappel TEXT,
  statut TEXT DEFAULT 'Prévu',
  valideur_id INTEGER REFERENCES utilisateurs(id),
  date_execution DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Alertes
CREATE TABLE IF NOT EXISTS alertes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER REFERENCES agents(id),
  affectation_id INTEGER REFERENCES affectations(id),
  type_alerte TEXT NOT NULL,
  message TEXT NOT NULL,
  priorite TEXT DEFAULT 'Normale',
  lue INTEGER DEFAULT 0,
  destinataire_id INTEGER REFERENCES utilisateurs(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Journal d'audit
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utilisateur_id INTEGER REFERENCES utilisateurs(id),
  utilisateur_nom TEXT,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  entite_type TEXT,
  entite_id INTEGER,
  details TEXT,
  adresse_ip TEXT,
  statut TEXT DEFAULT 'Succès',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Permissions rôles
CREATE TABLE IF NOT EXISTS role_permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_code TEXT NOT NULL,
  permission TEXT NOT NULL
);

-- Index
CREATE INDEX IF NOT EXISTS idx_agents_statut ON agents(statut);
CREATE INDEX IF NOT EXISTS idx_affectations_agent ON affectations(agent_id);
CREATE INDEX IF NOT EXISTS idx_affectations_statut ON affectations(statut);
CREATE INDEX IF NOT EXISTS idx_alertes_lue ON alertes(lue);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

