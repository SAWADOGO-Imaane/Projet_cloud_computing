# Guide de Securite et IAM

## Systeme de Gestion Universitaire - Burkina Faso


## 1. Securite de l'application

### 1.1 Authentification JWT

L'application utilise JSON Web Tokens (JWT) pour l'authentification:

- Token genere lors de la connexion
- Duree de validite: 24 heures
- Stockage cote client (localStorage)
- Verification a chaque requete API

Configuration dans le backend:
```javascript
// Middleware d'authentification
const JWT_SECRET = process.env.JWT_SECRET;
const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
```


### 1.2 Hashage des mots de passe

Les mots de passe sont hashes avec bcrypt:

- Algorithme: bcrypt
- Rounds de salage: 10
- Mots de passe jamais stockes en clair

```javascript
const hash = await bcrypt.hash(motDePasse, 10);
```


### 1.3 Protection des routes API

Trois niveaux d'acces:

| Role | Acces |
|------|-------|
| admin | Toutes les fonctionnalites |
| enseignant | Gestion notes, consultation etudiants |
| etudiant | Consultation propres donnees |

Middleware de verification:
```javascript
function estAdmin(req, res, next) {
    if (req.utilisateur.role !== 'admin') {
        return res.status(403).json({ message: 'Acces refuse' });
    }
    next();
}
```


### 1.4 Protection contre les attaques

- Rate limiting: 100 requetes / 15 minutes par IP
- Helmet.js: En-tetes HTTP securises
- CORS: Origines autorisees uniquement
- Validation des entrees: express-validator



## 2. Securite Docker

### 2.1 Bonnes pratiques

- Images officielles uniquement (node:alpine, nginx:alpine)
- Utilisateur non-root dans les conteneurs
- Variables sensibles dans fichier .env
- Ne pas exposer les ports inutiles


### 2.2 Reseau Docker

- Reseau bridge isole (univ_network)
- Communications internes entre services
- Seul NGINX expose publiquement



## 3. Configuration IAM sur Google Cloud

### 3.1 Comptes de service recommandes

Creer des comptes de service dedies:

1. **compte-deploiement**
   - Roles: Cloud Run Admin, Artifact Registry Writer
   - Utilisation: CI/CD et deploiement

2. **compte-application**
   - Roles: Cloud SQL Client
   - Utilisation: Connexion a la base de donnees

3. **compte-monitoring**
   - Roles: Monitoring Viewer, Logging Viewer
   - Utilisation: Surveillance et logs


### 3.2 Commandes gcloud

```bash
# Creer un compte de service
gcloud iam service-accounts create compte-deploiement \
    --display-name="Compte Deploiement"

# Attribuer un role
gcloud projects add-iam-policy-binding PROJET_ID \
    --member="serviceAccount:compte-deploiement@PROJET_ID.iam.gserviceaccount.com" \
    --role="roles/run.admin"

# Generer une cle JSON
gcloud iam service-accounts keys create cle.json \
    --iam-account=compte-deploiement@PROJET_ID.iam.gserviceaccount.com
```


### 3.3 Principe du moindre privilege

Ne donner que les permissions necessaires:

| Utilisateur | Permissions |
|-------------|-------------|
| Developpeur | Viewer sur Run, Editor sur Artifact |
| Operateur | Admin sur Run et Cloud SQL |
| Auditeur | Viewer uniquement |



## 4. Chiffrement des donnees

### 4.1 Donnees en transit

- HTTPS obligatoire en production
- Certificat SSL/TLS (Let's Encrypt recommande)
- Configuration NGINX avec SSL


### 4.2 Donnees au repos

Cloud SQL avec chiffrement:
```bash
# Chiffrement automatique active par defaut sur Cloud SQL
gcloud sql instances create universite-db \
    --database-version=MYSQL_8_0 \
    --storage-type=SSD \
    --storage-auto-increase
```

Options supplementaires:
- Cle de chiffrement geree par le client (CMEK)
- Cloud KMS pour gestion des cles


### 4.3 Sauvegardes chiffrees

```bash
# Activer les sauvegardes automatiques
gcloud sql instances patch universite-db \
    --backup-start-time=02:00 \
    --enable-point-in-time-recovery
```



## 5. Audit et journalisation

### 5.1 Logs d'acces

L'application enregistre:
- Connexions reussies et echouees
- Operations sensibles (creation, suppression)
- Erreurs et exceptions

### 5.2 Cloud Logging

Activer Cloud Logging pour centraliser les logs:

```bash
# Voir les logs Cloud Run
gcloud logging read "resource.type=cloud_run_revision"
```


### 5.3 Alertes de securite

Configurer des alertes pour:
- Tentatives de connexion echouees repetees
- Acces non autorises
- Modifications de configuration IAM



## 6. Recommandations

### 6.1 En developpement

- Ne jamais committer le fichier .env
- Utiliser des mots de passe forts pour les tests
- Limiter l'acces aux environnements de dev

### 6.2 En production

- Activer l'authentification a deux facteurs (2FA)
- Rotation reguliere des secrets
- Audits de securite periodiques
- Plan de reponse aux incidents



## 7. Checklist de securite

Avant le deploiement en production:

- [ ] Mots de passe par defaut changes
- [ ] Variables d'environnement securisees
- [ ] HTTPS configure
- [ ] Rate limiting active
- [ ] Logs centralises
- [ ] Sauvegardes configurees
- [ ] IAM configure avec moindre privilege
- [ ] Tests de securite effectues
