# Dockerfile Backend - Node.js API
# Image optimisee pour production

FROM node:18-alpine

# Repertoire de travail
WORKDIR /app

# Copier les fichiers de dependances
COPY package*.json ./

# Installation des dependances
RUN npm install --production

# Copier le code source
COPY . .

# Exposition du port
EXPOSE 3001

# Utilisateur non-root pour securite
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001
USER nodeuser

# Commande de demarrage
CMD ["npm", "start"]
