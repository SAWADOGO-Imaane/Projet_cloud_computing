// Routes de gestion des etudiants
// CRUD complet pour les etudiants

const express = require('express');
const router = express.Router();
const etudiantController = require('../controllers/etudiant.controller');
const { verifierToken, estAdmin, estEnseignant } = require('../middleware/auth.middleware');
const { auditAction } = require('../middleware/iam.middleware');


// GET /api/etudiants - Liste tous les etudiants
router.get('/', verifierToken, estEnseignant, etudiantController.getTous);

// GET /api/etudiants/recherche - Rechercher des etudiants
router.get('/recherche', verifierToken, estEnseignant, etudiantController.rechercher);

// GET /api/etudiants/:id - Obtenir un etudiant par ID
router.get('/:id', verifierToken, etudiantController.getParId);

// POST /api/etudiants - Creer un nouvel etudiant (avec audit)
router.post('/', verifierToken, estAdmin, auditAction('CREER', 'etudiant'), etudiantController.creer);

// PUT /api/etudiants/:id - Modifier un etudiant (avec audit)
router.put('/:id', verifierToken, estAdmin, auditAction('MODIFIER', 'etudiant'), etudiantController.modifier);

// DELETE /api/etudiants/:id - Supprimer un etudiant (avec audit)
router.delete('/:id', verifierToken, estAdmin, auditAction('SUPPRIMER', 'etudiant'), etudiantController.supprimer);

// GET /api/etudiants/:id/notes - Notes d'un etudiant
router.get('/:id/notes', verifierToken, etudiantController.getNotes);

// GET /api/etudiants/:id/paiements - Paiements d'un etudiant
router.get('/:id/paiements', verifierToken, etudiantController.getPaiements);


module.exports = router;
