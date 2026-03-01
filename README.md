# Systeme de Gestion d'Universite - Burkina Faso

## Projet Cloud Computing - Option 1

Application web de gestion universitaire deployee avec Docker,
concue pour une universite au Burkina Faso avec optimisation
pour faible bande passante et budget limite.


## Fonctionnalites

- Gestion des etudiants (inscription, profils, parcours)
- Gestion des enseignants (affectations, emplois du temps)
- Gestion des notes (saisie, consultation, bulletins)
- Paiement des frais de scolarite
- Tableau de bord administrateur


## Technologies

| Composant      | Technologie          |
|----------------|----------------------|
| Frontend       | React 18             |
| Backend        | Node.js + Express    |
| Base de donnees| MySQL 8.0            |
| Serveur Web    | NGINX                |
| Conteneurs     | Docker               |
| Cloud          | AWS   |


## Structure du projet

```
Projet Cloud Computing/
|-- docker-compose.yml          # Orchestration des conteneurs
|-- backend/                    # API Node.js
|   |-- src/
|   |   |-- controllers/        # Logique metier
|   |   |-- routes/             # Routes API
|   |   |-- models/             # Modeles de donnees
|   |   |-- middleware/         # Authentification
|   |-- package.json
|   |-- Dockerfile
|
|-- frontend/                   # Application React
|   |-- src/
|   |   |-- components/         # Composants React
|   |   |-- pages/              # Pages de l'application
|   |   |-- services/           # Appels API
|   |-- package.json
|   |-- Dockerfile
|
|-- nginx/                      # Configuration serveur web
|   |-- nginx.conf
|
|-- mysql/                      # Scripts base de donnees
|   |-- init.sql
|
|-- documentation/              # Documentation projet
```


## Demarrage rapide

1. Prerequis : Docker Desktop installe et demarre

2. Lancer l'application :
   docker-compose up --build -d

3. Attendre 2-3 minutes pour l'initialisation

4. Acceder aux services :
   - Application : http://localhost
   - API : http://localhost/api
   - PHPMyAdmin : http://localhost:8081


## Identifiants par defaut

Application (SSO via Nextcloud) :
- Admin : admin_univ / AdminUniv2026!
- Enseignant : prof_univ / ProfUniv2026!
- Etudiant : etudiant_univ / EtudUniv2026!

Gestion des utilisateurs : http://localhost:8082 (Nextcloud)

Base de donnees :
- Serveur : mysql
- Base : universite_bf
- Utilisateur : univ_user
- Mot de passe : UnivPass2026


## Commandes utiles

Demarrer : docker-compose up -d
Arreter : docker-compose down
Logs : docker-compose logs -f
Reconstruire : docker-compose up --build -d


## Auteurs

Groupe Cloud Computing - 2026
