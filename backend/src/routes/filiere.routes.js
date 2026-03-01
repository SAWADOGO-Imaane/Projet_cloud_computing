// Routes de gestion des filieres
// Filieres, niveaux et matieres

const express = require('express');
const router = express.Router();
const filiereController = require('../controllers/filiere.controller');
const { verifierToken, estAdmin } = require('../middleware/auth.middleware');


// Routes specifiques AVANT les routes parametrees
// GET /api/filieres/niveaux/tous - Tous les niveaux
router.get('/niveaux/tous', verifierToken, filiereController.getTousNiveaux);

// GET /api/filieres/matieres/toutes - Toutes les matieres
router.get('/matieres/toutes', verifierToken, filiereController.getToutesMatieres);

// GET /api/filieres - Liste toutes les filieres
router.get('/', verifierToken, filiereController.getToutesFilieres);

// POST /api/filieres - Creer une filiere
router.post('/', verifierToken, estAdmin, filiereController.creerFiliere);

// GET /api/filieres/:id - Obtenir une filiere
router.get('/:id', verifierToken, filiereController.getFiliereParId);

// GET /api/filieres/:id/niveaux - Niveaux d'une filiere
router.get('/:id/niveaux', verifierToken, filiereController.getNiveaux);

// GET /api/filieres/:id/matieres - Matieres d'une filiere
router.get('/:id/matieres', verifierToken, filiereController.getMatieres);


module.exports = router;
