// Middleware IAM (Identity and Access Management)
// Gestion avancee des permissions et audit

const { query } = require('../config/database');

// Matrice des permissions par role
const PERMISSIONS = {
    admin: {
        // Etudiants
        'etudiants:lire': true,
        'etudiants:creer': true,
        'etudiants:modifier': true,
        'etudiants:supprimer': true,
        // Enseignants
        'enseignants:lire': true,
        'enseignants:creer': true,
        'enseignants:modifier': true,
        'enseignants:supprimer': true,
        // Notes
        'notes:lire': true,
        'notes:creer': true,
        'notes:modifier': true,
        'notes:supprimer': true,
        // Paiements
        'paiements:lire': true,
        'paiements:creer': true,
        'paiements:modifier': true,
        // Reclamations
        'reclamations:lire': true,
        'reclamations:traiter': true,
        // Dashboard
        'dashboard:admin': true,
        'dashboard:stats': true,
        // Configuration
        'config:lire': true,
        'config:modifier': true
    },
    enseignant: {
        // Etudiants (lecture seule de ses etudiants)
        'etudiants:lire': true,
        'etudiants:creer': false,
        'etudiants:modifier': false,
        'etudiants:supprimer': false,
        // Enseignants
        'enseignants:lire': true,
        'enseignants:creer': false,
        'enseignants:modifier': false,
        'enseignants:supprimer': false,
        // Notes (ses matieres uniquement)
        'notes:lire': true,
        'notes:creer': true,
        'notes:modifier': true,
        'notes:supprimer': false,
        // Paiements
        'paiements:lire': false,
        'paiements:creer': false,
        'paiements:modifier': false,
        // Reclamations (ses matieres)
        'reclamations:lire': true,
        'reclamations:traiter': true,
        // Dashboard
        'dashboard:admin': false,
        'dashboard:stats': true,
        // Configuration
        'config:lire': false,
        'config:modifier': false
    },
    etudiant: {
        // Etudiants (son profil uniquement)
        'etudiants:lire': 'self',
        'etudiants:creer': false,
        'etudiants:modifier': false,
        'etudiants:supprimer': false,
        // Enseignants
        'enseignants:lire': false,
        'enseignants:creer': false,
        'enseignants:modifier': false,
        'enseignants:supprimer': false,
        // Notes (ses notes uniquement)
        'notes:lire': 'self',
        'notes:creer': false,
        'notes:modifier': false,
        'notes:supprimer': false,
        // Paiements (ses paiements)
        'paiements:lire': 'self',
        'paiements:creer': false,
        'paiements:modifier': false,
        // Reclamations (les siennes)
        'reclamations:lire': 'self',
        'reclamations:traiter': false,
        // Dashboard
        'dashboard:admin': false,
        'dashboard:stats': false,
        // Configuration
        'config:lire': false,
        'config:modifier': false
    }
};


// Verifier si un utilisateur a une permission
function aPermission(role, permission) {
    if (!PERMISSIONS[role]) {
        return false;
    }
    return PERMISSIONS[role][permission] || false;
}


// Middleware de verification des permissions
function verifierPermission(permission) {
    return (req, res, next) => {
        const utilisateur = req.utilisateur;
        
        if (!utilisateur) {
            return res.status(401).json({
                success: false,
                message: 'Authentification requise'
            });
        }

        const perm = aPermission(utilisateur.role, permission);
        
        if (perm === true) {
            // Permission totale
            next();
        } else if (perm === 'self') {
            // Permission limitee a ses propres ressources
            req.permissionSelf = true;
            next();
        } else {
            // Enregistrer tentative d'acces non autorise
            logAudit(utilisateur.id, 'ACCES_REFUSE', permission, req.ip);
            
            return res.status(403).json({
                success: false,
                message: 'Permission refusee'
            });
        }
    };
}


// Enregistrer les actions dans un log d'audit
async function logAudit(utilisateur_id, action, ressource, ip_address, details = null) {
    try {
        await query(
            `INSERT INTO audit_logs (utilisateur_id, action, ressource, ip_address, details, date_action)
             VALUES (?, ?, ?, ?, ?, NOW())`,
            [utilisateur_id, action, ressource, ip_address, details ? JSON.stringify(details) : null]
        );
    } catch (error) {
        console.error('Erreur log audit:', error.message);
        // Ne pas bloquer l'operation si l'audit echoue
    }
}


// Middleware pour enregistrer les actions sensibles
function auditAction(action, ressource) {
    return async (req, res, next) => {
        const utilisateur = req.utilisateur;
        const ip = req.ip || req.connection.remoteAddress;
        
        // Sauvegarder la fonction res.json originale
        const originalJson = res.json.bind(res);
        
        // Intercepter la reponse pour logger apres execution
        res.json = function(data) {
            // Logger l'action avec le resultat
            if (data.success) {
                logAudit(
                    utilisateur?.id, 
                    action, 
                    ressource, 
                    ip, 
                    { 
                        method: req.method,
                        path: req.originalUrl,
                        body_keys: Object.keys(req.body || {}),
                        success: true
                    }
                );
            }
            return originalJson(data);
        };
        
        next();
    };
}


// Obtenir les permissions d'un role
function getPermissions(role) {
    return PERMISSIONS[role] || {};
}


// Verifier plusieurs permissions (OR)
function verifierUnePermission(...permissions) {
    return (req, res, next) => {
        const utilisateur = req.utilisateur;
        
        if (!utilisateur) {
            return res.status(401).json({
                success: false,
                message: 'Authentification requise'
            });
        }

        const aUnePermission = permissions.some(perm => {
            const p = aPermission(utilisateur.role, perm);
            return p === true || p === 'self';
        });

        if (aUnePermission) {
            next();
        } else {
            return res.status(403).json({
                success: false,
                message: 'Permission refusee'
            });
        }
    };
}


module.exports = {
    PERMISSIONS,
    aPermission,
    verifierPermission,
    logAudit,
    auditAction,
    getPermissions,
    verifierUnePermission
};
