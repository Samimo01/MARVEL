#!/usr/bin/env bash
# Déploie une version MARVEL (images du registre) avec migrations, smoke tests et rollback.
#
# Usage : infra/scripts/deploy.sh <tag> [fichier-env]
#   <tag>         tag d'image à déployer (ex. sha-1a2b3c4 ou v1.0.0) ; "latest" est refusé
#   fichier-env   défaut : infra/.env
#
# Variables optionnelles :
#   MARVEL_PROJECT     nom du projet Compose, isole staging / production (défaut : marvel)
#   MARVEL_SKIP_PULL   =1 pour ne pas tirer les images (tests locaux avec images déjà présentes)
#   MARVEL_EXTRA_COMPOSE  fichiers Compose en plus (séparés par des espaces)
#   MARVEL_STATE_DIR   dossier qui mémorise le dernier tag sain (défaut : infra/.deploy-state)
#
# Principe : pull -> migrate -> up --wait -> smoke tests ; si une étape échoue, retour automatique
# au dernier tag sain. ATTENTION : le rollback est applicatif, pas celui du schéma de la base.
# Les migrations doivent donc rester rétro-compatibles (ajouter, ne pas supprimer, dans la même release).
set -euo pipefail

TAG="${1:?Usage: deploy.sh <tag> [fichier-env]}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA="$(dirname "$HERE")"
ENV_FILE="${2:-$INFRA/.env}"
PROJECT="${MARVEL_PROJECT:-marvel}"
STATE_DIR="${MARVEL_STATE_DIR:-$INFRA/.deploy-state}"
STATE_FILE="$STATE_DIR/$PROJECT.tag"

if [ "$TAG" = "latest" ]; then
  echo "Refusé : 'latest' n'est pas reproductible, utilisez un tag explicite (sha-xxxxxxx ou vX.Y.Z)." >&2
  exit 2
fi
[ -f "$ENV_FILE" ] || { echo "Fichier d'environnement introuvable : $ENV_FILE" >&2; exit 2; }
mkdir -p "$STATE_DIR"

# MARVEL_EXTRA_COMPOSE : fichiers Compose supplémentaires (ex. docker-compose.staging.yml)
compose() {
  local files=(-f "$INFRA/docker-compose.prod.yml") extra
  for extra in ${MARVEL_EXTRA_COMPOSE:-}; do files+=(-f "$extra"); done
  MARVEL_TAG="$1" docker compose -p "$PROJECT" --env-file "$ENV_FILE" "${files[@]}" "${@:2}"
}

deploy() {
  local tag="$1"
  echo "==> Déploiement du tag $tag (projet $PROJECT)"
  if [ "${MARVEL_SKIP_PULL:-0}" != "1" ]; then
    compose "$tag" pull
  fi
  compose "$tag" --profile migrate run --rm migrate
  compose "$tag" up -d --wait --wait-timeout 180 --remove-orphans
  bash "$HERE/smoke-test.sh"
}

PREVIOUS=""
[ -f "$STATE_FILE" ] && PREVIOUS="$(cat "$STATE_FILE")"

if deploy "$TAG"; then
  echo "$TAG" > "$STATE_FILE"
  echo "==> Succès : $TAG est maintenant la version active (précédente : ${PREVIOUS:-aucune})"
  exit 0
fi

echo "==> ÉCHEC du déploiement de $TAG" >&2
if [ -n "$PREVIOUS" ] && [ "$PREVIOUS" != "$TAG" ]; then
  echo "==> Rollback vers $PREVIOUS" >&2
  if deploy "$PREVIOUS"; then
    echo "==> Rollback réussi : $PREVIOUS est de nouveau actif. $TAG reste en échec." >&2
  else
    echo "==> Le rollback vers $PREVIOUS a aussi échoué : intervention manuelle requise." >&2
  fi
else
  echo "==> Aucun tag précédent connu : pas de rollback possible." >&2
fi
exit 1
