import { migrate, run, get, db } from './index.js';
import { hashPassword } from '../lib/security.js';

migrate();

const ROLES = [
  ['administrateur', 'Avocat titulaire (Administrateur)', 'Accès total au système'],
  ['associe', 'Avocat associé', 'Accès complet aux fonctionnalités juridiques, sans accès financier'],
  ['stagiaire', 'Avocat stagiaire', 'Accès limité aux dossiers autorisés'],
  ['comptable', 'Comptable', 'Accès au module financier uniquement'],
  ['secretaire', 'Secrétaire juridique', 'Agenda, accueil et administratif'],
];

for (const [code, nom, description] of ROLES) {
  const existing = get(`SELECT id FROM roles WHERE code = ?`, [code]);
  if (!existing) run(`INSERT INTO roles (code, nom, description) VALUES (?,?,?)`, [code, nom, description]);
}

const existingUsers = get(`SELECT COUNT(*) AS n FROM users`).n;
if (existingUsers > 0) {
  console.log('Des utilisateurs existent déjà — le seed des comptes est ignoré (mais les rôles ont été vérifiés).');
  process.exit(0);
}

const DEMO_PASSWORD = 'ThemisTchad2026!';

const demoUsers = [
  { nom: 'Adoum', prenom: 'Mahamat', email: 'admin@cabinet-adoum.td', role: 'administrateur', color: '#0f6b5c' },
  { nom: 'Djimet', prenom: 'Fatimé', email: 'associe@cabinet-adoum.td', role: 'associe', color: '#1f5f8b' },
  { nom: 'Ngarmbatina', prenom: 'Rosine', email: 'stagiaire@cabinet-adoum.td', role: 'stagiaire', color: '#7a3ca8' },
  { nom: 'Hassan', prenom: 'Amina', email: 'comptable@cabinet-adoum.td', role: 'comptable', color: '#a86b06' },
  { nom: 'Kemneloum', prenom: 'Josué', email: 'secretaire@cabinet-adoum.td', role: 'secretaire', color: '#b3311f' },
];

const userIds = {};
for (const u of demoUsers) {
  const { hash, salt } = hashPassword(DEMO_PASSWORD);
  const roleRow = get(`SELECT id FROM roles WHERE code = ?`, [u.role]);
  const result = run(
    `INSERT INTO users (nom, prenom, email, password_hash, password_salt, role_id, avatar_couleur) VALUES (?,?,?,?,?,?,?)`,
    [u.nom, u.prenom, u.email, hash, salt, roleRow.id, u.color]
  );
  userIds[u.role] = result.lastInsertRowid;
}

// ---------- Clients de démonstration ----------
const clients = [
  {
    type_client: 'particulier', nom: 'Moussa', prenom: 'Ibrahim', sexe: 'M', nationalite: 'Tchadienne',
    profession: 'Commerçant', telephone: '+235 66 12 34 56', email: 'ibrahim.moussa@example.td',
    ville: "N'Djaména", adresse: 'Quartier Klemat, Avenue Charles de Gaulle', piece_identite: 'CNI n° 0123456789',
  },
  {
    type_client: 'societe', nom: 'Société Sahel Négoce SARL', prenom: '', sexe: null, nationalite: 'Tchadienne',
    profession: null, telephone: '+235 66 98 76 54', email: 'contact@sahelnegoce.td',
    ville: "N'Djaména", adresse: 'Zone industrielle, Route de Farcha', piece_identite: 'RCCM TD-NDJ-01-2019-B-1123',
  },
  {
    type_client: 'particulier', nom: 'Abdoulaye', prenom: 'Khadidja', sexe: 'F', nationalite: 'Tchadienne',
    profession: 'Enseignante', telephone: '+235 63 45 67 89', email: 'khadidja.abdoulaye@example.td',
    ville: 'Moundou', adresse: 'Quartier Koumra Gana', piece_identite: 'CNI n° 0987654321',
  },
  {
    type_client: 'ong', nom: 'ONG Espoir Tchad', prenom: '', sexe: null, nationalite: 'Tchadienne',
    profession: null, telephone: '+235 65 11 22 33', email: 'contact@espoirtchad.org',
    ville: "N'Djaména", adresse: 'Quartier Sabangali', piece_identite: 'Récépissé n° 452/MAT/2015',
  },
];

const clientIds = [];
for (const c of clients) {
  const result = run(
    `INSERT INTO clients (type_client, nom, prenom, sexe, nationalite, profession, telephone, email, adresse, ville, piece_identite, created_by)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [c.type_client, c.nom, c.prenom, c.sexe, c.nationalite, c.profession, c.telephone, c.email, c.adresse, c.ville, c.piece_identite, userIds.secretaire]
  );
  clientIds.push(result.lastInsertRowid);
}

// ---------- Dossiers de démonstration ----------
const dossiersData = [
  {
    numero: 'DOS-2026-0001', client: clientIds[0], titre: 'Recouvrement de créance commerciale',
    description: "M. Ibrahim Moussa réclame le paiement d'une facture impayée de fourniture de marchandises.",
    domaine: 'commercial', type_procedure: 'instance', juridiction: "Tribunal de Commerce de N'Djaména",
    statut: 'en_cours', urgent: 1, avocat: userIds.associe, honoraires: 850000, recouvre: 300000,
  },
  {
    numero: 'DOS-2026-0002', client: clientIds[1], titre: 'Litige contractuel - Sahel Négoce c/ Fournisseur',
    description: "Contentieux relatif à l'inexécution d'un contrat de livraison, actes uniformes OHADA applicables.",
    domaine: 'commercial', type_procedure: 'instance', juridiction: "Tribunal de Grande Instance de N'Djaména",
    statut: 'en_preparation', urgent: 0, avocat: userIds.administrateur, honoraires: 1500000, recouvre: 500000,
  },
  {
    numero: 'DOS-2026-0003', client: clientIds[2], titre: 'Procédure de divorce',
    description: 'Demande de divorce par consentement mutuel et liquidation du régime matrimonial.',
    domaine: 'civil', type_procedure: 'instance', juridiction: 'Tribunal de Grande Instance de Moundou',
    statut: 'en_cours', urgent: 0, avocat: userIds.associe, honoraires: 400000, recouvre: 400000,
  },
  {
    numero: 'DOS-2026-0004', client: clientIds[3], titre: "Contentieux administratif - Refus d'agrément",
    description: "Recours contre une décision administrative de refus de renouvellement d'agrément.",
    domaine: 'administratif', type_procedure: 'instance', juridiction: "Tribunal Administratif de N'Djaména",
    statut: 'suspendu', urgent: 0, avocat: userIds.administrateur, honoraires: 600000, recouvre: 100000,
  },
  {
    numero: 'DOS-2026-0005', client: clientIds[0], titre: 'Appel - Recouvrement de créance commerciale',
    description: "Appel interjeté suite au jugement de première instance.",
    domaine: 'commercial', type_procedure: 'appel', juridiction: "Cour d'Appel de N'Djaména",
    statut: 'en_preparation', urgent: 1, avocat: userIds.associe, honoraires: 450000, recouvre: 0,
  },
];

const dossierIds = {};
for (const d of dossiersData) {
  const result = run(
    `INSERT INTO dossiers (numero, client_id, titre, description, domaine_juridique, type_procedure, juridiction, avocat_responsable_id, statut, urgent, created_by)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [d.numero, d.client, d.titre, d.description, d.domaine, d.type_procedure, d.juridiction, d.avocat, d.statut, d.urgent, userIds.secretaire]
  );
  const dossierId = result.lastInsertRowid;
  dossierIds[d.numero] = dossierId;
  run(`INSERT INTO honoraires (dossier_id, montant_total, created_by) VALUES (?,?,?)`, [dossierId, d.honoraires, userIds.comptable]);
  if (d.recouvre > 0) {
    run(`INSERT INTO paiements (dossier_id, montant, methode, reference, enregistre_par) VALUES (?,?,?,?,?)`, [
      dossierId, d.recouvre, 'virement', `PAI-${d.numero}`, userIds.comptable,
    ]);
  }
}

// Lier le dossier d'appel à son dossier d'instance parent
run(`UPDATE dossiers SET dossier_parent_id = ? WHERE numero = ?`, [dossierIds['DOS-2026-0001'], 'DOS-2026-0005']);

// ---------- Audiences ----------
const audiences = [
  [dossierIds['DOS-2026-0001'], "date('now')", '09:00', "Tribunal de Commerce de N'Djaména", '2', 'Plaidoirie', 'prevue'],
  [dossierIds['DOS-2026-0001'], "date('now','+1 day')", '10:30', "Tribunal de Commerce de N'Djaména", '1', 'Mise en état', 'prevue'],
  [dossierIds['DOS-2026-0002'], "date('now','+5 day')", '08:30', "Tribunal de Grande Instance de N'Djaména", '3', 'Mise en état', 'prevue'],
  [dossierIds['DOS-2026-0003'], "date('now','-10 day')", '09:00', 'Tribunal de Grande Instance de Moundou', '1', 'Audience de conciliation', 'tenue'],
  [dossierIds['DOS-2026-0005'], "date('now','+14 day')", '09:30', "Cour d'Appel de N'Djaména", '1', 'Plaidoirie', 'prevue'],
];
for (const [dossierId, dateExpr, heure, juridiction, salle, type, statut] of audiences) {
  db.exec(
    `INSERT INTO audiences (dossier_id, date_audience, heure, juridiction, salle, type_audience, statut, created_by)
     VALUES (${dossierId}, ${dateExpr}, '${heure}', '${juridiction.replace(/'/g, "''")}', '${salle}', '${type}', '${statut}', ${userIds.secretaire})`
  );
}

// ---------- Témoins ----------
run(`INSERT INTO temoins (dossier_id, nom, prenom, profession, telephone, declaration) VALUES (?,?,?,?,?,?)`, [
  dossierIds['DOS-2026-0001'], 'Oumar', 'Saleh', 'Comptable', '+235 66 55 44 33', "Témoin de la livraison des marchandises et de l'absence de paiement.",
]);

// ---------- Actes ----------
run(`INSERT INTO actes (dossier_id, type_acte, titre, contenu, statut, created_by) VALUES (?,?,?,?,?,?)`, [
  dossierIds['DOS-2026-0001'],
  'requete',
  "Requête introductive d'instance",
  "TRIBUNAL DE COMMERCE DE N'DJAMÉNA\n\nREQUÊTE INTRODUCTIVE D'INSTANCE\n\nPour : Monsieur Ibrahim Moussa, commerçant, domicilié à N'Djaména,\nContre : [Partie adverse],\n\nPLAISE AU TRIBUNAL,\n\n[Exposé des faits à compléter par l'avocat responsable du dossier.]",
  'brouillon',
  userIds.associe,
]);

// ---------- Notifications ----------
run(`INSERT INTO notifications (user_id, titre, message, type_notif, lien) VALUES (?,?,?,?,?)`, [
  userIds.associe, 'Audience aujourd\'hui', 'DOS-2026-0001 — audience de plaidoirie à 09:00', 'audience', `/dossiers/${dossierIds['DOS-2026-0001']}`,
]);
run(`INSERT INTO notifications (user_id, titre, message, type_notif, lien) VALUES (?,?,?,?,?)`, [
  userIds.administrateur, 'Dossier urgent', 'DOS-2026-0005 — appel en préparation, délai à surveiller', 'dossier_urgent', `/dossiers/${dossierIds['DOS-2026-0005']}`,
]);
run(`INSERT INTO notifications (role_cible, titre, message, type_notif) VALUES (?,?,?,?)`, [
  'comptable', 'Paiement en attente', 'DOS-2026-0004 — solde restant à recouvrer', 'paiement',
]);

console.log('\n✅ Données de démonstration créées avec succès.\n');
console.log('Comptes créés (mot de passe identique pour la démo) :');
for (const u of demoUsers) {
  console.log(`  - ${u.email}  →  rôle : ${u.role}`);
}
console.log(`\nMot de passe : ${DEMO_PASSWORD}\n`);
console.log('⚠️  Changez ces mots de passe avant toute utilisation réelle en production.\n');
