// Service d'authentification via Nextcloud
// SSO avec Nextcloud comme fournisseur d'identite

const axios = require('axios');

// Configuration Nextcloud
const NEXTCLOUD_URL = process.env.NEXTCLOUD_URL || 'http://nextcloud';
const NEXTCLOUD_INTERNAL_URL = process.env.NEXTCLOUD_INTERNAL_URL || 'http://nextcloud';

// Mapping des groupes Nextcloud vers les roles application
const GROUP_TO_ROLE = {
    'admin': 'admin',
    'enseignant': 'enseignant',
    'etudiant': 'etudiant'
};


// Authentifier un utilisateur via Nextcloud
async function authentifierNextcloud(identifiant, motDePasse) {
    try {
        // Encoder les credentials en Base64
        const credentials = Buffer.from(`${identifiant}:${motDePasse}`).toString('base64');
        
        // Appeler l'API OCS de Nextcloud
        const response = await axios.get(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/user?format=json`,
            {
                headers: {
                    'Authorization': `Basic ${credentials}`,
                    'OCS-APIRequest': 'true'
                },
                timeout: 30000
            }
        );

        if (response.data?.ocs?.meta?.status === 'ok') {
            const userData = response.data.ocs.data;
            
            // Determiner le role basé sur les groupes Nextcloud
            const groupes = userData.groups || [];
            let role = 'etudiant'; // Role par defaut
            
            // Priorite: admin > enseignant > etudiant
            if (groupes.includes('admin')) {
                role = 'admin';
            } else if (groupes.includes('enseignant')) {
                role = 'enseignant';
            } else if (groupes.includes('etudiant')) {
                role = 'etudiant';
            }

            return {
                success: true,
                utilisateur: {
                    nextcloud_id: userData.id,
                    email: userData.email || `${userData.id}@universite.bf`,
                    nom_complet: userData.displayname || userData['display-name'],
                    role: role,
                    groupes: groupes,
                    actif: userData.enabled
                }
            };
        }

        return {
            success: false,
            message: 'Authentification echouee'
        };

    } catch (error) {
        if (error.response?.status === 401) {
            return {
                success: false,
                message: 'Identifiant ou mot de passe incorrect'
            };
        }
        
        console.error('Erreur auth Nextcloud:', error.message);
        return {
            success: false,
            message: 'Erreur de connexion au serveur d\'authentification'
        };
    }
}


// Obtenir les informations d'un utilisateur Nextcloud
async function getUtilisateurNextcloud(identifiant, motDePasseAdmin) {
    try {
        const credentials = Buffer.from(`admin_univ:${motDePasseAdmin}`).toString('base64');
        
        const response = await axios.get(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/users/${identifiant}?format=json`,
            {
                headers: {
                    'Authorization': `Basic ${credentials}`,
                    'OCS-APIRequest': 'true'
                },
                timeout: 10000
            }
        );

        if (response.data?.ocs?.meta?.status === 'ok') {
            return {
                success: true,
                data: response.data.ocs.data
            };
        }

        return { success: false };

    } catch (error) {
        console.error('Erreur get user Nextcloud:', error.message);
        return { success: false };
    }
}


// Lister tous les utilisateurs d'un groupe Nextcloud
async function listerUtilisateursGroupe(groupe, adminCredentials) {
    try {
        const response = await axios.get(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/groups/${groupe}?format=json`,
            {
                headers: {
                    'Authorization': `Basic ${adminCredentials}`,
                    'OCS-APIRequest': 'true'
                },
                timeout: 10000
            }
        );

        if (response.data?.ocs?.meta?.status === 'ok') {
            return {
                success: true,
                utilisateurs: response.data.ocs.data.users || []
            };
        }

        return { success: false, utilisateurs: [] };

    } catch (error) {
        console.error('Erreur liste groupe Nextcloud:', error.message);
        return { success: false, utilisateurs: [] };
    }
}


// Creer un utilisateur dans Nextcloud
async function creerUtilisateurNextcloud(utilisateur, motDePasse, groupe, adminCredentials) {
    try {
        const response = await axios.post(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/users?format=json`,
            `userid=${utilisateur}&password=${motDePasse}&groups[]=${groupe}`,
            {
                headers: {
                    'Authorization': `Basic ${adminCredentials}`,
                    'OCS-APIRequest': 'true',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 10000
            }
        );

        return {
            success: response.data?.ocs?.meta?.status === 'ok',
            message: response.data?.ocs?.meta?.message
        };

    } catch (error) {
        console.error('Erreur creation user Nextcloud:', error.message);
        return {
            success: false,
            message: error.response?.data?.ocs?.meta?.message || 'Erreur creation'
        };
    }
}


// Supprimer un utilisateur Nextcloud
async function supprimerUtilisateurNextcloud(identifiant, adminCredentials) {
    try {
        const response = await axios.delete(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/users/${identifiant}?format=json`,
            {
                headers: {
                    'Authorization': `Basic ${adminCredentials}`,
                    'OCS-APIRequest': 'true'
                },
                timeout: 10000
            }
        );

        return {
            success: response.data?.ocs?.meta?.status === 'ok'
        };

    } catch (error) {
        console.error('Erreur suppression user Nextcloud:', error.message);
        return { success: false };
    }
}


// Ajouter un utilisateur a un groupe
async function ajouterAuGroupe(identifiant, groupe, adminCredentials) {
    try {
        const response = await axios.post(
            `${NEXTCLOUD_INTERNAL_URL}/ocs/v2.php/cloud/users/${identifiant}/groups?format=json`,
            `groupid=${groupe}`,
            {
                headers: {
                    'Authorization': `Basic ${adminCredentials}`,
                    'OCS-APIRequest': 'true',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                timeout: 10000
            }
        );

        return {
            success: response.data?.ocs?.meta?.status === 'ok'
        };

    } catch (error) {
        console.error('Erreur ajout groupe Nextcloud:', error.message);
        return { success: false };
    }
}


module.exports = {
    authentifierNextcloud,
    getUtilisateurNextcloud,
    listerUtilisateursGroupe,
    creerUtilisateurNextcloud,
    supprimerUtilisateurNextcloud,
    ajouterAuGroupe,
    GROUP_TO_ROLE
};
