#!/bin/sh
# Remplace, au demarrage du conteneur, la valeur fictive injectee au build par la
# configuration reelle de l'environnement. Permet de construire UNE image et de la
# promouvoir telle quelle (staging -> production) sans modifier le code du frontend.
set -eu

ROOT=/usr/share/nginx/html
VITE_PUBLIC_URL="${VITE_PUBLIC_URL:-http://localhost:8080}"

for f in $(grep -rl "__MARVEL_" "$ROOT" 2>/dev/null || true); do
  sed -i "s|__MARVEL_PUBLIC_URL__|$VITE_PUBLIC_URL|g" "$f"
done
echo "marvel-runtime-config: configuration appliquee"
