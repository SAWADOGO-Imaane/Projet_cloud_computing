// Controller de gestion des notes
// Saisie, modification et bulletins

const { query } = require('../config/database');


// Obtenir toutes les notes
async function getTous(req, res) {
    try {
        const { annee_academique_id, matiere_id } = req.query;

        let sql = `
            SELECT n.*, e.nom as etudiant_nom, e.prenom as etudiant_prenom,
            e.matricule, m.nom as matiere_nom, m.code as matiere_code,
            a.libelle as annee_academique
            FROM notes n
            JOIN etudiants e ON n.etudiant_id = e.id
            JOIN matieres m ON n.matiere_id = m.id
            JOIN annees_academiques a ON n.annee_academique_id = a.id
            WHERE 1=1
        `;
        const params = [];

        if (annee_academique_id) {
            sql += ` AND n.annee_academique_id = ?`;
            params.push(annee_academique_id);
        }

        if (matiere_id) {
            sql += ` AND n.matiere_id = ?`;
            params.push(matiere_id);
        }

        sql += ` ORDER BY e.nom, e.prenom, m.nom LIMIT 500`;

        const notes = await query(sql, params);

        res.json({
            success: true,
            data: notes
        });

    } catch (error) {
        console.error('Erreur getTous notes:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des notes'
        });
    }
}


// Obtenir les notes par matiere
async function getParMatiere(req, res) {
    try {
        const { matiereId } = req.params;

        // Recuperer l'annee academique active
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );

        const anneeId = annees[0]?.id || 1;

        const notes = await query(
            `SELECT n.*, e.nom as etudiant_nom, e.prenom as etudiant_prenom,
            e.matricule
            FROM notes n
            JOIN etudiants e ON n.etudiant_id = e.id
            WHERE n.matiere_id = ? AND n.annee_academique_id = ?
            ORDER BY e.nom, e.prenom`,
            [matiereId, anneeId]
        );

        res.json({
            success: true,
            data: notes
        });

    } catch (error) {
        console.error('Erreur getParMatiere notes:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des notes'
        });
    }
}


// Obtenir les notes d'un etudiant
async function getParEtudiant(req, res) {
    try {
        const { etudiantId } = req.params;

        const notes = await query(
            `SELECT n.*, m.nom as matiere_nom, m.code as matiere_code,
            m.credits, m.coefficient, a.libelle as annee_academique
            FROM notes n
            JOIN matieres m ON n.matiere_id = m.id
            JOIN annees_academiques a ON n.annee_academique_id = a.id
            WHERE n.etudiant_id = ?
            ORDER BY a.libelle DESC, m.nom`,
            [etudiantId]
        );

        res.json({
            success: true,
            data: notes
        });

    } catch (error) {
        console.error('Erreur getParEtudiant notes:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des notes'
        });
    }
}


// Obtenir mes notes (etudiant connecte)
async function getMesNotes(req, res) {
    try {
        const utilisateur_id = req.utilisateur.id;

        // Trouver l'etudiant correspondant
        const etudiants = await query(
            'SELECT id FROM etudiants WHERE utilisateur_id = ?',
            [utilisateur_id]
        );

        if (etudiants.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Acces reserve aux etudiants'
            });
        }

        const etudiant_id = etudiants[0].id;

        const notes = await query(
            `SELECT n.*, m.nom as matiere_nom, m.code as matiere_code,
            m.credits, m.coefficient, a.libelle as annee_academique,
            f.nom as filiere_nom, niv.nom as niveau_nom
            FROM notes n
            JOIN matieres m ON n.matiere_id = m.id
            JOIN annees_academiques a ON n.annee_academique_id = a.id
            LEFT JOIN filieres f ON m.filiere_id = f.id
            LEFT JOIN niveaux niv ON m.niveau_id = niv.id
            WHERE n.etudiant_id = ?
            ORDER BY a.libelle DESC, m.nom`,
            [etudiant_id]
        );

        res.json({
            success: true,
            data: notes,
            etudiant_id: etudiant_id
        });

    } catch (error) {
        console.error('Erreur getMesNotes:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des notes'
        });
    }
}


// Saisir une note
async function saisir(req, res) {
    try {
        let {
            etudiant_id, matiere_id, note_cc, note_examen, note_rattrapage
        } = req.body;

        // Validation
        if (!etudiant_id || !matiere_id) {
            return res.status(400).json({
                success: false,
                message: 'Etudiant et matiere requis'
            });
        }

        // Convertir les valeurs vides en null
        note_cc = (note_cc === '' || note_cc === undefined) ? null : parseFloat(note_cc);
        note_examen = (note_examen === '' || note_examen === undefined) ? null : parseFloat(note_examen);
        note_rattrapage = (note_rattrapage === '' || note_rattrapage === undefined) ? null : parseFloat(note_rattrapage);

        // Recuperer l'annee academique active
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );

        if (annees.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Aucune annee academique active'
            });
        }

        const annee_academique_id = annees[0].id;

        // Calculer la note finale
        let note_finale = null;
        if (note_cc !== null && note_examen !== null) {
            // 30% CC + 70% Examen
            note_finale = (note_cc * 0.3) + (note_examen * 0.7);
        }

        // Si rattrapage et meilleure que la note finale
        if (note_rattrapage !== null) {
            const noteRatt = ((note_cc || 0) * 0.3) + (note_rattrapage * 0.7);
            if (note_finale === null || noteRatt > note_finale) {
                note_finale = noteRatt;
            }
        }

        // Calculer la mention
        let mention = null;
        if (note_finale !== null) {
            if (note_finale >= 16) mention = 'Tres Bien';
            else if (note_finale >= 14) mention = 'Bien';
            else if (note_finale >= 12) mention = 'Assez Bien';
            else if (note_finale >= 10) mention = 'Passable';
            else mention = 'Insuffisant';
        }

        // Verification si note existante
        const existante = await query(
            `SELECT id FROM notes 
            WHERE etudiant_id = ? AND matiere_id = ? AND annee_academique_id = ?`,
            [etudiant_id, matiere_id, annee_academique_id]
        );

        let result;
        if (existante.length > 0) {
            // Mise a jour
            await query(
                `UPDATE notes SET
                note_cc = ?, note_examen = ?, note_rattrapage = ?,
                note_finale = ?, mention = ?, saisi_par = ?, date_saisie = NOW()
                WHERE id = ?`,
                [note_cc, note_examen, note_rattrapage, note_finale, mention,
                req.utilisateur.id, existante[0].id]
            );
            result = { insertId: existante[0].id };
        } else {
            // Insertion
            result = await query(
                `INSERT INTO notes 
                (etudiant_id, matiere_id, annee_academique_id, note_cc, note_examen,
                note_rattrapage, note_finale, mention, saisi_par)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [etudiant_id, matiere_id, annee_academique_id, note_cc, note_examen,
                note_rattrapage, note_finale, mention, req.utilisateur.id]
            );
        }

        res.status(201).json({
            success: true,
            message: 'Note enregistree avec succes',
            data: {
                id: result.insertId,
                note_finale,
                mention
            }
        });

    } catch (error) {
        console.error('Erreur saisir note:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la saisie de la note'
        });
    }
}


// Modifier une note
async function modifier(req, res) {
    try {
        const { id } = req.params;
        const { note_cc, note_examen, note_rattrapage } = req.body;

        const existante = await query('SELECT * FROM notes WHERE id = ?', [id]);

        if (existante.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Note non trouvee'
            });
        }

        // Recalculer la note finale
        const cc = note_cc !== undefined ? note_cc : existante[0].note_cc;
        const exam = note_examen !== undefined ? note_examen : existante[0].note_examen;
        const ratt = note_rattrapage !== undefined ? note_rattrapage : existante[0].note_rattrapage;

        let note_finale = null;
        if (cc !== null && exam !== null) {
            note_finale = (parseFloat(cc) * 0.3) + (parseFloat(exam) * 0.7);
        }

        if (ratt !== null) {
            const noteRatt = (parseFloat(cc) * 0.3) + (parseFloat(ratt) * 0.7);
            if (note_finale === null || noteRatt > note_finale) {
                note_finale = noteRatt;
            }
        }

        let mention = null;
        if (note_finale !== null) {
            if (note_finale >= 16) mention = 'Tres Bien';
            else if (note_finale >= 14) mention = 'Bien';
            else if (note_finale >= 12) mention = 'Assez Bien';
            else if (note_finale >= 10) mention = 'Passable';
            else mention = 'Insuffisant';
        }

        await query(
            `UPDATE notes SET
            note_cc = COALESCE(?, note_cc),
            note_examen = COALESCE(?, note_examen),
            note_rattrapage = COALESCE(?, note_rattrapage),
            note_finale = ?,
            mention = ?,
            saisi_par = ?,
            date_saisie = NOW()
            WHERE id = ?`,
            [note_cc, note_examen, note_rattrapage, note_finale, mention,
            req.utilisateur.id, id]
        );

        res.json({
            success: true,
            message: 'Note modifiee avec succes',
            data: {
                note_finale,
                mention
            }
        });

    } catch (error) {
        console.error('Erreur modifier note:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la modification'
        });
    }
}


// Supprimer une note
async function supprimer(req, res) {
    try {
        const { id } = req.params;

        const result = await query('DELETE FROM notes WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Note non trouvee'
            });
        }

        res.json({
            success: true,
            message: 'Note supprimee avec succes'
        });

    } catch (error) {
        console.error('Erreur supprimer note:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la suppression'
        });
    }
}


// Generer le bulletin d'un etudiant
async function genererBulletin(req, res) {
    try {
        const { etudiantId } = req.params;

        // Informations de l'etudiant
        const etudiants = await query(
            `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom
            FROM etudiants e
            LEFT JOIN filieres f ON e.filiere_id = f.id
            LEFT JOIN niveaux n ON e.niveau_id = n.id
            WHERE e.id = ?`,
            [etudiantId]
        );

        if (etudiants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Etudiant non trouve'
            });
        }

        const etudiant = etudiants[0];

        // Annee academique active
        const annees = await query(
            'SELECT * FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const annee = annees[0];

        // Notes de l'etudiant pour cette annee
        const notes = await query(
            `SELECT n.*, m.nom as matiere_nom, m.code as matiere_code,
            m.credits, m.coefficient
            FROM notes n
            JOIN matieres m ON n.matiere_id = m.id
            WHERE n.etudiant_id = ? AND n.annee_academique_id = ?
            ORDER BY m.nom`,
            [etudiantId, annee?.id || 1]
        );

        // Calculer les moyennes
        let totalCoef = 0;
        let totalPoints = 0;
        let totalCredits = 0;
        let creditsValides = 0;

        notes.forEach(note => {
            if (note.note_finale !== null) {
                totalCoef += note.coefficient;
                totalPoints += note.note_finale * note.coefficient;
                totalCredits += note.credits;
                if (note.note_finale >= 10) {
                    creditsValides += note.credits;
                }
            }
        });

        const moyenneGenerale = totalCoef > 0 ? (totalPoints / totalCoef) : null;

        let mentionGenerale = null;
        if (moyenneGenerale !== null) {
            if (moyenneGenerale >= 16) mentionGenerale = 'Tres Bien';
            else if (moyenneGenerale >= 14) mentionGenerale = 'Bien';
            else if (moyenneGenerale >= 12) mentionGenerale = 'Assez Bien';
            else if (moyenneGenerale >= 10) mentionGenerale = 'Passable';
            else mentionGenerale = 'Insuffisant';
        }

        res.json({
            success: true,
            data: {
                etudiant,
                annee_academique: annee,
                notes,
                resume: {
                    moyenne_generale: moyenneGenerale ? moyenneGenerale.toFixed(2) : null,
                    mention: mentionGenerale,
                    credits_total: totalCredits,
                    credits_valides: creditsValides,
                    decision: creditsValides >= totalCredits * 0.7 ? 'Admis' : 'Ajourne'
                }
            }
        });

    } catch (error) {
        console.error('Erreur genererBulletin:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la generation du bulletin'
        });
    }
}


module.exports = {
    getTous,
    getParMatiere,
    getParEtudiant,
    getMesNotes,
    saisir,
    modifier,
    supprimer,
    genererBulletin
};
