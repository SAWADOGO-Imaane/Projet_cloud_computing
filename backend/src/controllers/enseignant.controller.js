// Controller de gestion des enseignants
// CRUD et fonctions associees

const { query } = require('../config/database');
const bcrypt = require('bcryptjs');


// Obtenir tous les enseignants
async function getTous(req, res) {
    try {
        const enseignants = await query(
            `SELECT e.*, u.email
            FROM enseignants e
            LEFT JOIN utilisateurs u ON e.utilisateur_id = u.id
            ORDER BY e.nom, e.prenom`
        );

        res.json({
            success: true,
            data: enseignants
        });

    } catch (error) {
        console.error('Erreur getTous enseignants:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des enseignants'
        });
    }
}


// Obtenir un enseignant par ID
async function getParId(req, res) {
    try {
        const { id } = req.params;

        const enseignants = await query(
            `SELECT e.*, u.email
            FROM enseignants e
            LEFT JOIN utilisateurs u ON e.utilisateur_id = u.id
            WHERE e.id = ?`,
            [id]
        );

        if (enseignants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Enseignant non trouve'
            });
        }

        res.json({
            success: true,
            data: enseignants[0]
        });

    } catch (error) {
        console.error('Erreur getParId enseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation'
        });
    }
}


// Creer un nouvel enseignant
async function creer(req, res) {
    try {
        const {
            matricule, nom, prenom, date_naissance, sexe,
            telephone, email_personnel, specialite, grade,
            date_recrutement, email
        } = req.body;

        // Validation
        if (!matricule || !nom || !prenom || !sexe) {
            return res.status(400).json({
                success: false,
                message: 'Matricule, nom, prenom et sexe sont requis'
            });
        }

        // Verification du matricule
        const existant = await query(
            'SELECT id FROM enseignants WHERE matricule = ?',
            [matricule]
        );

        if (existant.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Ce matricule existe deja'
            });
        }

        // Creation du compte utilisateur
        let utilisateur_id = null;
        if (email) {
            // Vérifier si l'email existe déjà
            const emailExistant = await query(
                'SELECT id FROM utilisateurs WHERE email = ?',
                [email]
            );
            if (emailExistant.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Cet email est deja utilise'
                });
            }
            const motDePasseHash = await bcrypt.hash('Prof123', 10);
            const utilisateur = await query(
                'INSERT INTO utilisateurs (email, mot_de_passe, role) VALUES (?, ?, ?)',
                [email, motDePasseHash, 'enseignant']
            );
            utilisateur_id = utilisateur.insertId;
        }

        // Insertion de l'enseignant (convertir undefined en null)
        const result = await query(
            `INSERT INTO enseignants 
            (matricule, nom, prenom, date_naissance, sexe, telephone,
            email_personnel, specialite, grade, date_recrutement, utilisateur_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                matricule, 
                nom, 
                prenom, 
                date_naissance || null, 
                sexe, 
                telephone || null,
                email_personnel || null, 
                specialite || null, 
                grade || null, 
                date_recrutement || null, 
                utilisateur_id
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Enseignant cree avec succes',
            data: {
                id: result.insertId,
                matricule,
                nom,
                prenom
            }
        });

    } catch (error) {
        console.error('Erreur creer enseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la creation'
        });
    }
}


// Modifier un enseignant
async function modifier(req, res) {
    try {
        const { id } = req.params;
        const {
            nom, prenom, date_naissance, sexe, telephone,
            email_personnel, specialite, grade
        } = req.body;

        const existant = await query('SELECT id FROM enseignants WHERE id = ?', [id]);

        if (existant.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Enseignant non trouve'
            });
        }

        await query(
            `UPDATE enseignants SET
            nom = COALESCE(?, nom),
            prenom = COALESCE(?, prenom),
            date_naissance = COALESCE(?, date_naissance),
            sexe = COALESCE(?, sexe),
            telephone = COALESCE(?, telephone),
            email_personnel = COALESCE(?, email_personnel),
            specialite = COALESCE(?, specialite),
            grade = COALESCE(?, grade)
            WHERE id = ?`,
            [nom, prenom, date_naissance, sexe, telephone,
            email_personnel, specialite, grade, id]
        );

        res.json({
            success: true,
            message: 'Enseignant modifie avec succes'
        });

    } catch (error) {
        console.error('Erreur modifier enseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la modification'
        });
    }
}


// Supprimer un enseignant
async function supprimer(req, res) {
    try {
        const { id } = req.params;

        const enseignant = await query(
            'SELECT utilisateur_id FROM enseignants WHERE id = ?',
            [id]
        );

        if (enseignant.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Enseignant non trouve'
            });
        }

        // Retirer l'enseignant des matieres
        await query('UPDATE matieres SET enseignant_id = NULL WHERE enseignant_id = ?', [id]);

        // Suppression
        await query('DELETE FROM enseignants WHERE id = ?', [id]);

        // Desactivation du compte
        if (enseignant[0].utilisateur_id) {
            await query(
                'UPDATE utilisateurs SET actif = FALSE WHERE id = ?',
                [enseignant[0].utilisateur_id]
            );
        }

        res.json({
            success: true,
            message: 'Enseignant supprime avec succes'
        });

    } catch (error) {
        console.error('Erreur supprimer enseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la suppression'
        });
    }
}


// Obtenir les matieres d'un enseignant
async function getMatieres(req, res) {
    try {
        const { id } = req.params;

        const matieres = await query(
            `SELECT m.*, f.nom as filiere_nom, n.nom as niveau_nom
            FROM matieres m
            LEFT JOIN filieres f ON m.filiere_id = f.id
            LEFT JOIN niveaux n ON m.niveau_id = n.id
            WHERE m.enseignant_id = ?
            ORDER BY f.nom, n.nom, m.nom`,
            [id]
        );

        res.json({
            success: true,
            data: matieres
        });

    } catch (error) {
        console.error('Erreur getMatieres enseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des matieres'
        });
    }
}


module.exports = {
    getTous,
    getParId,
    creer,
    modifier,
    supprimer,
    getMatieres
};
