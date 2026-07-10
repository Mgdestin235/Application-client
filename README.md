# Thémis Tchad

Plateforme de gestion numérique pour cabinets d'avocats au Tchad — clients, dossiers et
procédures (instance / appel / cassation), audiences, actes juridiques assistés par IA,
comptabilité, archivage, recherche et rapports. Interface entièrement en français,
responsive (ordinateur et mobile) et installable en PWA.

> Conçue avec une architecture pensée pour s'étendre à d'autres pays de l'espace OHADA.

## Pourquoi une stack "zéro dépendance" ?

Cette application a été développée dans un environnement dont la politique réseau
n'autorise pas l'accès à `npm`, aux registres de paquets ni aux CDN (seuls GitHub et
l'API Anthropic sont accessibles). Il n'était donc pas possible d'installer Next.js,
React, Prisma, Tailwind, etc.

Le choix a été fait de construire une application **complète et fonctionnelle en
n'utilisant que les modules natifs de Node.js 22** :

- **Serveur HTTP** — micro-framework maison (`src/lib/http.js`) avec routage, cookies,
  parsing JSON / formulaires / upload multipart, sans Express.
- **Base de données** — [`node:sqlite`](https://nodejs.org/api/sqlite.html) (natif à
  Node 22.5+), fichier local `data/cabinet.db`.
- **Rendu** — HTML généré côté serveur via des fonctions JavaScript (pas de React/JSX),
  avec un système de design CSS complet (mode clair/sombre, responsive).
- **Interactions client** — JavaScript vanilla (`public/js/app.js`) : thème, menu
  notifications, chat IA, confirmations.
- **Export PDF / Word** — générateurs écrits à la main (`src/lib/pdf.js`,
  `src/lib/rtf.js`), sans bibliothèque tierce.
- **Assistant IA** — appel direct à l'API Messages d'Anthropic (Claude) via `fetch`,
  sans SDK.

Résultat : **aucun `npm install` n'est nécessaire**. Le dossier `node_modules` n'existe
pas et n'est pas requis.

Si l'environnement de déploiement final autorise l'accès à npm, il est tout à fait
possible de migrer vers Next.js/React + PostgreSQL + Prisma en réutilisant le schéma de
données et la logique métier déjà posés ici — voir [Feuille de route](#feuille-de-route-et-limites-actuelles).

## Fonctionnalités implémentées

- **Authentification & sécurité** : sessions signées (HMAC), mots de passe hashés
  (scrypt), protection CSRF sur tous les formulaires, journal d'audit (`audit_log`).
- **5 rôles avec permissions distinctes** (`src/lib/permissions.js`) :
  - **Administrateur** (avocat titulaire) — accès total, y compris chiffre d'affaires.
  - **Associé** — accès juridique complet, gestion des utilisateurs, **sans** accès
    financier.
  - **Stagiaire** — dossiers autorisés uniquement, brouillons d'actes, pas de
    suppression ni de comptabilité.
  - **Comptable** — module financier uniquement.
  - **Secrétaire juridique** — clients, agenda, audiences.
- **Tableau de bord** : KPI (clients, dossiers actifs/clôturés, audiences du jour/demain,
  dossiers urgents), graphiques par domaine juridique/juridiction, prochaines audiences.
- **Clients** : fiche complète (identité, litige, financier, documents, témoins),
  particuliers/sociétés/État/ONG/établissements publics.
- **Dossiers & procédures** : instance, appel, cassation, référé ; statuts, audiences,
  témoins, documents, rattachement dossier d'appel ↔ dossier d'instance.
- **Actes juridiques** : requête, assignation, conclusions, mémoire, pourvoi, etc. ;
  génération de brouillon par l'IA, édition, export PDF et Word (.rtf).
- **Assistant IA juridique** : chat contextualisé Tchad/OHADA (Claude), avec avertissement
  systématique sur la nécessité de relecture par un avocat.
- **Comptabilité** : honoraires, paiements, dépenses, recouvrement — strictement
  réservée à l'administrateur et au comptable.
- **Archives** : archivage/restauration, suppression définitive réservée à
  administrateur/associé.
- **Recherche** multi-critères (clients, dossiers, actes).
- **Rapports** : activité et finances par période, export PDF et CSV (Excel).
- **Notifications** : cloche avec compteur, audiences/paiements/dossiers urgents.
- **PWA** : `manifest.webmanifest` + service worker, installable sur mobile et desktop.

## Démarrage

Prérequis : Node.js ≥ 22.5 (pour `node:sqlite`). Aucune installation de paquet requise.

```bash
cp .env.example .env
# éditez .env si besoin (PORT, SESSION_SECRET, ANTHROPIC_API_KEY...)

npm run seed   # crée le schéma + des données de démonstration
npm start      # démarre le serveur sur http://localhost:3000
```

### Comptes de démonstration

Après `npm run seed`, mot de passe unique **`ThemisTchad2026!`** pour :

| Rôle | E-mail |
|---|---|
| Administrateur | `admin@cabinet-adoum.td` |
| Associé | `associe@cabinet-adoum.td` |
| Stagiaire | `stagiaire@cabinet-adoum.td` |
| Comptable | `comptable@cabinet-adoum.td` |
| Secrétaire | `secretaire@cabinet-adoum.td` |

⚠️ Changez ces mots de passe avant toute utilisation réelle.

### Activer l'assistant IA

Définissez `ANTHROPIC_API_KEY` dans `.env` (clé API Anthropic/Claude). Sans cette clé,
l'application fonctionne normalement mais le module IA affiche un message indiquant
qu'il n'est pas configuré.

## Structure du projet

```
server.js                 Point d'entrée
src/db/                    Schéma SQL, connexion node:sqlite, seed de démonstration
src/lib/                   http.js (framework maison), security.js, permissions.js,
                            render.js (gabarits HTML), pdf.js, rtf.js, ai.js
src/middleware/auth.js     Session, CSRF, audit
src/routes/                Un fichier par module (clients, dossiers, actes, finances…)
public/                    CSS, JS client, manifest PWA, icônes
data/                      Base SQLite locale (ignorée par git)
uploads/                   Documents téléversés (ignoré par git, servis via /fichiers
                            derrière l'authentification)
```

## Feuille de route et limites actuelles

Cette première version couvre l'ensemble des modules de gestion demandés. Plusieurs
éléments du cahier des charges initial restent à construire dans une phase ultérieure :

- **Applications natives** Android/iOS/desktop — la version actuelle est une web app
  responsive installable en PWA (fonctionne sur mobile et desktop via navigateur/écran
  d'accueil), mais ce n'est pas un binaire natif publié sur les stores.
- **Base de données PostgreSQL** — utilisée ici en SQLite (`node:sqlite`) faute d'accès
  réseau pour installer un driver PostgreSQL ; le schéma (`src/db/migrations/001_init.sql`)
  est écrit en SQL standard et se transpose facilement.
- **IA avec RAG sur corpus juridique tchadien/OHADA** — l'assistant utilise Claude avec
  un prompt système contextualisé, mais sans base documentaire indexée (lois, codes,
  jurisprudence). Un pipeline RAG peut être ajouté une fois un corpus de textes fourni.
- **Signature électronique, SMS/WhatsApp, intégration tribunaux, gestion des huissiers,
  portail client** — modules bonus mentionnés dans le cahier des charges, non encore
  développés.
- **Éditeur d'actes enrichi** — édition actuellement en texte brut ; une mise en forme
  riche (titres, tableaux) nécessiterait une bibliothèque d'édition côté client.

## République du Tchad · Espace OHADA
