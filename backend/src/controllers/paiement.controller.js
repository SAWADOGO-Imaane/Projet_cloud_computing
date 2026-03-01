// Controller de gestion des paiements
// Enregistrement et suivi des frais

const { query } = require('../config/database');


// Generer une reference unique
function genererReference() {
    const date = new Date();
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, '0');
    const jour = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `PAY${annee}${mois}${jour}${random}`;
}


// Obtenir tous les paiements
async function getTous(req, res) {
    try {
        const page = parseInt(req.query.page) || 1;
        const limite = parseInt(req.query.limite) || 20;
        const annee_academique_id = req.query.annee_academique_id;
        const offset = (page - 1) * limite;

        let sql = `
            SELECT p.*, e.nom as etudiant_nom, e.prenom as etudiant_prenom,
            e.matricule, tf.libelle as type_frais_libelle, a.libelle as annee_academique
            FROM paiements p
            JOIN etudiants e ON p.etudiant_id = e.id
            JOIN types_frais tf ON p.type_frais_id = tf.id
            JOIN annees_academiques a ON p.annee_academique_id = a.id
        `;
        const params = [];

        if (annee_academique_id) {
            sql += ` WHERE p.annee_academique_id = ?`;
            params.push(annee_academique_id);
        }

        sql += ` ORDER BY p.date_paiement DESC LIMIT ${limite} OFFSET ${offset}`;

        const paiements = await query(sql, params);

        const total = await query('SELECT COUNT(*) as total FROM paiements');

        res.json({
            success: true,
            data: paiements,
            pagination: {
                page,
                limite,
                total: total[0].total
            }
        });

    } catch (error) {
        console.error('Erreur getTous paiements:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des paiements'
        });
    }
}


// Paiements d'un etudiant
async function getParEtudiant(req, res) {
    try {
        const { etudiantId } = req.params;

        const paiements = await query(
            `SELECT p.*, tf.libelle as type_frais_libelle, tf.montant as montant_attendu,
            a.libelle as annee_academique
            FROM paiements p
            JOIN types_frais tf ON p.type_frais_id = tf.id
            JOIN annees_academiques a ON p.annee_academique_id = a.id
            WHERE p.etudiant_id = ?
            ORDER BY p.date_paiement DESC`,
            [etudiantId]
        );

        res.json({
            success: true,
            data: paiements
        });

    } catch (error) {
        console.error('Erreur getParEtudiant paiements:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des paiements'
        });
    }
}


// Obtenir les types de frais
async function getTypesFrais(req, res) {
    try {
        const types = await query(
            'SELECT * FROM types_frais ORDER BY libelle'
        );

        res.json({
            success: true,
            data: types
        });

    } catch (error) {
        console.error('Erreur getTypesFrais:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation des types de frais'
        });
    }
}


// Obtenir un paiement par ID
async function getParId(req, res) {
    try {
        const { id } = req.params;

        const paiements = await query(
            `SELECT p.*, e.nom as etudiant_nom, e.prenom as etudiant_prenom,
            e.matricule, tf.libelle as type_frais_libelle, a.libelle as annee_academique
            FROM paiements p
            JOIN etudiants e ON p.etudiant_id = e.id
            JOIN types_frais tf ON p.type_frais_id = tf.id
            JOIN annees_academiques a ON p.annee_academique_id = a.id
            WHERE p.id = ?`,
            [id]
        );

        if (paiements.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Paiement non trouve'
            });
        }

        res.json({
            success: true,
            data: paiements[0]
        });

    } catch (error) {
        console.error('Erreur getParId paiement:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la recuperation du paiement'
        });
    }
}


// Enregistrer un paiement
async function enregistrer(req, res) {
    try {
        const {
            etudiant_id, type_frais_id, montant_paye,
            mode_paiement, numero_recu, observations
        } = req.body;

        // Validation
        if (!etudiant_id || !type_frais_id || !montant_paye || !mode_paiement) {
            return res.status(400).json({
                success: false,
                message: 'Etudiant, type de frais, montant et mode de paiement requis'
            });
        }

        // Annee academique active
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
        const reference = genererReference();

        const result = await query(
            `INSERT INTO paiements
            (reference, etudiant_id, type_frais_id, annee_academique_id,
            montant_paye, mode_paiement, numero_recu, observations, enregistre_par)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [reference, etudiant_id, type_frais_id, annee_academique_id,
            montant_paye, mode_paiement, numero_recu, observations, req.utilisateur.id]
        );

        res.status(201).json({
            success: true,
            message: 'Paiement enregistre avec succes',
            data: {
                id: result.insertId,
                reference
            }
        });

    } catch (error) {
        console.error('Erreur enregistrer paiement:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de l enregistrement du paiement'
        });
    }
}


// Obtenir le solde d'un etudiant
async function getSolde(req, res) {
    try {
        const { etudiantId } = req.params;

        // Annee academique active
        const annees = await query(
            'SELECT id FROM annees_academiques WHERE active = TRUE LIMIT 1'
        );
        const anneeId = annees[0]?.id || 1;

        // Frais obligatoires a payer
        const fraisObligatoires = await query(
            'SELECT SUM(montant) as total FROM types_frais WHERE obligatoire = TRUE'
        );

        // Total paye par l'etudiant
        const paiements = await query(
            `SELECT SUM(montant_paye) as total
            FROM paiements
            WHERE etudiant_id = ? AND annee_academique_id = ?`,
            [etudiantId, anneeId]
        );

        const totalDu = fraisObligatoires[0]?.total || 0;
        const totalPaye = paiements[0]?.total || 0;
        const solde = totalDu - totalPaye;

        res.json({
            success: true,
            data: {
                total_du: totalDu,
                total_paye: totalPaye,
                solde_restant: solde,
                statut: solde <= 0 ? 'Solde' : 'En attente'
            }
        });

    } catch (error) {
        console.error('Erreur getSolde:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors du calcul du solde'
        });
    }
}


// Generer un recu de paiement
async function genererRecu(req, res) {
    try {
        const { id } = req.params;

        const paiements = await query(
            `SELECT p.*, e.nom as etudiant_nom, e.prenom as etudiant_prenom,
            e.matricule, f.nom as filiere_nom, n.nom as niveau_nom,
            tf.libelle as type_frais_libelle, a.libelle as annee_academique
            FROM paiements p
            JOIN etudiants e ON p.etudiant_id = e.id
            LEFT JOIN filieres f ON e.filiere_id = f.id
            LEFT JOIN niveaux n ON e.niveau_id = n.id
            JOIN types_frais tf ON p.type_frais_id = tf.id
            JOIN annees_academiques a ON p.annee_academique_id = a.id
            WHERE p.id = ?`,
            [id]
        );

        if (paiements.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Paiement non trouve'
            });
        }

        const paiement = paiements[0];

        res.json({
            success: true,
            data: {
                recu: {
                    reference: paiement.reference,
                    date: paiement.date_paiement,
                    etudiant: {
                        matricule: paiement.matricule,
                        nom: paiement.etudiant_nom,
                        prenom: paiement.etudiant_prenom,
                        filiere: paiement.filiere_nom,
                        niveau: paiement.niveau_nom
                    },
                    paiement: {
                        type: paiement.type_frais_libelle,
                        montant: paiement.montant_paye,
                        mode: paiement.mode_paiement,
                        numero_recu: paiement.numero_recu
                    },
                    annee_academique: paiement.annee_academique
                }
            }
        });

    } catch (error) {
        console.error('Erreur genererRecu:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la generation du recu'
        });
    }
}


module.exports = {
    getTous,
    getParEtudiant,
    getTypesFrais,
    getParId,
    enregistrer,
    getSolde,
    genererRecu
};
