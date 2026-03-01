-- Script d'initialisation de la base de donnees
-- Systeme de Gestion d'Universite - Burkina Faso

-- Creation de la base
CREATE DATABASE IF NOT EXISTS universite_bf
CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;

USE universite_bf;


-- Table des utilisateurs
CREATE TABLE utilisateurs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    role ENUM('admin', 'enseignant', 'etudiant') NOT NULL,
    actif BOOLEAN DEFAULT TRUE,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    derniere_connexion TIMESTAMP NULL
) ENGINE=InnoDB;


-- Table des filieres
CREATE TABLE filieres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(10) NOT NULL UNIQUE,
    nom VARCHAR(100) NOT NULL,
    departement VARCHAR(100),
    description TEXT,
    actif BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;


-- Table des niveaux (annees d'etude)
CREATE TABLE niveaux (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(10) NOT NULL,
    nom VARCHAR(50) NOT NULL,
    filiere_id INT,
    FOREIGN KEY (filiere_id) REFERENCES filieres(id)
) ENGINE=InnoDB;


-- Table des etudiants
CREATE TABLE etudiants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    matricule VARCHAR(20) NOT NULL UNIQUE,
    nom VARCHAR(50) NOT NULL,
    prenom VARCHAR(50) NOT NULL,
    date_naissance DATE,
    lieu_naissance VARCHAR(100),
    sexe ENUM('M', 'F') NOT NULL,
    telephone VARCHAR(20),
    adresse TEXT,
    filiere_id INT,
    niveau_id INT,
    annee_inscription INT,
    utilisateur_id INT UNIQUE,
    photo_url VARCHAR(255),
    FOREIGN KEY (filiere_id) REFERENCES filieres(id),
    FOREIGN KEY (niveau_id) REFERENCES niveaux(id),
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id)
) ENGINE=InnoDB;


-- Table des enseignants
CREATE TABLE enseignants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    matricule VARCHAR(20) NOT NULL UNIQUE,
    nom VARCHAR(50) NOT NULL,
    prenom VARCHAR(50) NOT NULL,
    date_naissance DATE,
    sexe ENUM('M', 'F') NOT NULL,
    telephone VARCHAR(20),
    email_personnel VARCHAR(100),
    specialite VARCHAR(100),
    grade VARCHAR(50),
    date_recrutement DATE,
    utilisateur_id INT UNIQUE,
    photo_url VARCHAR(255),
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id)
) ENGINE=InnoDB;


-- Table des matieres
CREATE TABLE matieres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    nom VARCHAR(100) NOT NULL,
    credits INT DEFAULT 3,
    coefficient DECIMAL(3,1) DEFAULT 1.0,
    volume_horaire INT,
    filiere_id INT,
    niveau_id INT,
    enseignant_id INT,
    FOREIGN KEY (filiere_id) REFERENCES filieres(id),
    FOREIGN KEY (niveau_id) REFERENCES niveaux(id),
    FOREIGN KEY (enseignant_id) REFERENCES enseignants(id)
) ENGINE=InnoDB;


-- Table des annees academiques
CREATE TABLE annees_academiques (
    id INT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(20) NOT NULL UNIQUE,
    date_debut DATE,
    date_fin DATE,
    active BOOLEAN DEFAULT FALSE
) ENGINE=InnoDB;


-- Table des notes
CREATE TABLE notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    etudiant_id INT NOT NULL,
    matiere_id INT NOT NULL,
    annee_academique_id INT NOT NULL,
    note_cc DECIMAL(4,2),
    note_examen DECIMAL(4,2),
    note_rattrapage DECIMAL(4,2),
    note_finale DECIMAL(4,2),
    mention VARCHAR(20),
    date_saisie TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    saisi_par INT,
    FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
    FOREIGN KEY (matiere_id) REFERENCES matieres(id),
    FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id),
    FOREIGN KEY (saisi_par) REFERENCES utilisateurs(id),
    UNIQUE KEY unique_note (etudiant_id, matiere_id, annee_academique_id)
) ENGINE=InnoDB;


-- Table des types de frais
CREATE TABLE types_frais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    libelle VARCHAR(100) NOT NULL,
    montant DECIMAL(10,2) NOT NULL,
    obligatoire BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;


-- Table des paiements
CREATE TABLE paiements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reference VARCHAR(30) NOT NULL UNIQUE,
    etudiant_id INT NOT NULL,
    type_frais_id INT NOT NULL,
    annee_academique_id INT NOT NULL,
    montant_paye DECIMAL(10,2) NOT NULL,
    date_paiement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    mode_paiement ENUM('especes', 'cheque', 'mobile_money', 'virement') NOT NULL,
    numero_recu VARCHAR(50),
    observations TEXT,
    enregistre_par INT,
    FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
    FOREIGN KEY (type_frais_id) REFERENCES types_frais(id),
    FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id),
    FOREIGN KEY (enregistre_par) REFERENCES utilisateurs(id)
) ENGINE=InnoDB;


-- Table des emplois du temps
CREATE TABLE emplois_du_temps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    matiere_id INT NOT NULL,
    jour_semaine ENUM('lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi') NOT NULL,
    heure_debut TIME NOT NULL,
    heure_fin TIME NOT NULL,
    salle VARCHAR(50),
    type_cours ENUM('CM', 'TD', 'TP') DEFAULT 'CM',
    FOREIGN KEY (matiere_id) REFERENCES matieres(id)
) ENGINE=InnoDB;


-- Table des reclamations
CREATE TABLE reclamations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    etudiant_id INT NOT NULL,
    note_id INT NOT NULL,
    motif TEXT NOT NULL,
    statut ENUM('en_attente', 'en_cours', 'acceptee', 'rejetee') DEFAULT 'en_attente',
    reponse TEXT,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_traitement TIMESTAMP NULL,
    traite_par INT,
    FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
    FOREIGN KEY (note_id) REFERENCES notes(id),
    FOREIGN KEY (traite_par) REFERENCES utilisateurs(id)
) ENGINE=InnoDB;


-- Table d'audit pour la securite (IAM)
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id INT,
    action VARCHAR(50) NOT NULL,
    ressource VARCHAR(100),
    ip_address VARCHAR(45),
    details JSON,
    date_action TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_utilisateur (utilisateur_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_date (date_action),
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE SET NULL
) ENGINE=InnoDB;


-- Insertion des donnees de base

-- Annee academique
INSERT INTO annees_academiques (libelle, date_debut, date_fin, active) VALUES
('2025-2026', '2025-10-01', '2026-07-31', TRUE),
('2024-2025', '2024-10-01', '2025-07-31', FALSE);

-- Filieres
INSERT INTO filieres (code, nom, departement) VALUES
('INFO', 'Informatique', 'Sciences et Technologies'),
('GESTION', 'Gestion des Entreprises', 'Sciences Economiques'),
('DROIT', 'Droit Prive', 'Droit et Science Politique'),
('LETTRES', 'Lettres Modernes', 'Lettres et Sciences Humaines');

-- Niveaux
INSERT INTO niveaux (code, nom, filiere_id) VALUES
('L1', 'Licence 1', 1),
('L2', 'Licence 2', 1),
('L3', 'Licence 3', 1),
('M1', 'Master 1', 1),
('M2', 'Master 2', 1),
('L1', 'Licence 1', 2),
('L2', 'Licence 2', 2),
('L3', 'Licence 3', 2);

-- Types de frais
INSERT INTO types_frais (code, libelle, montant, obligatoire) VALUES
('INSC', 'Frais d inscription', 25000.00, TRUE),
('SCOL', 'Frais de scolarite', 150000.00, TRUE),
('EXAM', 'Frais d examen', 15000.00, TRUE),
('BIBLIO', 'Carte bibliotheque', 5000.00, FALSE);

-- Utilisateurs par defaut (mots de passe hashes avec bcrypt)
INSERT INTO utilisateurs (email, mot_de_passe, role) VALUES
('admin@universite.bf', '$2b$10$X5N3E.6ZPXm8CtVm9qI8CeXPd2GsYIp6YwJVLXyKQgFT1RcY3GDKS', 'admin'),
('prof@universite.bf', '$2b$10$X5N3E.6ZPXm8CtVm9qI8CeXPd2GsYIp6YwJVLXyKQgFT1RcY3GDKS', 'enseignant'),
('etudiant@universite.bf', '$2b$10$X5N3E.6ZPXm8CtVm9qI8CeXPd2GsYIp6YwJVLXyKQgFT1RcY3GDKS', 'etudiant');

-- Enseignant exemple
INSERT INTO enseignants (matricule, nom, prenom, sexe, telephone, specialite, grade, utilisateur_id) VALUES
('ENS001', 'OUEDRAOGO', 'Moussa', 'M', '+22670123456', 'Informatique', 'Maitre de Conferences', 2);

-- Etudiant exemple
INSERT INTO etudiants (matricule, nom, prenom, date_naissance, lieu_naissance, sexe, telephone, filiere_id, niveau_id, annee_inscription, utilisateur_id) VALUES
('ETU2025001', 'KABORE', 'Aminata', '2003-05-15', 'Ouagadougou', 'F', '+22676543210', 1, 1, 2025, 3);

-- Matieres
INSERT INTO matieres (code, nom, credits, coefficient, volume_horaire, filiere_id, niveau_id, enseignant_id) VALUES
('INF101', 'Algorithmique', 4, 2.0, 60, 1, 1, 1),
('INF102', 'Programmation C', 4, 2.0, 60, 1, 1, 1),
('INF103', 'Architecture des Ordinateurs', 3, 1.5, 45, 1, 1, 1),
('INF104', 'Mathematiques pour Informatique', 3, 1.5, 45, 1, 1, 1),
('INF201', 'Base de Donnees', 4, 2.0, 60, 1, 2, 1),
('INF202', 'Programmation Orientee Objet', 4, 2.0, 60, 1, 2, 1);


-- Index pour optimisation des requetes
CREATE INDEX idx_etudiants_filiere ON etudiants(filiere_id);
CREATE INDEX idx_etudiants_niveau ON etudiants(niveau_id);
CREATE INDEX idx_notes_etudiant ON notes(etudiant_id);
CREATE INDEX idx_notes_matiere ON notes(matiere_id);
CREATE INDEX idx_paiements_etudiant ON paiements(etudiant_id);
CREATE INDEX idx_paiements_date ON paiements(date_paiement);
