# Guide de Deploiement Google Cloud Platform

## Systeme de Gestion Universitaire - Burkina Faso


## 1. Architecture Cloud

### 1.1 Services GCP utilises

| Service | Usage | Justification |
|---------|-------|---------------|
| Cloud Run | Hebergement containers | Serverless, paiement a l'usage |
| Cloud SQL | Base de donnees MySQL | Service gere, sauvegardes auto |
| Artifact Registry | Stockage images Docker | Registre prive GCP |
| Cloud Load Balancing | Repartition charge | Haute disponibilite |
| Cloud CDN | Cache statique | Performance zones distantes |


### 1.2 Schema d'architecture

```
                    Internet
                        |
                [Cloud Load Balancer]
                        |
                   [Cloud CDN]
                        |
        +---------------+---------------+
        |                               |
   [Cloud Run]                    [Cloud Run]
   (Frontend)                     (Backend)
        |                               |
        +---------------+---------------+
                        |
                   [Cloud SQL]
                    (MySQL 8.0)
```



## 2. Prerequis

### 2.1 Installation Google Cloud SDK

```bash
# Telecharger et installer gcloud SDK
# https://cloud.google.com/sdk/docs/install

# Initialiser
gcloud init

# Se connecter
gcloud auth login
```


### 2.2 Configuration du projet

```bash
# Creer un nouveau projet
gcloud projects create universite-bf-2026

# Definir le projet actif
gcloud config set project universite-bf-2026

# Activer les APIs necessaires
gcloud services enable \
    run.googleapis.com \
    sqladmin.googleapis.com \
    artifactregistry.googleapis.com \
    cloudbuild.googleapis.com
```



## 3. Deploiement de la base de donnees

### 3.1 Creer l'instance Cloud SQL

```bash
# Creer une instance MySQL
gcloud sql instances create universite-db \
    --database-version=MYSQL_8_0 \
    --tier=db-f1-micro \
    --region=europe-west1 \
    --storage-type=SSD \
    --storage-size=10GB \
    --storage-auto-increase

# Definir le mot de passe root
gcloud sql users set-password root \
    --host=% \
    --instance=universite-db \
    --password=VotreMotDePasseSecurise
```


### 3.2 Creer la base et l'utilisateur

```bash
# Se connecter a l'instance
gcloud sql connect universite-db --user=root

# Dans le shell MySQL
CREATE DATABASE universite_bf;
CREATE USER 'univ_user'@'%' IDENTIFIED BY 'UnivPass2026';
GRANT ALL PRIVILEGES ON universite_bf.* TO 'univ_user'@'%';
FLUSH PRIVILEGES;
```


### 3.3 Importer le schema

```bash
# Importer le fichier SQL
gcloud sql import sql universite-db gs://votre-bucket/init.sql \
    --database=universite_bf
```



## 4. Deploiement des conteneurs

### 4.1 Creer le registre Artifact Registry

```bash
gcloud artifacts repositories create universite-repo \
    --repository-format=docker \
    --location=europe-west1 \
    --description="Images Docker Universite"
```


### 4.2 Build et push des images

```bash
# Configurer Docker pour Artifact Registry
gcloud auth configure-docker europe-west1-docker.pkg.dev

# Build backend
cd backend
docker build -t europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v1 .
docker push europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v1

# Build frontend
cd ../frontend
docker build -t europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/frontend:v1 .
docker push europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/frontend:v1
```


### 4.3 Deployer sur Cloud Run

```bash
# Deployer le backend
gcloud run deploy universite-backend \
    --image=europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v1 \
    --platform=managed \
    --region=europe-west1 \
    --memory=256Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=3 \
    --port=3001 \
    --allow-unauthenticated \
    --add-cloudsql-instances=universite-bf-2026:europe-west1:universite-db \
    --set-env-vars="DB_HOST=/cloudsql/universite-bf-2026:europe-west1:universite-db,DB_USER=univ_user,DB_PASSWORD=UnivPass2026,DB_NAME=universite_bf,JWT_SECRET=VotreSecretJWT"

# Deployer le frontend
gcloud run deploy universite-frontend \
    --image=europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/frontend:v1 \
    --platform=managed \
    --region=europe-west1 \
    --memory=256Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=3 \
    --port=3000 \
    --allow-unauthenticated \
    --set-env-vars="REACT_APP_API_URL=https://universite-backend-xxxxxx.run.app/api"
```



## 5. Configuration du domaine personnalise

### 5.1 Mapper un domaine

```bash
# Verifier le domaine
gcloud domains verify universite.bf

# Mapper le domaine au service
gcloud run domain-mappings create \
    --service=universite-frontend \
    --domain=gestion.universite.bf \
    --region=europe-west1
```


### 5.2 Configurer les DNS

Ajouter les enregistrements DNS fournis par Google:
- Type: CNAME ou A
- Cible: ghs.googlehosted.com



## 6. Optimisation des couts

### 6.1 Estimation mensuelle

| Service | Configuration | Cout estime |
|---------|--------------|-------------|
| Cloud Run Backend | 256Mi, 0-3 instances | ~5-15 USD |
| Cloud Run Frontend | 256Mi, 0-3 instances | ~5-10 USD |
| Cloud SQL | db-f1-micro, 10GB | ~10-15 USD |
| Artifact Registry | 1 GB | ~0.10 USD |
| **Total** | | **~20-40 USD/mois** |


### 6.2 Strategies d'optimisation

1. **Scale to zero**: min-instances=0 pour reduire les couts hors utilisation

2. **Cloud SQL petit tier**: db-f1-micro suffisant pour petites charges

3. **Region Europe**: europe-west1 moins cher que us-central1

4. **Cache CDN**: Reduire les appels backend avec mise en cache


### 6.3 Alertes de facturation

```bash
# Creer un budget
gcloud billing budgets create \
    --billing-account=VOTRE_COMPTE \
    --display-name="Budget Universite" \
    --budget-amount=50USD \
    --threshold-rule=percent=80 \
    --threshold-rule=percent=100
```



## 7. Commandes utiles

### 7.1 Mise a jour du deploiement

```bash
# Rebuild et redeploy
docker build -t europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v2 .
docker push europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v2

gcloud run deploy universite-backend \
    --image=europe-west1-docker.pkg.dev/universite-bf-2026/universite-repo/backend:v2
```


### 7.2 Rollback

```bash
# Revenir a une version precedente
gcloud run services update-traffic universite-backend \
    --to-revisions=universite-backend-00001-abc=100
```


### 7.3 Logs et monitoring

```bash
# Voir les logs
gcloud run services logs read universite-backend --region=europe-west1

# Metriques
gcloud monitoring dashboards list
```



## 8. Tests locaux avant deploiement

```bash
# Tester avec Docker Compose localement
docker-compose up --build

# Verifier la sante des services
curl http://localhost/api/health

# Tester la connexion BDD
docker exec -it univ_mysql mysql -u univ_user -p universite_bf
```



## 9. Checklist de deploiement

- [ ] Projet GCP cree et configure
- [ ] APIs activees
- [ ] Cloud SQL provisionne et initialise
- [ ] Images Docker buildees et pushees
- [ ] Services Cloud Run deployes
- [ ] Variables d'environnement configurees
- [ ] Domaine personnalise mappe (optionnel)
- [ ] Alertes de facturation configurees
- [ ] Tests de fonctionnement valides
