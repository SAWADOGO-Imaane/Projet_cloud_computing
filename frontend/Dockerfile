# Dockerfile Frontend - React
# Build multi-etapes pour optimisation

# Etape de build
FROM node:18-alpine as build

WORKDIR /app

# Copier les fichiers de dependances
COPY package*.json ./

# Installation des dependances
RUN npm install

# Copier le code source
COPY . .

# Build de production
RUN npm run build

# Etape de production avec Nginx
FROM nginx:alpine

# Copier les fichiers build
COPY --from=build /app/build /usr/share/nginx/html

# Copier la configuration nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Exposition du port
EXPOSE 3000

# Commande de demarrage
CMD ["nginx", "-g", "daemon off;"]
