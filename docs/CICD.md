# Chaîne CI/CD — MARVEL

Document de référence de la chaîne d'intégration et de livraison continues. Il s'appuie sur le
support de cours (Ch.2 : CI, Git, Docker, Compose ; Ch.3 : CD, Kubernetes, supervision).

## 1. Vue d'ensemble

```mermaid
flowchart LR
  Dev[Développeur] -->|push / PR| GH[(GitHub)]
  GH --> CI

  subgraph CI["CI : ci.yml"]
    direction TB
    L[Lint + format ruff / eslint] --> T[Tests pytest + couverture, vitest]
    T --> M[Migrations Alembic sur Postgres jetable]
    M --> S[Sécurité : gitleaks, pip-audit, npm audit]
    S --> B[Build des 3 images]
    B --> TR[Scan Trivy]
    TR --> IT[Intégration Compose + smoke tests]
    IT --> OK[ci-ok]
  end

  OK -->|push sur main ou tag vX.Y.Z| REG[(GHCR sha-xxxxxxx / X.Y.Z)]
  REG --> CD

  subgraph CD["CD : cd.yml"]
    direction TB
    R[Résolution du tag] --> STG[Staging éphémère : pull, migrate, up, smoke tests]
    STG -->|échec| RB[Rollback vers le dernier tag sain]
    STG -->|tag vX.Y.Z + approbation| REL[GitHub Release + paquet de déploiement]
  end

  REG -.manuel.-> K8S[k8s-demo.yml : Kind, rollout, rollout undo]
```

| Composant | Rôle |
|---|---|
| GitHub (push, PR, tags) | Déclenche les pipelines ; les tags `vX.Y.Z` marquent les versions. |
| `ci.yml` | Barrière qualité : rien n'est publié si un contrôle échoue. |
| GHCR | Stockage des images immuables, une par composant, taguées explicitement. |
| `cd.yml` | Livre une version validée : staging automatique, release sur tag. |
| `infra/scripts/smoke-test.sh` | Contrat de santé unique (CI, staging, production, Kubernetes). |
| `infra/scripts/deploy.sh` | Déploie un tag : pull, migrations, démarrage, smoke tests, rollback. |
| Uptime Kuma (`docs/monitoring.md`) | Surveillance continue de l'environnement qui tourne. |

## 2. CI (`.github/workflows/ci.yml`)

| Job | Contenu | Pourquoi |
|---|---|---|
| `backend` | `ruff check`, `ruff format --check`, `pytest --cov` (+ artefact `coverage.xml`), `pip-audit` | Qualité, couverture, vulnérabilités de dépendances. `pip-audit` est non bloquant tant que Pillow n'a pas de correctif. |
| `migrations` | Postgres 16 jetable, `scripts/ci_bootstrap_schema.py`, `alembic upgrade head`, `alembic check` | Détecte une migration cassée ou un modèle modifié sans migration. |
| `frontend-public` / `frontend-admin` | ESLint, tests (public), `npm audit`, build | Inchangés. |
| `gitleaks` | Recherche de secrets dans l'historique | Inchangé. |
| `docker` | Build, scan Trivy (bloquant sur CRITICAL corrigeable), push GHCR sur `main`/tag seulement | « Construire une fois », tags explicites, jamais de `latest`. |
| `docker-integration` | Compose + base jetable + schéma + `smoke-test.sh` | Vérifie l'application réellement démarrée. |
| `ci-ok` | Agrège tous les jobs | Seul check à rendre obligatoire pour fusionner dans `main`. |

Déclencheurs : push sur toutes les branches (y compris `main`), tags `v*`, PR vers `main`.
`concurrency` annule les runs obsolètes d'une même branche.

## 3. Versions et tags

- Version applicative : SemVer, tag Git annoté `vX.Y.Z` posé sur `main` (`git tag -a v1.0.0 -m "Version 1.0.0"`).
- Images : `ghcr.io/<propriétaire en minuscules>/marvel-<composant>:<tag>`
  - `sha-xxxxxxx` : chaque commit de `main` (traçabilité complète) ;
  - `1.0.0` et `1.0` : chaque tag `v1.0.0` (le préfixe `v` est retiré par `metadata-action`) ;
  - `latest` n'est jamais produit ni déployé (`deploy.sh` le refuse).
- Les images ne sont jamais reconstruites pour un autre environnement : la même image est promue.

### Configuration à l'exécution (images promouvables)

Les frontends lisaient `VITE_ADMIN_URL` / `VITE_PUBLIC_URL` à la construction. Sans modifier leur code
source, l'image est construite avec une valeur fictive (`__MARVEL_ADMIN_URL__`,
`__MARVEL_PUBLIC_URL__`) que `docker/40-marvel-runtime-config.sh` remplace au démarrage du conteneur
à partir de la variable d'environnement. `smoke-test.sh` vérifie qu'aucune valeur fictive ne subsiste.

## 4. CD (`.github/workflows/cd.yml`)

1. **Déclenchement** : fin réussie de la CI sur un push `main` ou un tag `v*` (jamais une PR), ou
   lancement manuel (`workflow_dispatch` avec un tag).
2. **Staging éphémère** (environnement GitHub `staging`) : sur le runner, Compose déploie les images
   GHCR avec une base PostgreSQL jetable (`docker-compose.staging.yml`), applique les migrations,
   exécute les smoke tests, puis détruit tout. Aucune VM n'est nécessaire.
3. **Rollback** : `deploy.sh` mémorise le dernier tag sain. Si le déploiement ou les smoke tests
   échouent, il redéploie ce tag et refait les smoke tests. Exercice manuel : lancer `cd.yml` avec
   `previous_tag` = un tag sain et `force_failure` = vrai, le run doit finir en échec **avec**
   retour au tag précédent dans les logs.
4. **Production** (tag `vX.Y.Z` uniquement, environnement `production`) : une GitHub Release publie
   les références d'images et le paquet `marvel-deploy-<tag>.tar.gz` (compose de production, scripts,
   modèle de configuration). La mise en service se fait ensuite avec
   `bash scripts/deploy.sh <tag> .env` sur n'importe quel hôte Docker.

### Environnements

| Environnement | Où | Données | Déclencheur | Approbation |
|---|---|---|---|---|
| dev | poste local, `infra/docker-compose.yml` | Supabase TEST / local | manuel | — |
| staging | runner GitHub (éphémère) | PostgreSQL jetable | CI verte sur `main` | automatique |
| production | hôte Docker de l'association (hors dépôt) | Supabase PROD | tag `vX.Y.Z` | reviewers de l'environnement `production` |

### Secrets et configuration

- Staging : tous les secrets sont générés à la volée (`openssl rand`) et jamais stockés.
- Production : copier `infra/.env.prod.example` en `.env` sur l'hôte (jamais versionné).
- Aucun secret ne doit se trouver dans une variable `VITE_*` (visible dans le navigateur).
- Publication dans GHCR : `GITHUB_TOKEN` avec `packages: write`, aucun secret supplémentaire.

## 5. Rollback : limites à connaître

Le rollback est **applicatif** : il rebascule les images. Il ne défait pas les migrations de base.
Règle de travail : les migrations d'une version doivent rester compatibles avec la version précédente
(ajouter des colonnes, ne pas supprimer ni renommer dans la même release), sinon le retour en arrière
peut échouer. Sauvegarde avant migration sensible : voir `docs/SAUVEGARDE_RESTAURATION.md`.

## 6. Kubernetes (phase 2 : démonstration)

`k8s/` contient les manifestes (Namespace, ConfigMap, Secret modèle, StatefulSet PostgreSQL,
Job de migration, Deployments avec sondes `/health` et `/ready`, Services). Le workflow manuel
`k8s-demo.yml` les valide sur un cluster Kind éphémère : déploiement, smoke tests, mise à jour
volontairement défaillante, `kubectl rollout undo`, smoke tests. Le cours précise que Compose suffit
souvent pour une petite application mono-serveur ; Kubernetes est ici une démonstration, pas la cible
de production.

## 7. Actions réservées à un administrateur du dépôt

À faire par le propriétaire (`Samimo01`) dans *Settings* :
1. **Branches** : protéger `main` (PR obligatoire, check requis `CI - Statut global`, force-push interdit).
2. **Environments** : sur `production`, ajouter des *Required reviewers* (sans cela, la release part sans approbation).
3. **Actions** : autoriser les workflows à créer des releases (*Workflow permissions*) si nécessaire ; vérifier que les paquets GHCR sont lisibles par les workflows.
4. `workflow_run` ne s'exécute que depuis la branche par défaut : `cd.yml` doit être fusionné dans `main` pour se déclencher automatiquement.

## 8. Limites connues et dettes

- Le schéma de base (tables, types ENUM) n'est pas versionné : les migrations Alembic ne créent que
  `revoked_tokens` et `refresh_tokens`. `backend/scripts/ci_bootstrap_schema.py` le reconstruit à
  partir des modèles pour la CI et le staging. **Recommandation : versionner une migration initiale.**
- Tests backend sur SQLite, base réelle en PostgreSQL ; pas de tests automatisés sur le frontend-admin.
- Dépendances backend non verrouillées (bornes `>=`), actions GitHub référencées par tag et non par SHA.
- Pillow 13.0.0 : vulnérabilité signalée par `pip-audit` sans correctif disponible (suivi à faire).
- Pas d'hébergement permanent : la production est un livrable prêt à déployer, pas un site en ligne.
