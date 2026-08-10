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

