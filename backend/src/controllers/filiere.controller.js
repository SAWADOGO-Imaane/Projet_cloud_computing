// Controller de gestion des filieres
// Filieres, niveaux et matieres

const { query } = require('../config/database');


// Obtenir toutes les filieres
async function getToutesFilieres(req, res) {
    try {
        const filieres = await query(
            'SELECT * FROM filieres WHERE actif = TRUE ORDER BY nom'
        );

        res.json({
            success: true,
            data: filieres
        });

    } catch (error) {
        console.error('Erreur getToutesFilieres:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des filieres'
        });
    }
}


// Obtenir une filiere par ID
async function getFiliereParId(req, res) {
    try {
        const { id } = req.params;

        const filieres = await query(
            'SELECT * FROM filieres WHERE id = ?',
            [id]
        );

        if (filieres.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Filiere non trouvee'
            });
        }

        res.json({
            success: true,
            data: filieres[0]
        });

    } catch (error) {
        console.error('Erreur getFiliereParId:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation'
        });
    }
}


// Creer une filiere
async function creerFiliere(req, res) {
    try {
        const { code, nom, departement, description } = req.body;

        if (!code || !nom) {
            return res.status(400).json({
                success: false,
                message: 'Code et nom requis'
            });
        }

        const existante = await query(
            'SELECT id FROM filieres WHERE code = ?',
            [code]
        );

        if (existante.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Ce code de filiere existe deja'
            });
        }

        const result = await query(
            'INSERT INTO filieres (code, nom, departement, description) VALUES (?, ?, ?, ?)',
            [code, nom, departement, description]
        );

        res.status(201).json({
            success: true,
            message: 'Filiere creee avec succes',
            data: {
                id: result.insertId,
                code,
                nom
            }
        });

    } catch (error) {
        console.error('Erreur creerFiliere:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la creation'
        });
    }
}


// Obtenir les niveaux d'une filiere
async function getNiveaux(req, res) {
    try {
        const { id } = req.params;

        const niveaux = await query(
            'SELECT * FROM niveaux WHERE filiere_id = ? ORDER BY code',
            [id]
        );

        res.json({
            success: true,
            data: niveaux
        });

    } catch (error) {
        console.error('Erreur getNiveaux:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des niveaux'
        });
    }
}


// Obtenir les matieres d'une filiere
async function getMatieres(req, res) {
    try {
        const { id } = req.params;

        const matieres = await query(
            `SELECT m.*, n.nom as niveau_nom, 
            CONCAT(e.prenom, ' ', e.nom) as enseignant_nom
            FROM matieres m
            LEFT JOIN niveaux n ON m.niveau_id = n.id
            LEFT JOIN enseignants e ON m.enseignant_id = e.id
            WHERE m.filiere_id = ?
            ORDER BY n.code, m.nom`,
            [id]
        );

        res.json({
            success: true,
            data: matieres
        });

    } catch (error) {
        console.error('Erreur getMatieres filiere:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des matieres'
        });
    }
}


// Obtenir tous les niveaux
async function getTousNiveaux(req, res) {
    try {
        const niveaux = await query(
            `SELECT n.*, f.nom as filiere_nom
            FROM niveaux n
            LEFT JOIN filieres f ON n.filiere_id = f.id
            ORDER BY f.nom, n.code`
        );

        res.json({
            success: true,
            data: niveaux
        });

    } catch (error) {
        console.error('Erreur getTousNiveaux:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des niveaux'
        });
    }
}


// Obtenir toutes les matieres
async function getToutesMatieres(req, res) {
    try {
        const matieres = await query(
            `SELECT m.*, f.nom as filiere_nom, n.nom as niveau_nom,
            CONCAT(e.prenom, ' ', e.nom) as enseignant_nom
            FROM matieres m
            LEFT JOIN filieres f ON m.filiere_id = f.id
            LEFT JOIN niveaux n ON m.niveau_id = n.id
            LEFT JOIN enseignants e ON m.enseignant_id = e.id
            ORDER BY f.nom, n.code, m.nom`
        );

        res.json({
            success: true,
            data: matieres
        });

    } catch (error) {
        console.error('Erreur getToutesMatieres:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des matieres'
        });
    }
}


module.exports = {
    getToutesFilieres,
    getFiliereParId,
    creerFiliere,
    getNiveaux,
    getMatieres,
    getTousNiveaux,
    getToutesMatieres
};
