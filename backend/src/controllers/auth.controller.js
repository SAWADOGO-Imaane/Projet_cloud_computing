// Controller d'authentification
// Gestion de la connexion et des sessions via Nextcloud SSO

const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { genererToken } = require('../middleware/auth.middleware');
const { logAudit } = require('../middleware/iam.middleware');
const { authentifierNextcloud, creerUtilisateurNextcloud, ajouterAuGroupe } = require('../services/nextcloud.service');

// Credentials admin Nextcloud pour la creation d'utilisateurs
const NEXTCLOUD_ADMIN_CREDENTIALS = Buffer.from('nextcloud:NextcloudAdmin2026!').toString('base64');


// Connexion utilisateur via Nextcloud SSO
async function connexion(req, res) {
    try {
        const { email, mot_de_passe } = req.body;
        const ip = req.ip || req.connection.remoteAddress;

        // Validation des champs
        if (!email || !mot_de_passe) {
            return res.status(400).json({
                success: false,
                message: 'Identifiant et mot de passe requis'
            });
        }

        // Authentification via Nextcloud
        const authResult = await authentifierNextcloud(email, mot_de_passe);

        if (!authResult.success) {
            // Log tentative echouee
            logAudit(null, 'CONNEXION_ECHOUEE', 'auth', ip, { 
                identifiant: email, 
                raison: authResult.message 
            });
            return res.status(401).json({
                success: false,
                message: authResult.message || 'Identifiant ou mot de passe incorrect'
            });
        }

        const utilisateurNextcloud = authResult.utilisateur;

        // Verifier si l'utilisateur existe en local, sinon le creer
        let utilisateurs = await query(
            'SELECT * FROM utilisateurs WHERE email = ?',
            [utilisateurNextcloud.email]
        );

        let utilisateur;

        if (utilisateurs.length === 0) {
            // Creer l'utilisateur en local (sync depuis Nextcloud)
            const result = await query(
                `INSERT INTO utilisateurs (email, mot_de_passe, role, actif, date_creation)
                VALUES (?, 'NEXTCLOUD_SSO', ?, TRUE, NOW())`,
                [utilisateurNextcloud.email, utilisateurNextcloud.role]
            );
            
            utilisateur = {
                id: result.insertId,
                email: utilisateurNextcloud.email,
                role: utilisateurNextcloud.role
            };

            logAudit(utilisateur.id, 'UTILISATEUR_SYNC_NEXTCLOUD', 'auth', ip, {
                nextcloud_id: utilisateurNextcloud.nextcloud_id,
                role: utilisateurNextcloud.role
            });
        } else {
            utilisateur = utilisateurs[0];
            
            // Mettre a jour le role si different dans Nextcloud
            if (utilisateur.role !== utilisateurNextcloud.role) {
                await query(
                    'UPDATE utilisateurs SET role = ? WHERE id = ?',
                    [utilisateurNextcloud.role, utilisateur.id]
                );
                utilisateur.role = utilisateurNextcloud.role;
            }
        }

        // Mise a jour de la derniere connexion
        await query(
            'UPDATE utilisateurs SET derniere_connexion = NOW() WHERE id = ?',
            [utilisateur.id]
        );

        // Log connexion reussie
        logAudit(utilisateur.id, 'CONNEXION_REUSSIE', 'auth', ip, { 
            email: utilisateur.email, 
            role: utilisateur.role,
            groupes_nextcloud: utilisateurNextcloud.groupes
        });

        // Generation du token
        const token = genererToken({
            id: utilisateur.id,
            email: utilisateur.email,
            role: utilisateur.role,
            nextcloud_id: utilisateurNextcloud.nextcloud_id
        });

        // Recuperation des informations complementaires
        let infoComplementaire = null;

        if (utilisateur.role === 'etudiant') {
            const etudiants = await query(
                `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom
                FROM etudiants e
                LEFT JOIN filieres f ON e.filiere_id = f.id
                LEFT JOIN niveaux n ON e.niveau_id = n.id
                WHERE e.utilisateur_id = ?`,
                [utilisateur.id]
            );
            if (etudiants.length > 0) {
                infoComplementaire = etudiants[0];
            }
        } else if (utilisateur.role === 'enseignant') {
            const enseignants = await query(
                'SELECT * FROM enseignants WHERE utilisateur_id = ?',
                [utilisateur.id]
            );
            if (enseignants.length > 0) {
                infoComplementaire = enseignants[0];
            }
        }

        res.json({
            success: true,
            message: 'Connexion reussie',
            data: {
                token,
                utilisateur: {
                    id: utilisateur.id,
                    email: utilisateur.email,
                    role: utilisateur.role,
                    nom_complet: utilisateurNextcloud.nom_complet,
                    nextcloud_id: utilisateurNextcloud.nextcloud_id
                },
                profil: infoComplementaire
            }
        });

    } catch (error) {
        console.error('Erreur connexion:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la connexion'
        });
    }
}


// Inscription d'un nouvel utilisateur (admin seulement)
// Cree l'utilisateur dans Nextcloud ET dans la base locale
async function inscription(req, res) {
    try {
        // Verification que l'utilisateur est admin
        if (req.utilisateur.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Seul un administrateur peut creer des comptes'
            });
        }

        const { email, mot_de_passe, role, nom_complet } = req.body;

        // Validation
        if (!email || !mot_de_passe || !role) {
            return res.status(400).json({
                success: false,
                message: 'Email, mot de passe et role requis'
            });
        }

        // Valider le mot de passe (Nextcloud exige 10+ caracteres)
        if (mot_de_passe.length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Le mot de passe doit contenir au moins 10 caracteres'
            });
        }

        // Verification que l'email n'existe pas deja
        const existant = await query(
            'SELECT id FROM utilisateurs WHERE email = ?',
            [email]
        );

        if (existant.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cet email est deja utilise'
            });
        }

        // Generer un identifiant Nextcloud depuis l'email
        const nextcloudId = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_');

        // Mapper le role vers le groupe Nextcloud
        const groupeNextcloud = role; // admin, enseignant, ou etudiant

        // Creer l'utilisateur dans Nextcloud
        const resultNextcloud = await creerUtilisateurNextcloud(
            nextcloudId, 
            mot_de_passe, 
            groupeNextcloud, 
            NEXTCLOUD_ADMIN_CREDENTIALS
        );

        if (!resultNextcloud.success) {
            return res.status(400).json({
                success: false,
                message: `Erreur Nextcloud: ${resultNextcloud.message || 'Creation impossible'}`
            });
        }

        // Insertion dans la base locale
        const result = await query(
            'INSERT INTO utilisateurs (email, mot_de_passe, role) VALUES (?, ?, ?)',
            [email, 'NEXTCLOUD_SSO', role]
        );

        const ip = req.ip || req.connection.remoteAddress;
        logAudit(req.utilisateur.id, 'CREATION_UTILISATEUR', 'auth', ip, {
            nouveau_user_id: result.insertId,
            email,
            role,
            nextcloud_id: nextcloudId
        });

        res.status(201).json({
            success: true,
            message: 'Utilisateur cree avec succes dans Nextcloud et l\'application',
            data: {
                id: result.insertId,
                email,
                role,
                nextcloud_id: nextcloudId
            }
        });

    } catch (error) {
        console.error('Erreur inscription:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de l inscription'
        });
    }
}


// Obtenir le profil de l'utilisateur connecte
async function getProfil(req, res) {
    try {
        const utilisateurs = await query(
            'SELECT id, email, role, date_creation, derniere_connexion FROM utilisateurs WHERE id = ?',
            [req.utilisateur.id]
        );

        if (utilisateurs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouve'
            });
        }

        const utilisateur = utilisateurs[0];
        let profil = null;

        // Recuperation du profil selon le role
        if (utilisateur.role === 'etudiant') {
            const etudiants = await query(
                `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom
                FROM etudiants e
                LEFT JOIN filieres f ON e.filiere_id = f.id
                LEFT JOIN niveaux n ON e.niveau_id = n.id
                WHERE e.utilisateur_id = ?`,
                [utilisateur.id]
            );
            profil = etudiants[0] || null;

        } else if (utilisateur.role === 'enseignant') {
            const enseignants = await query(
                'SELECT * FROM enseignants WHERE utilisateur_id = ?',
                [utilisateur.id]
            );
            profil = enseignants[0] || null;
        }

        res.json({
            success: true,
            data: {
                utilisateur,
                profil
            }
        });

    } catch (error) {
        console.error('Erreur getProfil:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation du profil'
        });
    }
}


// Changer le mot de passe
async function changerMotDePasse(req, res) {
    try {
        const { ancien_mot_de_passe, nouveau_mot_de_passe } = req.body;

        if (!ancien_mot_de_passe || !nouveau_mot_de_passe) {
            return res.status(400).json({
                success: false,
                message: 'Ancien et nouveau mot de passe requis'
            });
        }

        // Verification de l'ancien mot de passe
        const utilisateurs = await query(
            'SELECT mot_de_passe FROM utilisateurs WHERE id = ?',
            [req.utilisateur.id]
        );

        const valide = await bcrypt.compare(ancien_mot_de_passe, utilisateurs[0].mot_de_passe);

        if (!valide) {
            return res.status(400).json({
                success: false,
                message: 'Ancien mot de passe incorrect'
            });
        }

        // Hashage et mise a jour
        const nouveauHash = await bcrypt.hash(nouveau_mot_de_passe, 10);

        await query(
            'UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?',
            [nouveauHash, req.utilisateur.id]
        );

        res.json({
            success: true,
            message: 'Mot de passe modifie avec succes'
        });

    } catch (error) {
        console.error('Erreur changerMotDePasse:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors du changement de mot de passe'
        });
    }
}


// Deconnexion
async function deconnexion(req, res) {
    // Avec JWT, la deconnexion est geree cote client
    // en supprimant le token du stockage local
    res.json({
        success: true,
        message: 'Deconnexion reussie'
    });
}


module.exports = {
    connexion,
    inscription,
    getProfil,
    changerMotDePasse,
    deconnexion
};
