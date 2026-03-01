// Service API
// Appels HTTP vers le backend

import axios from 'axios';
import { getToken, removeToken } from './auth';

// Configuration de base
const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL || '/api',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Intercepteur pour ajouter le token
api.interceptors.request.use(
    (config) => {
        const token = getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Intercepteur pour gerer les erreurs
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            removeToken();
            window.location.href = '/connexion';
        }
        return Promise.reject(error);
    }
);

// Authentification
export const authAPI = {
    connexion: (email, mot_de_passe) => 
        api.post('/auth/connexion', { email, mot_de_passe }),
    profil: () => api.get('/auth/profil'),
    changerMotDePasse: (ancien, nouveau) =>
        api.put('/auth/mot-de-passe', { 
            ancien_mot_de_passe: ancien, 
            nouveau_mot_de_passe: nouveau 
        })
};

// Etudiants
export const etudiantsAPI = {
    liste: (params) => api.get('/etudiants', { params }),
    recherche: (params) => api.get('/etudiants/recherche', { params }),
    detail: (id) => api.get(`/etudiants/${id}`),
    creer: (data) => api.post('/etudiants', data),
    modifier: (id, data) => api.put(`/etudiants/${id}`, data),
    supprimer: (id) => api.delete(`/etudiants/${id}`),
    notes: (id) => api.get(`/etudiants/${id}/notes`),
    paiements: (id) => api.get(`/etudiants/${id}/paiements`)
};

// Enseignants
export const enseignantsAPI = {
    liste: () => api.get('/enseignants'),
    detail: (id) => api.get(`/enseignants/${id}`),
    creer: (data) => api.post('/enseignants', data),
    modifier: (id, data) => api.put(`/enseignants/${id}`, data),
    supprimer: (id) => api.delete(`/enseignants/${id}`),
    matieres: (id) => api.get(`/enseignants/${id}/matieres`)
};

// Notes
export const notesAPI = {
    liste: (params) => api.get('/notes', { params }),
    parMatiere: (matiereId) => api.get(`/notes/matiere/${matiereId}`),
    parEtudiant: (etudiantId) => api.get(`/notes/etudiant/${etudiantId}`),
    mesNotes: () => api.get('/notes/mes-notes'),
    saisir: (data) => api.post('/notes', data),
    modifier: (id, data) => api.put(`/notes/${id}`, data),
    supprimer: (id) => api.delete(`/notes/${id}`),
    bulletin: (etudiantId) => api.get(`/notes/bulletin/${etudiantId}`)
};

// Reclamations
export const reclamationsAPI = {
    mesReclamations: () => api.get('/reclamations/mes-reclamations'),
    creer: (data) => api.post('/reclamations', data),
    liste: (params) => api.get('/reclamations', { params }),
    traiter: (id, data) => api.put(`/reclamations/${id}`, data)
};

// Paiements
export const paiementsAPI = {
    liste: (params) => api.get('/paiements', { params }),
    parEtudiant: (etudiantId) => api.get(`/paiements/etudiant/${etudiantId}`),
    typesFrais: () => api.get('/paiements/types'),
    detail: (id) => api.get(`/paiements/${id}`),
    enregistrer: (data) => api.post('/paiements', data),
    solde: (etudiantId) => api.get(`/paiements/etudiant/${etudiantId}/solde`),
    recu: (id) => api.get(`/paiements/recu/${id}`)
};

// Filieres
export const filieresAPI = {
    liste: () => api.get('/filieres'),
    detail: (id) => api.get(`/filieres/${id}`),
    niveaux: (id) => api.get(`/filieres/${id}/niveaux`),
    matieres: (id) => api.get(`/filieres/${id}/matieres`),
    tousNiveaux: () => api.get('/filieres/niveaux/tous'),
    toutesMatieres: () => api.get('/filieres/matieres/toutes')
};

// Dashboard
export const dashboardAPI = {
    stats: () => api.get('/dashboard/stats'),
    effectifs: () => api.get('/dashboard/effectifs'),
    resumePaiements: () => api.get('/dashboard/paiements'),
    recouvrements: () => api.get('/dashboard/recouvrements'),
    enseignant: () => api.get('/dashboard/enseignant'),
    etudiant: () => api.get('/dashboard/etudiant')
};

export default api;
