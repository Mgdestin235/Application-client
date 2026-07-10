-- ============================================================
-- Thémis Tchad — Schéma initial de la base de données (SQLite)
-- ============================================================

PRAGMA foreign_keys = ON;

-- ---------- Rôles & utilisateurs ----------

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,         -- administrateur | associe | stagiaire | comptable | secretaire
  nom TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  telephone TEXT,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  actif INTEGER NOT NULL DEFAULT 1,
  avatar_couleur TEXT DEFAULT '#0f6b5c',
  derniere_connexion TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,               -- token aléatoire
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entite_type TEXT,
  entite_id INTEGER,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Clients ----------

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type_client TEXT NOT NULL DEFAULT 'particulier', -- particulier | societe | etat | ong | etablissement_public
  nom TEXT NOT NULL,
  prenom TEXT,
  sexe TEXT,                          -- M | F | N/A
  date_naissance TEXT,
  nationalite TEXT DEFAULT 'Tchadienne',
  profession TEXT,
  telephone TEXT,
  email TEXT,
  adresse TEXT,
  ville TEXT,
  piece_identite TEXT,
  photo_path TEXT,
  observations TEXT,
  statut TEXT NOT NULL DEFAULT 'actif', -- actif | archive
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Dossiers / procédures ----------

CREATE TABLE IF NOT EXISTS dossiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  numero TEXT UNIQUE NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  titre TEXT NOT NULL,
  description TEXT,
  domaine_juridique TEXT NOT NULL,     -- civil | commercial | social | penal | administratif
  type_procedure TEXT NOT NULL DEFAULT 'instance', -- instance | appel | cassation | refere
  juridiction TEXT,
  avocat_responsable_id INTEGER REFERENCES users(id),
  statut TEXT NOT NULL DEFAULT 'en_preparation', -- en_preparation|en_cours|suspendu|juge|clos|archive
  urgent INTEGER NOT NULL DEFAULT 0,
  date_ouverture TEXT NOT NULL DEFAULT (date('now')),
  date_cloture TEXT,
  dossier_parent_id INTEGER REFERENCES dossiers(id), -- pour rattacher appel/cassation au dossier d'instance
  archived_at TEXT,
  archived_by INTEGER REFERENCES users(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dossier_acces (
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (dossier_id, user_id)
);

CREATE TABLE IF NOT EXISTS audiences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  date_audience TEXT NOT NULL,
  heure TEXT,
  juridiction TEXT,
  salle TEXT,
  type_audience TEXT,                  -- mise en état | plaidoirie | délibéré | référé ...
  statut TEXT NOT NULL DEFAULT 'prevue', -- prevue | tenue | renvoyee | annulee
  observations TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS temoins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  prenom TEXT,
  profession TEXT,
  telephone TEXT,
  adresse TEXT,
  declaration TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Actes juridiques ----------

CREATE TABLE IF NOT EXISTS actes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  type_acte TEXT NOT NULL,             -- assignation | requete | conclusions | plaidoirie | memoire | ...
  titre TEXT NOT NULL,
  contenu TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'brouillon', -- brouillon | final
  genere_par_ia INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Documents (pièces jointes) ----------

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER REFERENCES dossiers(id) ON DELETE CASCADE,
  client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
  acte_id INTEGER REFERENCES actes(id) ON DELETE CASCADE,
  nom_fichier TEXT NOT NULL,
  chemin TEXT NOT NULL,
  type_mime TEXT,
  taille INTEGER,
  categorie TEXT,                       -- piece_identite | preuve | jugement | correspondance | autre
  uploaded_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Finances ----------

CREATE TABLE IF NOT EXISTS honoraires (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  montant_total REAL NOT NULL DEFAULT 0,
  devise TEXT NOT NULL DEFAULT 'FCFA',
  notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS paiements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
  montant REAL NOT NULL,
  methode TEXT,                         -- especes | virement | mobile_money | cheque
  reference TEXT,
  date_paiement TEXT NOT NULL DEFAULT (date('now')),
  enregistre_par INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS depenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id INTEGER REFERENCES dossiers(id),
  libelle TEXT NOT NULL,
  montant REAL NOT NULL,
  categorie TEXT,
  date_depense TEXT NOT NULL DEFAULT (date('now')),
  enregistre_par INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Notifications ----------

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),  -- NULL = diffusion large (voir role_cible)
  role_cible TEXT,                       -- code rôle ciblé si diffusion large
  titre TEXT NOT NULL,
  message TEXT,
  type_notif TEXT NOT NULL DEFAULT 'info', -- audience | echeance | paiement | dossier_urgent | document | info
  lien TEXT,
  lu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Assistant IA : historique des conversations ----------

CREATE TABLE IF NOT EXISTS ia_conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  dossier_id INTEGER REFERENCES dossiers(id),
  titre TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ia_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES ia_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,                    -- user | assistant
  contenu TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- Index ----------

CREATE INDEX IF NOT EXISTS idx_dossiers_client ON dossiers(client_id);
CREATE INDEX IF NOT EXISTS idx_dossiers_statut ON dossiers(statut);
CREATE INDEX IF NOT EXISTS idx_dossiers_avocat ON dossiers(avocat_responsable_id);
CREATE INDEX IF NOT EXISTS idx_audiences_dossier ON audiences(dossier_id);
CREATE INDEX IF NOT EXISTS idx_audiences_date ON audiences(date_audience);
CREATE INDEX IF NOT EXISTS idx_actes_dossier ON actes(dossier_id);
CREATE INDEX IF NOT EXISTS idx_documents_dossier ON documents(dossier_id);
CREATE INDEX IF NOT EXISTS idx_paiements_dossier ON paiements(dossier_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_nom ON clients(nom);
