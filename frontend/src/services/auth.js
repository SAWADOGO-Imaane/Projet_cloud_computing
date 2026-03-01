// Service d'authentification
// Gestion du token JWT

const TOKEN_KEY = 'token_universite';

// Sauvegarder le token
export function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

// Recuperer le token
export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

// Supprimer le token
export function removeToken() {
    localStorage.removeItem(TOKEN_KEY);
}

// Verifier si l'utilisateur est connecte
export function estConnecte() {
    const token = getToken();
    if (!token) return false;

    // Verification basique de l'expiration
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}
