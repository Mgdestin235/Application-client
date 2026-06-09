# Code source de l'application

Ce dossier contient une exportation lisible du projet `webapp` extrait de l'archive fournie.

## Structure principale

- `README.md` — 21 lignes
- `package.json` — 20 lignes
- `ecosystem.config.cjs` — 16 lignes
- `migrations/0001_initial.sql` — 185 lignes
- `seed.sql` — 154 lignes
- `src/index.tsx` — 904 lignes
- `src/renderer.tsx` — 12 lignes
- `public/static/app.js` — 656 lignes
- `public/static/modules.js` — 856 lignes
- `public/static/modules2.js` — 1027 lignes
- `public/static/style.css` — 1 lignes
- `tsconfig.json` — 15 lignes
- `vite.config.ts` — 14 lignes
- `wrangler.jsonc` — 16 lignes

---

## `README.md`

```md
```txt
npm install
npm run dev
```

```txt
npm run deploy
```

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
npm run cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiation `Hono`:

```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>()
```

```

## `package.json`

```json
{
  "name": "webapp",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "wrangler pages dev",
    "deploy": "npm run build && wrangler pages deploy",
    "cf-typegen": "wrangler types --env-interface CloudflareBindings"
  },
  "dependencies": {
    "hono": "^4.12.23"
  },
  "devDependencies": {
    "@hono/vite-build": "^1.2.0",
    "@hono/vite-dev-server": "^0.25.2",
    "vite": "^6.3.5",
    "wrangler": "^4.4.0"
  }
}
```

## `ecosystem.config.cjs`

```js
module.exports = {
  apps: [
    {
      name: 'sigad',
      script: 'npx',
      args: 'wrangler pages dev dist --d1=sigad-production --local --ip 0.0.0.0 --port 3000',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      watch: false,
      instances: 1,
      exec_mode: 'fork'
    }
  ]
}

```

## `migrations/0001_initial.sql`

```sql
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

```

## `seed.sql`

```sql
-- =====================================================
-- SIGAD - Données de démonstration
-- =====================================================

-- Rôles
INSERT OR IGNORE INTO roles (code, nom, description, niveau) VALUES
  ('ADMIN', 'Administrateur', 'Accès complet au système', 10),
  ('DRH', 'Direction des RH', 'Gestion des agents et affectations', 8),
  ('SG', 'Secrétaire Général', 'Validation niveau SG', 7),
  ('CABINET', 'Cabinet', 'Validation niveau Cabinet', 9),
  ('AMBASSADE', 'Chef de Mission', 'Consultation et demandes', 4),
  ('AGENT', 'Agent Diplomatique', 'Consultation de son dossier', 2),
  ('AUDITEUR', 'Auditeur', 'Lecture seule pour audit', 3);

-- Permissions par rôle
INSERT OR IGNORE INTO role_permissions (role_code, permission) VALUES
  ('ADMIN', 'agents.creer'), ('ADMIN', 'agents.modifier'), ('ADMIN', 'agents.supprimer'),
  ('ADMIN', 'postes.creer'), ('ADMIN', 'postes.modifier'),
  ('ADMIN', 'affectations.creer'), ('ADMIN', 'affectations.valider'),
  ('ADMIN', 'conges.creer'), ('ADMIN', 'conges.valider'),
  ('ADMIN', 'rappels.creer'), ('ADMIN', 'rappels.valider'),
  ('DRH', 'agents.creer'), ('DRH', 'agents.modifier'),
  ('DRH', 'affectations.creer'), ('DRH', 'affectations.valider'),
  ('DRH', 'conges.creer'), ('DRH', 'conges.valider'),
  ('DRH', 'rappels.creer'), ('DRH', 'rappels.valider'),
  ('SG', 'affectations.valider'), ('SG', 'conges.valider'), ('SG', 'rappels.valider'),
  ('CABINET', 'affectations.valider'), ('CABINET', 'conges.valider'),
  ('AMBASSADE', 'conges.creer'), ('AMBASSADE', 'rappels.creer'),
  ('AGENT', 'conges.creer');

-- Grades
INSERT OR IGNORE INTO grades (code, nom, niveau) VALUES
  ('AMB', 'Ambassadeur', 10),
  ('MIN_PLEN', 'Ministre Plénipotentiaire', 9),
  ('CONS_AFF', 'Conseiller des Affaires Étrangères', 8),
  ('SECR1', 'Premier Secrétaire', 7),
  ('SECR2', 'Deuxième Secrétaire', 6),
  ('SECR3', 'Troisième Secrétaire', 5),
  ('ATTACHE', 'Attaché Diplomatique', 4),
  ('CONS_COL', 'Conseiller Commercial', 6),
  ('ATTACHE_DEF', 'Attaché de Défense', 6),
  ('CONSUL', 'Consul', 7);

-- Directions
INSERT OR IGNORE INTO directions (code, nom) VALUES
  ('DRH', 'Direction des Ressources Humaines'),
  ('DAE', 'Direction des Affaires Européennes'),
  ('DAFR', 'Direction des Affaires Africaines'),
  ('DAMO', 'Direction des Affaires du Moyen-Orient'),
  ('DAAS', 'Direction des Affaires Asiatiques'),
  ('DAAM', 'Direction des Affaires Américaines'),
  ('DAM', 'Direction des Affaires Multilatérales'),
  ('DCE', 'Direction de la Coopération Économique'),
  ('CAB', 'Cabinet du Ministre');

-- Utilisateurs (mots de passe hashés : Admin@SIGAD2024)
-- Hash SHA-256 de "Admin@SIGAD2024" = a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3
INSERT OR IGNORE INTO utilisateurs (matricule, nom, prenom, email, mot_de_passe, role_id, actif) VALUES
  ('ADM001', 'ADMIN', 'Système', 'admin@mae.td', 'Admin@SIGAD2024', (SELECT id FROM roles WHERE code='ADMIN'), 1),
  ('DRH001', 'OUMAR', 'Hassan', 'drh@mae.td', 'Admin@SIGAD2024', (SELECT id FROM roles WHERE code='DRH'), 1),
  ('AGT001', 'MAHAMAT', 'Idriss', 'agent@mae.td', 'Admin@SIGAD2024', (SELECT id FROM roles WHERE code='AGENT'), 1),
  ('SG001', 'ABDERAMANE', 'Moussa', 'sg@mae.td', 'Admin@SIGAD2024', (SELECT id FROM roles WHERE code='SG'), 1),
  ('CAB001', 'FATIMÉ', 'Ali', 'cabinet@mae.td', 'Admin@SIGAD2024', (SELECT id FROM roles WHERE code='CABINET'), 1);

-- Agents diplomatiques
INSERT OR IGNORE INTO agents (matricule, nom, prenom, sexe, date_naissance, nationalite, grade_id, fonction, direction_id, date_integration, statut, telephone, email) VALUES
  ('DIP001', 'IDRISS', 'Mahamat', 'M', '1975-03-15', 'Tchadienne', 1, 'Ambassadeur', 1, '2005-01-10', 'Actif', '+235 66 12 34 56', 'm.idriss@mae.td'),
  ('DIP002', 'OUMAR', 'Fatima', 'F', '1980-07-22', 'Tchadienne', 2, 'Ministre Plénipotentiaire', 2, '2008-03-15', 'Actif', '+235 66 23 45 67', 'f.oumar@mae.td'),
  ('DIP003', 'ABDERAMANE', 'Hassan', 'M', '1982-11-08', 'Tchadienne', 3, 'Conseiller', 3, '2010-06-01', 'Actif', '+235 66 34 56 78', 'h.abderamane@mae.td'),
  ('DIP004', 'NGAKOUTOU', 'Aline', 'F', '1985-04-30', 'Tchadienne', 4, 'Premier Secrétaire', 4, '2012-09-01', 'Actif', '+235 66 45 67 89', 'a.ngakoutou@mae.td'),
  ('DIP005', 'MOUSSA', 'Youssouf', 'M', '1988-08-12', 'Tchadienne', 5, 'Deuxième Secrétaire', 5, '2015-01-15', 'Actif', '+235 66 56 78 90', 'y.moussa@mae.td'),
  ('DIP006', 'DEBY', 'Mariam', 'F', '1990-02-25', 'Tchadienne', 6, 'Troisième Secrétaire', 6, '2016-03-01', 'Actif', '+235 66 67 89 01', 'm.deby@mae.td'),
  ('DIP007', 'TAHIR', 'Adoum', 'M', '1978-09-14', 'Tchadienne', 7, 'Attaché', 7, '2007-07-01', 'Actif', '+235 66 78 90 12', 'a.tahir@mae.td'),
  ('DIP008', 'NAIME', 'Hinda', 'F', '1983-12-03', 'Tchadienne', 10, 'Consul', 8, '2011-04-15', 'Actif', '+235 66 89 01 23', 'h.naime@mae.td'),
  ('DIP009', 'KALTOUMA', 'Ibrahim', 'M', '1976-06-18', 'Tchadienne', 1, 'Ambassadeur', 1, '2004-02-01', 'Actif', '+235 66 90 12 34', 'i.kaltouma@mae.td'),
  ('DIP010', 'HAMIDOU', 'Zara', 'F', '1987-01-29', 'Tchadienne', 4, 'Premier Secrétaire', 2, '2013-11-01', 'Actif', '+235 66 01 23 45', 'z.hamidou@mae.td'),
  ('DIP011', 'BRAHIM', 'Mahamat', 'M', '1979-05-20', 'Tchadienne', 3, 'Conseiller', 3, '2009-08-15', 'Actif', '+235 66 12 34 50', 'm.brahim@mae.td'),
  ('DIP012', 'ABAKAR', 'Safiya', 'F', '1991-10-07', 'Tchadienne', 6, 'Troisième Secrétaire', 4, '2017-01-10', 'Actif', '+235 66 23 45 60', 's.abakar@mae.td'),
  ('DIP013', 'DJIBRINE', 'Kader', 'M', '1984-03-11', 'Tchadienne', 5, 'Deuxième Secrétaire', 5, '2014-05-01', 'Actif', '+235 66 34 56 70', 'k.djibrine@mae.td'),
  ('DIP014', 'SALEH', 'Amina', 'F', '1986-07-16', 'Tchadienne', 2, 'Ministre Plénipotentiaire', 1, '2012-12-01', 'Actif', '+235 66 45 67 80', 'a.saleh@mae.td'),
  ('DIP015', 'ALLAMINE', 'Nour', 'M', '1981-09-04', 'Tchadienne', 1, 'Ambassadeur', 6, '2006-06-15', 'Actif', '+235 66 56 78 91', 'n.allamine@mae.td');

-- Postes diplomatiques
INSERT OR IGNORE INTO postes (nom, pays, ville, continent, type, niveau_risque, nombre_postes, email, telephone) VALUES
  ('Ambassade du Tchad en France', 'France', 'Paris', 'Europe', 'Ambassade', 'Faible', 8, 'ambassade.paris@mae.td', '+33 1 45 53 36 75'),
  ('Ambassade du Tchad aux USA', 'États-Unis', 'Washington D.C.', 'Amérique', 'Ambassade', 'Faible', 6, 'ambassade.dc@mae.td', '+1 202 462 4009'),
  ('Ambassade du Tchad au Nigeria', 'Nigeria', 'Abuja', 'Afrique', 'Ambassade', 'Moyen', 5, 'ambassade.abuja@mae.td', '+234 9 314 5678'),
  ('Ambassade du Tchad en Arabie Saoudite', 'Arabie Saoudite', 'Riyad', 'Moyen-Orient', 'Ambassade', 'Moyen', 4, 'ambassade.riyad@mae.td', '+966 11 488 9876'),
  ('Mission du Tchad auprès des Nations Unies', 'États-Unis', 'New York', 'Amérique', 'Mission permanente', 'Faible', 7, 'mission.onu@mae.td', '+1 212 986 0980'),
  ('Ambassade du Tchad en Chine', 'Chine', 'Beijing', 'Asie', 'Ambassade', 'Faible', 5, 'ambassade.beijing@mae.td', '+86 10 6532 1107'),
  ('Ambassade du Tchad au Soudan', 'Soudan', 'Khartoum', 'Afrique', 'Ambassade', 'Élevé', 4, 'ambassade.khartoum@mae.td', '+249 183 472 788'),
  ('Ambassade du Tchad au Cameroun', 'Cameroun', 'Yaoundé', 'Afrique', 'Ambassade', 'Faible', 5, 'ambassade.yaounde@mae.td', '+237 222 220 944'),
  ('Ambassade du Tchad en Libye', 'Libye', 'Tripoli', 'Afrique', 'Ambassade', 'Critique', 3, 'ambassade.tripoli@mae.td', '+218 21 333 7722'),
  ('Consulat du Tchad à Marseille', 'France', 'Marseille', 'Europe', 'Consulat', 'Faible', 3, 'consulat.marseille@mae.td', '+33 4 91 33 66 20'),
  ('Mission du Tchad à Genève', 'Suisse', 'Genève', 'Europe', 'Mission permanente', 'Faible', 4, 'mission.geneve@mae.td', '+41 22 732 8690'),
  ('Ambassade du Tchad en Allemagne', 'Allemagne', 'Berlin', 'Europe', 'Ambassade', 'Faible', 4, 'ambassade.berlin@mae.td', '+49 30 28 88 33 4');

-- Affectations
INSERT OR IGNORE INTO affectations (numero, agent_id, poste_id, date_debut, date_fin, duree_mois, statut, etape_validation, motif) VALUES
  ('AFF-2021-001', 1, 1, '2021-01-15', '2024-01-15', 36, 'Validée', 'Terminé', 'Affectation ordinaire'),
  ('AFF-2021-002', 2, 2, '2021-03-01', '2024-03-01', 36, 'Validée', 'Terminé', 'Renforcement de la mission'),
  ('AFF-2022-001', 3, 5, '2022-01-10', '2025-01-10', 36, 'Validée', 'Terminé', 'Mission ONU'),
  ('AFF-2022-002', 4, 6, '2022-06-01', '2025-06-01', 36, 'Validée', 'Terminé', 'Mission Chine'),
  ('AFF-2023-001', 5, 3, '2023-02-01', '2026-02-01', 36, 'Validée', 'Terminé', 'Mission Nigeria'),
  ('AFF-2023-002', 6, 8, '2023-04-15', '2026-04-15', 36, 'Validée', 'Terminé', 'Mission Cameroun'),
  ('AFF-2023-003', 7, 4, '2023-07-01', '2026-07-01', 36, 'Validée', 'Terminé', 'Mission Arabie Saoudite'),
  ('AFF-2024-001', 8, 10, '2024-01-20', '2027-01-20', 36, 'Validée', 'Terminé', 'Consulat Marseille'),
  ('AFF-2024-002', 9, 7, '2024-03-01', '2024-09-01', 6, 'En validation', 'SG', 'Mission urgente'),
  ('AFF-2024-003', 10, 11, '2024-06-01', '2027-06-01', 36, 'Brouillon', 'DRH', 'Mission Genève'),
  ('AFF-2024-004', 11, 12, '2024-07-15', '2027-07-15', 36, 'En validation', 'CABINET', 'Mission Berlin'),
  ('AFF-2024-005', 12, 1, '2024-09-01', '2027-09-01', 36, 'Brouillon', 'DRH', 'Renforcement Paris');

-- Workflow affectations validées
INSERT OR IGNORE INTO affectations_workflow (affectation_id, etape, action, valideur_id, commentaire) VALUES
  (1, 'DRH', 'Approuvé', 2, 'Dossier complet et conforme'), (1, 'SG', 'Approuvé', 4, 'Validé'), (1, 'CABINET', 'Validé', 5, 'Approuvé'),
  (2, 'DRH', 'Approuvé', 2, 'Dossier validé'), (2, 'SG', 'Approuvé', 4, 'OK'),
  (5, 'DRH', 'Approuvé', 2, 'Bon dossier'), (5, 'SG', 'Approuvé', 4, 'Validé'),
  (9, 'DRH', 'Approuvé', 2, 'Urgent - dossier soumis');

-- Congés
INSERT OR IGNORE INTO conges (numero, agent_id, type_conge, date_debut, date_fin, nombre_jours, motif, statut) VALUES
  ('CNG-2024-001', 1, 'Annuel', '2024-07-01', '2024-07-30', 30, 'Congé annuel', 'Validé'),
  ('CNG-2024-002', 2, 'Maladie', '2024-05-10', '2024-05-20', 10, 'Raisons médicales', 'Validé'),
  ('CNG-2024-003', 3, 'Annuel', '2024-08-01', '2024-08-31', 31, 'Congé annuel', 'En attente'),
  ('CNG-2024-004', 4, 'Formation', '2024-09-15', '2024-09-25', 10, 'Formation diplomatique', 'En attente'),
  ('CNG-2024-005', 5, 'Exceptionnel', '2024-06-01', '2024-06-05', 5, 'Événement familial', 'Validé'),
  ('CNG-2024-006', 6, 'Annuel', '2024-10-01', '2024-10-31', 31, 'Congé annuel', 'En attente'),
  ('CNG-2024-007', 7, 'Maladie', '2024-07-15', '2024-07-22', 7, 'Hospitalisation', 'Rejeté');

-- Rappels
INSERT OR IGNORE INTO rappels (numero, agent_id, affectation_id, poste_id, date_rappel_prevu, motif_rappel, statut) VALUES
  ('RAP-2024-001', 1, 1, 1, '2024-02-01', 'Fin de mission', 'Exécuté'),
  ('RAP-2024-002', 2, 2, 2, '2024-03-15', 'Fin de mission', 'Exécuté'),
  ('RAP-2024-003', 9, 9, 7, '2024-06-01', 'Urgence sécuritaire', 'Prévu'),
  ('RAP-2024-004', 11, 11, 12, '2024-08-01', 'Fin de mission anticipée', 'Prévu'),
  ('RAP-2025-001', 3, 3, 5, '2025-01-10', 'Fin de mission', 'Prévu'),
  ('RAP-2025-002', 4, 4, 6, '2025-06-01', 'Fin de mission', 'Prévu');

-- Alertes automatiques
INSERT OR IGNORE INTO alertes (agent_id, affectation_id, type_alerte, message, priorite, lue) VALUES
  (9, 9, 'Fin_mission_3mois', 'L''affectation de KALTOUMA Ibrahim à Tripoli expire dans moins de 3 mois (01/09/2024)', 'Haute', 0),
  (11, 11, 'Fin_mission_6mois', 'L''affectation de BRAHIM Mahamat à Berlin expire dans 6 mois', 'Normale', 0),
  (5, 5, 'Fin_mission_12mois', 'L''affectation de MOUSSA Youssouf à Abuja expire dans 12 mois (01/02/2026)', 'Faible', 0),
  (3, 3, 'Fin_mission_12mois', 'L''affectation de ABDERAMANE Hassan à New York expire dans 12 mois (10/01/2025)', 'Faible', 0),
  (9, 9, 'Mission_expiree', 'L''affectation de KALTOUMA Ibrahim à Tripoli (AFF-2024-002) est en situation de risque critique', 'Critique', 0),
  (1, NULL, 'Conge_en_attente', 'La demande de congé de IDRISS Mahamat est en attente de validation', 'Normale', 1);

-- Journal d'audit initial
INSERT OR IGNORE INTO audit_logs (utilisateur_id, utilisateur_nom, action, module, entite_type, details, adresse_ip, statut) VALUES
  (1, 'ADMIN Système', 'INITIALISATION', 'SYSTEME', 'DATABASE', 'Initialisation de la base de données SIGAD', '127.0.0.1', 'Succès'),
  (2, 'OUMAR Hassan', 'CONNEXION', 'AUTH', 'SESSION', 'Connexion réussie', '196.207.12.45', 'Succès'),
  (1, 'ADMIN Système', 'CREATION', 'AGENTS', 'Agent', 'Création agent DIP001 - IDRISS Mahamat', '127.0.0.1', 'Succès'),
  (2, 'OUMAR Hassan', 'VALIDATION', 'AFFECTATIONS', 'Affectation', 'Validation AFF-2021-001 - Étape DRH', '196.207.12.45', 'Succès'),
  (4, 'ABDERAMANE Moussa', 'VALIDATION', 'AFFECTATIONS', 'Affectation', 'Validation AFF-2021-001 - Étape SG', '196.207.10.22', 'Succès');

```

## `src/index.tsx`

```tsx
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

```

## `src/renderer.tsx`

```tsx
import { jsxRenderer } from 'hono/jsx-renderer'

export const renderer = jsxRenderer(({ children }) => {
  return (
    <html>
      <head>
        <link href="/static/style.css" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  )
})

```

## `public/static/app.js`

```js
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

```

## `public/static/modules.js`

```js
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

```

## `public/static/modules2.js`

```js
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

```

## `public/static/style.css`

```css
h1 { font-family: Arial, Helvetica, sans-serif; }
```

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "lib": [
      "ESNext"
    ],
    "types": ["vite/client"],
    "jsx": "react-jsx",
    "jsxImportSource": "hono/jsx"
  },
}
```

## `vite.config.ts`

```ts
import build from '@hono/vite-build/cloudflare-pages'
import devServer from '@hono/vite-dev-server'
import adapter from '@hono/vite-dev-server/cloudflare'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    build(),
    devServer({
      adapter,
      entry: 'src/index.tsx'
    })
  ]
})

```

## `wrangler.jsonc`

```
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "webapp",
  "compatibility_date": "2025-03-01",
  "pages_build_output_dir": "./dist",
  "compatibility_flags": [
    "nodejs_compat"
  ],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "sigad-production",
      "database_id": "sigad-local"
    }
  ]
}

```
