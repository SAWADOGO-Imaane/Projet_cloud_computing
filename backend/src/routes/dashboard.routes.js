// Routes du tableau de bord
// Statistiques et indicateurs

const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { verifierToken, estAdmin, estEnseignant } = require('../middleware/auth.middleware');


// GET /api/dashboard/stats - Statistiques generales (admin)
router.get('/stats', verifierToken, estAdmin, dashboardController.getStatistiques);

// GET /api/dashboard/effectifs - Effectifs par filiere
router.get('/effectifs', verifierToken, estAdmin, dashboardController.getEffectifs);

// GET /api/dashboard/paiements - Resume des paiements
router.get('/paiements', verifierToken, estAdmin, dashboardController.getResumePaiements);

// GET /api/dashboard/recouvrements - Taux de recouvrement
router.get('/recouvrements', verifierToken, estAdmin, dashboardController.getRecouvrements);

// GET /api/dashboard/enseignant - Dashboard enseignant
router.get('/enseignant', verifierToken, estEnseignant, dashboardController.getDashboardEnseignant);

// GET /api/dashboard/etudiant - Dashboard etudiant
router.get('/etudiant', verifierToken, dashboardController.getDashboardEtudiant);


module.exports = router;
