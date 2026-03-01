// Routes d'authentification
// Connexion, deconnexion, profil

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verifierToken } = require('../middleware/auth.middleware');


// POST /api/auth/connexion - Connexion utilisateur
router.post('/connexion', authController.connexion);

// POST /api/auth/inscription - Inscription (admin seulement)
router.post('/inscription', verifierToken, authController.inscription);

// GET /api/auth/profil - Obtenir le profil
router.get('/profil', verifierToken, authController.getProfil);

// PUT /api/auth/mot-de-passe - Changer mot de passe
router.put('/mot-de-passe', verifierToken, authController.changerMotDePasse);

// POST /api/auth/deconnexion - Deconnexion
router.post('/deconnexion', verifierToken, authController.deconnexion);


module.exports = router;
