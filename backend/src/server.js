// Serveur principal - API Universite
// Point d'entree de l'application backend

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import des routes
const authRoutes = require('./routes/auth.routes');
const etudiantRoutes = require('./routes/etudiant.routes');
const enseignantRoutes = require('./routes/enseignant.routes');
const noteRoutes = require('./routes/note.routes');
const paiementRoutes = require('./routes/paiement.routes');
const filiereRoutes = require('./routes/filiere.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reclamationRoutes = require('./routes/reclamation.routes');

// Initialisation de l'application
const app = express();
const PORT = process.env.BACKEND_PORT || 3001;

// Trust proxy pour fonctionner derriere NGINX
app.set('trust proxy', 1);

// Middlewares de securite
app.use(helmet());

// Configuration CORS
app.use(cors({
    origin: ['http://localhost', 'http://localhost:3000', 'http://localhost:8080'],
    credentials: true
}));

// Limiteur de requetes (protection DDoS)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requetes par IP
    message: {
        success: false,
        message: 'Trop de requetes. Reessayez dans 15 minutes.'
    }
});
app.use(limiter);

// Parser JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Routes de l'API
app.use('/api/auth', authRoutes);
app.use('/api/etudiants', etudiantRoutes);
app.use('/api/enseignants', enseignantRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/paiements', paiementRoutes);
app.use('/api/filieres', filiereRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reclamations', reclamationRoutes);


// Route de test
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'API Universite operationnelle',
        timestamp: new Date().toISOString()
    });
});


// Route par defaut
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'Bienvenue sur l API de gestion universitaire',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            etudiants: '/api/etudiants',
            enseignants: '/api/enseignants',
            notes: '/api/notes',
            paiements: '/api/paiements',
            filieres: '/api/filieres',
            dashboard: '/api/dashboard'
        }
    });
});


// Gestion des erreurs 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route non trouvee'
    });
});


// Gestion globale des erreurs
app.use((err, req, res, next) => {
    console.error('Erreur serveur:', err);
    res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur'
    });
});


// Demarrage du serveur
app.listen(PORT, '0.0.0.0', () => {
    console.log('=================================');
    console.log('API Universite Burkina Faso');
    console.log('=================================');
    console.log(`Serveur demarre sur le port ${PORT}`);
    console.log(`Environnement: ${process.env.NODE_ENV || 'development'}`);
    console.log('=================================');
});

module.exports = app;
