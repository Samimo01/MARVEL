# ==========================================
# Etape 1 : Construction de l'application
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Installation reproductible des dependances
COPY package*.json ./
RUN npm ci

# Copie du code source
COPY . .

# URLs utilisées lors de la validation de session et des redirections.
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
# Valeur fictive remplacée au démarrage du conteneur (voir docker/40-marvel-runtime-config.sh)
ARG VITE_PUBLIC_URL="__MARVEL_PUBLIC_URL__"
ENV VITE_PUBLIC_URL=$VITE_PUBLIC_URL

# Compilation React / TypeScript / Vite
RUN npm run build

# ==========================================
# Etape 2 : Serveur web Nginx
# ==========================================
FROM nginx:alpine AS production

# Suppression de la configuration Nginx par defaut
RUN rm /etc/nginx/conf.d/default.conf

# Configuration personnalisee
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Fichiers compiles
COPY --from=builder /app/dist /usr/share/nginx/html

# Configuration appliquée au démarrage (image promouvable : une seule construction)
COPY docker/40-marvel-runtime-config.sh /docker-entrypoint.d/40-marvel-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-marvel-runtime-config.sh

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
