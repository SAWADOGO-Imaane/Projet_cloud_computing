// Routes de gestion des paiements
// Enregistrement et suivi des frais

const express = require('express');
const router = express.Router();
const paiementController = require('../controllers/paiement.controller');
const { verifierToken, estAdmin, estEnseignant } = require('../middleware/auth.middleware');


// GET /api/paiements - Liste tous les paiements
router.get('/', verifierToken, estAdmin, paiementController.getTous);

// GET /api/paiements/etudiant/:etudiantId - Paiements d'un etudiant
router.get('/etudiant/:etudiantId', verifierToken, paiementController.getParEtudiant);

// GET /api/paiements/types - Types de frais disponibles
router.get('/types', verifierToken, paiementController.getTypesFrais);

// GET /api/paiements/:id - Details d'un paiement
router.get('/:id', verifierToken, paiementController.getParId);

// POST /api/paiements - Enregistrer un paiement
router.post('/', verifierToken, estAdmin, paiementController.enregistrer);

// GET /api/paiements/etudiant/:etudiantId/solde - Solde d'un etudiant
router.get('/etudiant/:etudiantId/solde', verifierToken, paiementController.getSolde);

// GET /api/paiements/recu/:id - Generer un recu
router.get('/recu/:id', verifierToken, paiementController.genererRecu);


module.exports = router;
