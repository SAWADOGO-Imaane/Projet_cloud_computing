// Composant principal de l'application
// Gestion du routing et de l'authentification

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Etudiants from './pages/Etudiants';
import Enseignants from './pages/Enseignants';
import Notes from './pages/Notes';
import Paiements from './pages/Paiements';

// Composants
import Layout from './components/Layout';

// Services
import { getToken, removeToken } from './services/auth';


function App() {
    const [utilisateur, setUtilisateur] = useState(null);
    const [chargement, setChargement] = useState(true);

    useEffect(() => {
        // Verification du token au demarrage
        const token = getToken();
        if (token) {
            const userData = localStorage.getItem('utilisateur');
            if (userData) {
                setUtilisateur(JSON.parse(userData));
            }
        }
        setChargement(false);
    }, []);

    const handleConnexion = (data) => {
        setUtilisateur(data.utilisateur);
        localStorage.setItem('utilisateur', JSON.stringify(data.utilisateur));
    };

    const handleDeconnexion = () => {
        removeToken();
        localStorage.removeItem('utilisateur');
        setUtilisateur(null);
    };

    if (chargement) {
        return (
            <div className="chargement">
                <p>Chargement...</p>
            </div>
        );
    }

    return (
        <BrowserRouter>
            <Routes>
                {/* Route de connexion */}
                <Route 
                    path="/connexion" 
                    element={
                        utilisateur ? 
                        <Navigate to="/dashboard" /> : 
                        <Login onConnexion={handleConnexion} />
                    } 
                />

                {/* Routes protegees */}
                {utilisateur ? (
                    <Route element={<Layout utilisateur={utilisateur} onDeconnexion={handleDeconnexion} />}>
                        <Route path="/dashboard" element={<Dashboard utilisateur={utilisateur} />} />
                        <Route path="/etudiants" element={<Etudiants utilisateur={utilisateur} />} />
                        <Route path="/enseignants" element={<Enseignants utilisateur={utilisateur} />} />
                        <Route path="/notes" element={<Notes utilisateur={utilisateur} />} />
                        <Route path="/paiements" element={<Paiements utilisateur={utilisateur} />} />
                        <Route path="*" element={<Navigate to="/dashboard" />} />
                    </Route>
                ) : (
                    <Route path="*" element={<Navigate to="/connexion" />} />
                )}
            </Routes>
        </BrowserRouter>
    );
}

export default App;
