// Routes de gestion des reclamations
// Reclamations des etudiants sur leurs notes

const express = require('express');
const router = express.Router();
const reclamationController = require('../controllers/reclamation.controller');
const { verifierToken, estEnseignant } = require('../middleware/auth.middleware');


// POST /api/reclamations - Creer une reclamation (etudiant)
router.post('/', verifierToken, reclamationController.creer);

// GET /api/reclamations/mes-reclamations - Obtenir mes reclamations (etudiant)
router.get('/mes-reclamations', verifierToken, reclamationController.getMesReclamations);

// GET /api/reclamations - Toutes les reclamations (admin/enseignant)
router.get('/', verifierToken, estEnseignant, reclamationController.getTous);

// PUT /api/reclamations/:id - Traiter une reclamation (admin/enseignant)
router.put('/:id', verifierToken, estEnseignant, reclamationController.traiter);


module.exports = router;
