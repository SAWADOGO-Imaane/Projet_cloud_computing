// Routes de gestion des notes
// Saisie et consultation des notes

const express = require('express');
const router = express.Router();
const noteController = require('../controllers/note.controller');
const { verifierToken, estEnseignant } = require('../middleware/auth.middleware');


// GET /api/notes/mes-notes - Notes de l'etudiant connecte
router.get('/mes-notes', verifierToken, noteController.getMesNotes);

// GET /api/notes - Liste toutes les notes (admin/enseignant)
router.get('/', verifierToken, estEnseignant, noteController.getTous);

// GET /api/notes/matiere/:matiereId - Notes par matiere
router.get('/matiere/:matiereId', verifierToken, estEnseignant, noteController.getParMatiere);

// GET /api/notes/etudiant/:etudiantId - Notes d'un etudiant
router.get('/etudiant/:etudiantId', verifierToken, noteController.getParEtudiant);

// POST /api/notes - Saisir une note
router.post('/', verifierToken, estEnseignant, noteController.saisir);

// PUT /api/notes/:id - Modifier une note
router.put('/:id', verifierToken, estEnseignant, noteController.modifier);

// DELETE /api/notes/:id - Supprimer une note
router.delete('/:id', verifierToken, estEnseignant, noteController.supprimer);

// GET /api/notes/bulletin/:etudiantId - Generer bulletin
router.get('/bulletin/:etudiantId', verifierToken, noteController.genererBulletin);


module.exports = router;
