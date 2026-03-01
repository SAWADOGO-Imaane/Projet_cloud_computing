// Controller des reclamations de notes
// Gestion des reclamations des etudiants

const { query } = require('../config/database');


// Creer une reclamation (etudiant)
async function creer(req, res) {
    try {
        const { note_id, motif } = req.body;
        const utilisateur_id = req.utilisateur.id;

        // Validation
        if (!note_id || !motif) {
            return res.status(400).json({
                success: false,
                message: 'Note et motif requis'
            });
        }

        // Verifier que l'etudiant existe et que c'est bien sa note
        const etudiants = await query(
            'SELECT id FROM etudiants WHERE utilisateur_id = ?',
            [utilisateur_id]
        );

        if (etudiants.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Acces refuse'
            });
        }

        const etudiant_id = etudiants[0].id;

        // Verifier que la note appartient a l'etudiant
        const notes = await query(
            'SELECT id FROM notes WHERE id = ? AND etudiant_id = ?',
            [note_id, etudiant_id]
        );

        if (notes.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Note non trouvee'
            });
        }

        // Verifier qu'il n'y a pas deja une reclamation en cours pour cette note
        const reclamationsExistantes = await query(
            `SELECT id FROM reclamations 
            WHERE note_id = ? AND etudiant_id = ? AND statut IN ('en_attente', 'en_cours')`,
            [note_id, etudiant_id]
        );

        if (reclamationsExistantes.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Une reclamation est deja en cours pour cette note'
            });
        }

        // Creer la reclamation
        const result = await query(
            `INSERT INTO reclamations (etudiant_id, note_id, motif) VALUES (?, ?, ?)`,
            [etudiant_id, note_id, motif]
        );

        res.status(201).json({
            success: true,
            message: 'Reclamation envoyee avec succes',
            data: { id: result.insertId }
        });

    } catch (error) {
        console.error('Erreur creation reclamation:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
}


// Obtenir les reclamations d'un etudiant
async function getMesReclamations(req, res) {
    try {
        const utilisateur_id = req.utilisateur.id;

        // Trouver l'etudiant
        const etudiants = await query(
            'SELECT id FROM etudiants WHERE utilisateur_id = ?',
            [utilisateur_id]
        );

        if (etudiants.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Acces refuse'
            });
        }

        const etudiant_id = etudiants[0].id;

        const reclamations = await query(
            `SELECT r.*, 
                    m.nom as matiere_nom, m.code as matiere_code,
                    n.note_cc, n.note_examen, n.note_rattrapage, n.note_finale
            FROM reclamations r
            JOIN notes n ON r.note_id = n.id
            JOIN matieres m ON n.matiere_id = m.id
            WHERE r.etudiant_id = ?
            ORDER BY r.date_creation DESC`,
            [etudiant_id]
        );

        res.json({
            success: true,
            data: reclamations
        });

    } catch (error) {
        console.error('Erreur get mes reclamations:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
}


// Obtenir toutes les reclamations (admin/enseignant)
async function getTous(req, res) {
    try {
        const { statut, page = 1, limite = 20 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limite);

        let sql = `
            SELECT r.*, 
                    e.nom as etudiant_nom, e.prenom as etudiant_prenom, e.matricule,
                    m.nom as matiere_nom, m.code as matiere_code,
                    n.note_cc, n.note_examen, n.note_rattrapage, n.note_finale
            FROM reclamations r
            JOIN etudiants e ON r.etudiant_id = e.id
            JOIN notes n ON r.note_id = n.id
            JOIN matieres m ON n.matiere_id = m.id
        `;
        const params = [];

        if (statut) {
            sql += ' WHERE r.statut = ?';
            params.push(statut);
        }

        sql += ' ORDER BY r.date_creation DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limite), offset);

        const reclamations = await query(sql, params);

        res.json({
            success: true,
            data: reclamations
        });

    } catch (error) {
        console.error('Erreur get toutes reclamations:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
}


// Traiter une reclamation (admin/enseignant)
async function traiter(req, res) {
    try {
        const { id } = req.params;
        const { statut, reponse } = req.body;
        const utilisateur_id = req.utilisateur.id;

        if (!statut || !['en_cours', 'acceptee', 'rejetee'].includes(statut)) {
            return res.status(400).json({
                success: false,
                message: 'Statut invalide'
            });
        }

        // Verifier que la reclamation existe
        const reclamations = await query(
            'SELECT id FROM reclamations WHERE id = ?',
            [id]
        );

        if (reclamations.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Reclamation non trouvee'
            });
        }

        // Mettre a jour
        await query(
            `UPDATE reclamations SET 
                statut = ?,
                reponse = ?,
                date_traitement = NOW(),
                traite_par = ?
            WHERE id = ?`,
            [statut, reponse || null, utilisateur_id, id]
        );

        res.json({
            success: true,
            message: 'Reclamation traitee avec succes'
        });

    } catch (error) {
        console.error('Erreur traitement reclamation:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
}


module.exports = {
    creer,
    getMesReclamations,
    getTous,
    traiter
};
