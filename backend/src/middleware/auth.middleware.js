// Middleware d'authentification JWT
// Verification des tokens et des roles

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'SecretKeyUniv2026BurkinaFaso';


// Verification du token JWT
function verifierToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Token d authentification requis'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.utilisateur = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Token invalide ou expire'
        });
    }
}


// Verification du role administrateur
function estAdmin(req, res, next) {
    if (req.utilisateur && req.utilisateur.role === 'admin') {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: 'Acces reserve aux administrateurs'
        });
    }
}


// Verification du role enseignant
function estEnseignant(req, res, next) {
    if (req.utilisateur && 
        (req.utilisateur.role === 'enseignant' || req.utilisateur.role === 'admin')) {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: 'Acces reserve aux enseignants'
        });
    }
}


// Verification du role etudiant ou superieur
function estEtudiant(req, res, next) {
    if (req.utilisateur && 
        ['etudiant', 'enseignant', 'admin'].includes(req.utilisateur.role)) {
        next();
    } else {
        return res.status(403).json({
            success: false,
            message: 'Acces non autorise'
        });
    }
}


// Generation d'un nouveau token
function genererToken(utilisateur) {
    return jwt.sign(
        {
            id: utilisateur.id,
            email: utilisateur.email,
            role: utilisateur.role
        },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
}


module.exports = {
    verifierToken,
    estAdmin,
    estEnseignant,
    estEtudiant,
    genererToken
};
