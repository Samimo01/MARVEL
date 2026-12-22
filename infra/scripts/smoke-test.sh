#!/usr/bin/env bash
# Smoke tests MARVEL : même script en CI, en staging et en production.
# Variables (avec valeurs par défaut locales) :
#   BACKEND_URL (http://localhost:8000)  PUBLIC_URL (http://localhost:8080)  ADMIN_URL (http://localhost:8081)
#   SMOKE_TIMEOUT : secondes d'attente maximale par contrôle (60)
set -u

BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
PUBLIC_URL="${PUBLIC_URL:-http://localhost:8080}"
ADMIN_URL="${ADMIN_URL:-http://localhost:8081}"
SMOKE_TIMEOUT="${SMOKE_TIMEOUT:-60}"

failures=0

# check "libellé" <commande...> : réessaie jusqu'à SMOKE_TIMEOUT secondes
check() {
  local label="$1"; shift
  local deadline=$((SECONDS + SMOKE_TIMEOUT))
  until "$@" >/dev/null 2>&1; do
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "FAIL  $label"
      failures=$((failures + 1))
      return
    fi
    sleep 2
  done
  echo "OK    $label"
}

http_ok()       { curl --fail --silent --show-error --max-time 10 "$1" -o /dev/null; }
ready_db()      { curl --fail --silent --max-time 10 "$BACKEND_URL/ready" | grep -q '"database":"connected"'; }
no_placeholder() {
  # La configuration d'exécution a bien remplacé les valeurs fictives (__MARVEL_*) dans le bundle JS
  local base="$1" assets
  assets=$(curl --fail --silent --max-time 10 "$base/" | grep -o '/assets/[^"]*\.js' | sort -u) || return 1
  [ -n "$assets" ] || return 1
  for a in $assets; do
    if curl --fail --silent --max-time 20 "$base$a" | grep -q '__MARVEL_'; then return 1; fi
  done
}

echo "Smoke tests : backend=$BACKEND_URL public=$PUBLIC_URL admin=$ADMIN_URL"
check "backend /health"                          http_ok "$BACKEND_URL/health"
check "backend /ready (base de données connectée)" ready_db
check "frontend public /"                        http_ok "$PUBLIC_URL/"
check "frontend admin /"                         http_ok "$ADMIN_URL/"
check "proxy Nginx public -> API"                http_ok "$PUBLIC_URL/api/v1/public/campaigns"
check "proxy Nginx admin -> API"                 http_ok "$ADMIN_URL/api/v1/public/campaigns"
check "config runtime appliquée (public)"        no_placeholder "$PUBLIC_URL"
check "config runtime appliquée (admin)"         no_placeholder "$ADMIN_URL"

if [ "$failures" -gt 0 ]; then
  echo "Smoke tests : $failures contrôle(s) en échec"
  exit 1
fi
echo "Smoke tests : tous les contrôles ont réussi"
