# frontend-public — Vitrine de l'association

## Rôle

Site public de l'association : présentation, **campagnes en cours avec objectif et jauge de
progression**, actualités, formulaire de don et espace donateur. Il est volontairement séparé du
back-office (`frontend-admin`) pour que la vitrine reste disponible même si le back-office est
en cours de déploiement ou en panne.

Il consomme les routes publiques pour le catalogue et les routes authentifiées pour les dons et
l'espace donateur. Ces dernières utilisent les cookies de session gérés par le client API commun.

**Stack** : React 19, Vite, TypeScript, Tailwind CSS 4, React Router, Vitest + Testing Library,
ESLint, Prettier.

## Structure

```text
src/
├── components/            # Composants génériques, sans logique métier (pilotés par leurs props)
│   ├── ui/                # Button, Card, Badge, ProgressBar
│   ├── layout/            # Header, Footer, PageContainer, AppLayout
│   └── feedback/          # Spinner, ErrorMessage, EmptyState
├── features/              # Un dossier par domaine métier (composants, hooks, api.ts, types.ts)
│   ├── campaigns/         # Exemple complet : liste des campagnes depuis l'API
│   ├── donations/         # Parcours financier et en nature, espace donateur
│   └── news/              # Actualités (à faire)
├── pages/                 # Une page par route : assemble layout + features
├── hooks/                 # Hooks génériques (useAsync)
├── lib/                   # Client API centralisé, config, textes (fr), formatage
└── styles/                # index.css, tokens.css (identité visuelle), base.css
```

Sens des dépendances : `pages` → `features` → `components`. Un composant de `components/` ne
connaît jamais le vocabulaire métier (don, campagne…) et n'appelle jamais l'API.
Les imports internes à `src/` utilisent l'alias `@/` (par exemple `@/components/ui/Button.tsx`).

## Installation

Prérequis : Node.js 20 ou plus récent (npm inclus). L'API (`backend`) doit tourner pour afficher
les données.

```powershell
cd frontend-public

# 1. Dépendances
npm install

# 2. Configuration (le fichier .env n'est jamais versionné)
Copy-Item .env.example .env
```

Sous Linux / macOS : `cp .env.example .env`.

## Lancer le site

```powershell
npm run dev
```

Le site est servi sur <http://localhost:5173>.

## Communication avec l'API

En développement, les appels `/api/...` sont envoyés par le **proxy Vite** vers l'API
(`VITE_PROXY_TARGET`, par défaut `http://localhost:8000`), sans souci de CORS. Tous les appels
passent par `src/lib/api-client.ts` (aucun `fetch` ailleurs).
En production, laisser `VITE_API_URL` vide si le reverse proxy sert le site et l'API sur le même
domaine, sinon y mettre l'URL publique de l'API.

> Tout ce qui se trouve dans `.env` finit dans le bundle du navigateur : **aucun secret ici**.

## Parcours donateur

- `/don` propose un parcours responsive en cinq étapes pour un don financier vers une campagne ou
  une déclaration de don en nature. Il reprend la maquette avec son bandeau photo, son indicateur
  d'étapes et son cœur animé. Les types d'objets, états, quantités, modes de remise et adresses
  restent ceux acceptés par l'API.
- `/espace-donateur` affiche uniquement l'historique du compte connecté et permet de consulter les
  détails et de télécharger le justificatif PDF d'un don financier confirmé.
- Une connexion est nécessaire pour effectuer ou consulter un don.
- **Le paiement financier est actuellement simulé par le backend.** Aucun paiement réel n'est
  traité ; le justificatif PDF indique qu'il s'agit d'une simulation non fiscale.
- Les photos des objets sont facultatives. Si leur téléversement échoue après l'enregistrement de la
  proposition, le parcours permet de les envoyer à nouveau sans créer un second don.

## Commandes utiles

```powershell
npm run build          # build de production (dossier dist/)
npm run preview        # prévisualiser le build
npm test               # tests Vitest
npm run lint           # ESLint
npm run format         # Prettier (avec tri des classes Tailwind)
```

## Règles du module (rappel des conventions)

- Style : classes utilitaires Tailwind d'abord ; couleurs et polices uniquement via les tokens de
  `src/styles/tokens.css` (jamais de couleur en dur).
- Textes d'interface regroupés dans `src/lib/texts.ts` (français).
- Accessibilité de base : labels de formulaires, contrastes, navigation clavier.
