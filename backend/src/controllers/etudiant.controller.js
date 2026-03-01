// Controller de gestion des etudiants
// CRUD et fonctions associees

const { query } = require('../config/database');
const bcrypt = require('bcryptjs');


// Obtenir tous les etudiants (filtre par enseignant si role enseignant)
async function getTous(req, res) {
    try {
        const page = parseInt(req.query.page) || 1;
        const limite = parseInt(req.query.limite) || 20;
        const offset = (page - 1) * limite;
        const utilisateur = req.utilisateur;

        let etudiants;
        let totalResult;

        if (utilisateur.role === 'admin') {
            // Admin voit tous les etudiants
            etudiants = await query(
                `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom
                FROM etudiants e
                LEFT JOIN filieres f ON e.filiere_id = f.id
                LEFT JOIN niveaux n ON e.niveau_id = n.id
                ORDER BY e.nom, e.prenom
                LIMIT ${limite} OFFSET ${offset}`,
                []
            );
            totalResult = await query('SELECT COUNT(*) as total FROM etudiants');
        } else {
            // Enseignant voit uniquement les etudiants de ses matieres
            // D'abord trouver l'enseignant_id
            const enseignant = await query(
                'SELECT id FROM enseignants WHERE utilisateur_id = ?',
                [utilisateur.id]
            );

            if (enseignant.length === 0) {
                return res.json({
                    success: true,
                    data: [],
                    pagination: { page, limite, total: 0, pages: 0 }
                });
            }

            const enseignantId = enseignant[0].id;

            // Etudiants des filieres/niveaux ou l'enseignant donne cours
            etudiants = await query(
                `SELECT DISTINCT e.*, f.nom as filiere_nom, n.nom as niveau_nom
                FROM etudiants e
                LEFT JOIN filieres f ON e.filiere_id = f.id
                LEFT JOIN niveaux n ON e.niveau_id = n.id
                INNER JOIN matieres m ON (m.filiere_id = e.filiere_id AND m.niveau_id = e.niveau_id)
                WHERE m.enseignant_id = ?
                ORDER BY e.nom, e.prenom
                LIMIT ${limite} OFFSET ${offset}`,
                [enseignantId]
            );

            totalResult = await query(
                `SELECT COUNT(DISTINCT e.id) as total
                FROM etudiants e
                INNER JOIN matieres m ON (m.filiere_id = e.filiere_id AND m.niveau_id = e.niveau_id)
                WHERE m.enseignant_id = ?`,
                [enseignantId]
            );
        }

        res.json({
            success: true,
            data: etudiants,
            pagination: {
                page,
                limite,
                total: totalResult[0].total,
                pages: Math.ceil(totalResult[0].total / limite)
            }
        });

    } catch (error) {
        console.error('Erreur getTous etudiants:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des etudiants'
        });
    }
}


// Rechercher des etudiants (filtre par enseignant si role enseignant)
async function rechercher(req, res) {
    try {
        const { terme, filiere_id, niveau_id } = req.query;
        const utilisateur = req.utilisateur;

        let sql = `
            SELECT DISTINCT e.*, f.nom as filiere_nom, n.nom as niveau_nom
            FROM etudiants e
            LEFT JOIN filieres f ON e.filiere_id = f.id
            LEFT JOIN niveaux n ON e.niveau_id = n.id
        `;
        const params = [];

        // Si enseignant, filtrer par ses matieres
        if (utilisateur.role === 'enseignant') {
            const enseignant = await query(
                'SELECT id FROM enseignants WHERE utilisateur_id = ?',
                [utilisateur.id]
            );
            if (enseignant.length === 0) {
                return res.json({ success: true, data: [] });
            }
            sql += ` INNER JOIN matieres m ON (m.filiere_id = e.filiere_id AND m.niveau_id = e.niveau_id)
                     WHERE m.enseignant_id = ?`;
            params.push(enseignant[0].id);
        } else {
            sql += ` WHERE 1=1`;
        }

        if (terme) {
            sql += ` AND (e.nom LIKE ? OR e.prenom LIKE ? OR e.matricule LIKE ?)`;
            const recherche = `%${terme}%`;
            params.push(recherche, recherche, recherche);
        }

        if (filiere_id) {
            sql += ` AND e.filiere_id = ?`;
            params.push(filiere_id);
        }

        if (niveau_id) {
            sql += ` AND e.niveau_id = ?`;
            params.push(niveau_id);
        }

        sql += ` ORDER BY e.nom, e.prenom LIMIT 50`;

        const etudiants = await query(sql, params);

        res.json({
            success: true,
            data: etudiants
        });

    } catch (error) {
        console.error('Erreur rechercher etudiants:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recherche'
        });
    }
}


// Obtenir un etudiant par ID
async function getParId(req, res) {
    try {
        const { id } = req.params;

        const etudiants = await query(
            `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom, u.email
            FROM etudiants e
            LEFT JOIN filieres f ON e.filiere_id = f.id
            LEFT JOIN niveaux n ON e.niveau_id = n.id
            LEFT JOIN utilisateurs u ON e.utilisateur_id = u.id
            WHERE e.id = ?`,
            [id]
        );

        if (etudiants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Etudiant non trouve'
            });
        }

        res.json({
            success: true,
            data: etudiants[0]
        });

    } catch (error) {
        console.error('Erreur getParId etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation'
        });
    }
}


// Creer un nouvel etudiant
async function creer(req, res) {
    try {
        const {
            matricule, nom, prenom, date_naissance, lieu_naissance,
            sexe, telephone, adresse, filiere_id, niveau_id,
            annee_inscription, email
        } = req.body;

        // Validation des champs obligatoires
        if (!matricule || !nom || !prenom || !sexe) {
            return res.status(400).json({
                success: false,
                message: 'Matricule, nom, prenom et sexe sont requis'
            });
        }

        // Verification du matricule unique
        const existant = await query(
            'SELECT id FROM etudiants WHERE matricule = ?',
            [matricule]
        );

        if (existant.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Ce matricule existe deja'
            });
        }

        // Creation du compte utilisateur si email fourni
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
            const motDePasseHash = await bcrypt.hash('Etud123', 10);
            const utilisateur = await query(
                'INSERT INTO utilisateurs (email, mot_de_passe, role) VALUES (?, ?, ?)',
                [email, motDePasseHash, 'etudiant']
            );
            utilisateur_id = utilisateur.insertId;
        }

        // Insertion de l'etudiant (convertir undefined en null)
        const result = await query(
            `INSERT INTO etudiants 
            (matricule, nom, prenom, date_naissance, lieu_naissance, sexe, 
            telephone, adresse, filiere_id, niveau_id, annee_inscription, utilisateur_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                matricule, 
                nom, 
                prenom, 
                date_naissance || null, 
                lieu_naissance || null, 
                sexe,
                telephone || null, 
                adresse || null, 
                filiere_id || null, 
                niveau_id || null, 
                annee_inscription || new Date().getFullYear(), 
                utilisateur_id
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Etudiant cree avec succes',
            data: {
                id: result.insertId,
                matricule,
                nom,
                prenom
            }
        });

    } catch (error) {
        console.error('Erreur creer etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la creation'
        });
    }
}


// Modifier un etudiant
async function modifier(req, res) {
    try {
        const { id } = req.params;
        const {
            nom, prenom, date_naissance, lieu_naissance,
            sexe, telephone, adresse, filiere_id, niveau_id
        } = req.body;

        // Verification que l'etudiant existe
        const existant = await query('SELECT id FROM etudiants WHERE id = ?', [id]);

        if (existant.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Etudiant non trouve'
            });
        }

        await query(
            `UPDATE etudiants SET
            nom = COALESCE(?, nom),
            prenom = COALESCE(?, prenom),
            date_naissance = COALESCE(?, date_naissance),
            lieu_naissance = COALESCE(?, lieu_naissance),
            sexe = COALESCE(?, sexe),
            telephone = COALESCE(?, telephone),
            adresse = COALESCE(?, adresse),
            filiere_id = COALESCE(?, filiere_id),
            niveau_id = COALESCE(?, niveau_id)
            WHERE id = ?`,
            [nom, prenom, date_naissance, lieu_naissance, sexe,
            telephone, adresse, filiere_id, niveau_id, id]
        );

        res.json({
            success: true,
            message: 'Etudiant modifie avec succes'
        });

    } catch (error) {
        console.error('Erreur modifier etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la modification'
        });
    }
}


// Supprimer un etudiant
async function supprimer(req, res) {
    try {
        const { id } = req.params;

        // Verification que l'etudiant existe
        const etudiant = await query(
            'SELECT utilisateur_id FROM etudiants WHERE id = ?',
            [id]
        );

        if (etudiant.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Etudiant non trouve'
            });
        }

        // Suppression de l'etudiant
        await query('DELETE FROM etudiants WHERE id = ?', [id]);

        // Desactivation du compte utilisateur associe
        if (etudiant[0].utilisateur_id) {
            await query(
                'UPDATE utilisateurs SET actif = FALSE WHERE id = ?',
                [etudiant[0].utilisateur_id]
            );
        }

        res.json({
            success: true,
            message: 'Etudiant supprime avec succes'
        });

    } catch (error) {
        console.error('Erreur supprimer etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la suppression'
        });
    }
}


// Obtenir les notes d'un etudiant
async function getNotes(req, res) {
    try {
        const { id } = req.params;

        const notes = await query(
            `SELECT n.*, m.nom as matiere_nom, m.code as matiere_code,
            m.credits, m.coefficient, a.libelle as annee_academique
            FROM notes n
            JOIN matieres m ON n.matiere_id = m.id
            JOIN annees_academiques a ON n.annee_academique_id = a.id
            WHERE n.etudiant_id = ?
            ORDER BY a.libelle DESC, m.nom`,
            [id]
        );

        res.json({
            success: true,
            data: notes
        });

    } catch (error) {
        console.error('Erreur getNotes etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des notes'
        });
    }
}


// Obtenir les paiements d'un etudiant
async function getPaiements(req, res) {
    try {
        const { id } = req.params;

        const paiements = await query(
            `SELECT p.*, tf.libelle as type_frais_libelle, 
            a.libelle as annee_academique
            FROM paiements p
            JOIN types_frais tf ON p.type_frais_id = tf.id
            JOIN annees_academiques a ON p.annee_academique_id = a.id
            WHERE p.etudiant_id = ?
            ORDER BY p.date_paiement DESC`,
            [id]
        );

        res.json({
            success: true,
            data: paiements
        });

    } catch (error) {
        console.error('Erreur getPaiements etudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des paiements'
        });
    }
}


module.exports = {
    getTous,
    rechercher,
    getParId,
    creer,
    modifier,
    supprimer,
    getNotes,
    getPaiements
};
