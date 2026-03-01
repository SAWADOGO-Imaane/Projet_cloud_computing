// Controller du tableau de bord
// Statistiques et indicateurs

const { query } = require('../config/database');


// Statistiques generales (admin)
async function getStatistiques(req, res) {
    try {
        // Nombre d'etudiants
        const etudiants = await query('SELECT COUNT(*) as total FROM etudiants');

        // Nombre d'enseignants
        const enseignants = await query('SELECT COUNT(*) as total FROM enseignants');

        // Nombre de filieres
        const filieres = await query('SELECT COUNT(*) as total FROM filieres WHERE actif = TRUE');

        // Nombre de matieres
        const matieres = await query('SELECT COUNT(*) as total FROM matieres');

        // Total des paiements de l'annee
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const anneeId = annees[0]?.id || 1;

        const paiements = await query(
            'SELECT SUM(montant_paye) as total FROM paiements WHERE annee_academique_id = ?',
            [anneeId]
        );

        // Nouveaux etudiants ce mois
        const nouveaux = await query(
            `SELECT COUNT(*) as total FROM etudiants 
            WHERE annee_inscription = YEAR(NOW())`
        );

        res.json({
            success: true,
            data: {
                etudiants: etudiants[0].total,
                enseignants: enseignants[0].total,
                filieres: filieres[0].total,
                matieres: matieres[0].total,
                paiements_total: paiements[0].total || 0,
                nouveaux_etudiants: nouveaux[0].total
            }
        });

    } catch (error) {
        console.error('Erreur getStatistiques:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des statistiques'
        });
    }
}


// Effectifs par filiere
async function getEffectifs(req, res) {
    try {
        const effectifs = await query(
            `SELECT f.nom as filiere, f.code,
            COUNT(e.id) as effectif
            FROM filieres f
            LEFT JOIN etudiants e ON f.id = e.filiere_id
            WHERE f.actif = TRUE
            GROUP BY f.id, f.nom, f.code
            ORDER BY effectif DESC`
        );

        res.json({
            success: true,
            data: effectifs
        });

    } catch (error) {
        console.error('Erreur getEffectifs:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des effectifs'
        });
    }
}


// Resume des paiements
async function getResumePaiements(req, res) {
    try {
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const anneeId = annees[0]?.id || 1;

        // Paiements par type de frais
        const parType = await query(
            `SELECT tf.libelle, SUM(p.montant_paye) as total
            FROM paiements p
            JOIN types_frais tf ON p.type_frais_id = tf.id
            WHERE p.annee_academique_id = ?
            GROUP BY tf.id, tf.libelle
            ORDER BY total DESC`,
            [anneeId]
        );

        // Paiements par mode
        const parMode = await query(
            `SELECT mode_paiement, SUM(montant_paye) as total, COUNT(*) as nombre
            FROM paiements
            WHERE annee_academique_id = ?
            GROUP BY mode_paiement`,
            [anneeId]
        );

        // Paiements des 6 derniers mois
        const parMois = await query(
            `SELECT DATE_FORMAT(date_paiement, '%Y-%m') as mois,
            SUM(montant_paye) as total
            FROM paiements
            WHERE date_paiement >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(date_paiement, '%Y-%m')
            ORDER BY mois`
        );

        res.json({
            success: true,
            data: {
                par_type: parType,
                par_mode: parMode,
                par_mois: parMois
            }
        });

    } catch (error) {
        console.error('Erreur getResumePaiements:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation du resume'
        });
    }
}


// Taux de recouvrement
async function getRecouvrements(req, res) {
    try {
        // Total attendu (frais obligatoires x nombre d'etudiants)
        const fraisObligatoires = await query(
            'SELECT SUM(montant) as total FROM types_frais WHERE obligatoire = TRUE'
        );

        const nbEtudiants = await query('SELECT COUNT(*) as total FROM etudiants');

        const attendu = (fraisObligatoires[0]?.total || 0) * (nbEtudiants[0]?.total || 0);

        // Total recouvre
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const anneeId = annees[0]?.id || 1;

        const recouvre = await query(
            'SELECT SUM(montant_paye) as total FROM paiements WHERE annee_academique_id = ?',
            [anneeId]
        );

        const totalRecouvre = recouvre[0]?.total || 0;
        const taux = attendu > 0 ? ((totalRecouvre / attendu) * 100) : 0;

        res.json({
            success: true,
            data: {
                montant_attendu: attendu,
                montant_recouvre: totalRecouvre,
                taux_recouvrement: taux.toFixed(2),
                reste_a_recouvrer: attendu - totalRecouvre
            }
        });

    } catch (error) {
        console.error('Erreur getRecouvrements:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors du calcul des recouvrements'
        });
    }
}


// Dashboard enseignant
async function getDashboardEnseignant(req, res) {
    try {
        // Recuperer l'enseignant connecte
        const enseignants = await query(
            'SELECT id FROM enseignants WHERE utilisateur_id = ?',
            [req.utilisateur.id]
        );

        if (enseignants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Profil enseignant non trouve'
            });
        }

        const enseignantId = enseignants[0].id;

        // Matieres de l'enseignant
        const matieres = await query(
            `SELECT m.*, f.nom as filiere_nom, n.nom as niveau_nom,
            (SELECT COUNT(*) FROM etudiants e WHERE e.filiere_id = m.filiere_id AND e.niveau_id = m.niveau_id) as nb_etudiants
            FROM matieres m
            LEFT JOIN filieres f ON m.filiere_id = f.id
            LEFT JOIN niveaux n ON m.niveau_id = n.id
            WHERE m.enseignant_id = ?`,
            [enseignantId]
        );

        // Notes saisies
        const notesSaisies = await query(
            `SELECT COUNT(*) as total FROM notes 
            WHERE saisi_par = ?`,
            [req.utilisateur.id]
        );

        res.json({
            success: true,
            data: {
                matieres,
                notes_saisies: notesSaisies[0].total
            }
        });

    } catch (error) {
        console.error('Erreur getDashboardEnseignant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation du dashboard'
        });
    }
}


// Dashboard etudiant
async function getDashboardEtudiant(req, res) {
    try {
        // Recuperer l'etudiant connecte
        const etudiants = await query(
            `SELECT e.*, f.nom as filiere_nom, n.nom as niveau_nom
            FROM etudiants e
            LEFT JOIN filieres f ON e.filiere_id = f.id
            LEFT JOIN niveaux n ON e.niveau_id = n.id
            WHERE e.utilisateur_id = ?`,
            [req.utilisateur.id]
        );

        if (etudiants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Profil etudiant non trouve'
            });
        }

        const etudiant = etudiants[0];

        // Annee academique active
        const annees = await query(
            'SELECT * FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const annee = annees[0];

        // Notes de l'etudiant
        const notes = await query(
            `SELECT n.*, m.nom as matiere_nom, m.code as matiere_code
            FROM notes n
            JOIN matieres m ON n.matiere_id = m.id
            WHERE n.etudiant_id = ? AND n.annee_academique_id = ?`,
            [etudiant.id, annee?.id || 1]
        );

        // Solde paiements
        const fraisObligatoires = await query(
            'SELECT SUM(montant) as total FROM types_frais WHERE obligatoire = TRUE'
        );

        const paiements = await query(
            `SELECT SUM(montant_paye) as total FROM paiements
            WHERE etudiant_id = ? AND annee_academique_id = ?`,
            [etudiant.id, annee?.id || 1]
        );

        const solde = (fraisObligatoires[0]?.total || 0) - (paiements[0]?.total || 0);

        // Calculer moyenne
        let moyenne = null;
        if (notes.length > 0) {
            const notesFinales = notes.filter(n => n.note_finale !== null);
            if (notesFinales.length > 0) {
                const total = notesFinales.reduce((acc, n) => acc + parseFloat(n.note_finale), 0);
                moyenne = (total / notesFinales.length).toFixed(2);
            }
        }

        res.json({
            success: true,
            data: {
                etudiant,
                annee_academique: annee,
                notes,
                moyenne,
                solde_frais: solde
            }
        });

    } catch (error) {
        console.error('Erreur getDashboardEtudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation du dashboard'
        });
    }
}


module.exports = {
    getStatistiques,
    getEffectifs,
    getResumePaiements,
    getRecouvrements,
    getDashboardEnseignant,
    getDashboardEtudiant
};
