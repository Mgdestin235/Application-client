// Matrice des permissions par rôle, conforme au cahier des charges.
//
// Rôles :
//  administrateur - avocat titulaire, accès total
//  associe        - avocat associé / collaborateur
//  stagiaire      - avocat stagiaire, accès limité
//  comptable      - module financier uniquement
//  secretaire     - agenda, accueil, administratif

export const ROLES = ['administrateur', 'associe', 'stagiaire', 'comptable', 'secretaire'];

const MATRIX = {
  // Modules juridiques (clients, dossiers, actes, audiences, témoins)
  voirDossiers: ['administrateur', 'associe', 'stagiaire', 'secretaire'],
  creerDossier: ['administrateur', 'associe', 'secretaire'],
  modifierDossier: ['administrateur', 'associe'],
  supprimerDossier: ['administrateur', 'associe'], // associé: dossiers autorisés uniquement (vérifié en plus au niveau route)
  redigerActes: ['administrateur', 'associe'],
  preparerBrouillonActes: ['administrateur', 'associe', 'stagiaire'],
  gererAudiences: ['administrateur', 'associe', 'secretaire'],
  gererClients: ['administrateur', 'associe', 'secretaire'],
  televerserDocuments: ['administrateur', 'associe', 'stagiaire', 'secretaire'],
  utiliserIA: ['administrateur', 'associe', 'stagiaire'],

  // Archives
  accederArchives: ['administrateur', 'associe', 'stagiaire'],
  supprimerArchiveDefinitivement: ['administrateur', 'associe'],
  restaurerArchive: ['administrateur', 'associe'],

  // Finances (strictement interdit à associé/stagiaire/secrétaire)
  voirFinances: ['administrateur', 'comptable'],
  gererFinances: ['administrateur', 'comptable'],
  voirChiffreAffaires: ['administrateur'],

  // Utilisateurs & paramètres
  gererUtilisateurs: ['administrateur', 'associe'],
  supprimerUtilisateurs: ['administrateur', 'associe'],
  accederParametres: ['administrateur'],
  gererSauvegardes: ['administrateur'],
  exporterDonnees: ['administrateur'],
  voirTousRapports: ['administrateur'],

  // Rapports (limités pour comptable au financier, cf. routes)
  voirRapportsActivite: ['administrateur', 'associe'],

  // Notifications / agenda
  gererAgenda: ['administrateur', 'associe', 'secretaire'],
};

export function can(role, capability) {
  const allowed = MATRIX[capability];
  if (!allowed) return false;
  return allowed.includes(role);
}

export function requireCan(capability) {
  return (req, res, next) => {
    if (!req.user || !can(req.user.role_code, capability)) {
      return res.status(403).sendHtml('<h1>403 — Accès refusé</h1><p>Vous n\'avez pas la permission d\'accéder à cette ressource.</p>');
    }
    next();
  };
}

export const ROLE_LABELS = {
  administrateur: 'Avocat titulaire (Administrateur)',
  associe: 'Avocat associé',
  stagiaire: 'Avocat stagiaire',
  comptable: 'Comptable',
  secretaire: 'Secrétaire juridique',
};
