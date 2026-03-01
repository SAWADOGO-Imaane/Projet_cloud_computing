// Routes de gestion des enseignants
// CRUD complet pour les enseignants

const express = require('express');
const router = express.Router();
const enseignantController = require('../controllers/enseignant.controller');
const { verifierToken, estAdmin, estEnseignant } = require('../middleware/auth.middleware');


// GET /api/enseignants - Liste tous les enseignants
router.get('/', verifierToken, enseignantController.getTous);

// GET /api/enseignants/:id - Obtenir un enseignant par ID
router.get('/:id', verifierToken, enseignantController.getParId);

// POST /api/enseignants - Creer un nouvel enseignant
router.post('/', verifierToken, estAdmin, enseignantController.creer);

// PUT /api/enseignants/:id - Modifier un enseignant
router.put('/:id', verifierToken, estAdmin, enseignantController.modifier);

// DELETE /api/enseignants/:id - Supprimer un enseignant
router.delete('/:id', verifierToken, estAdmin, enseignantController.supprimer);

// GET /api/enseignants/:id/matieres - Matieres d'un enseignant
router.get('/:id/matieres', verifierToken, enseignantController.getMatieres);


module.exports = router;
