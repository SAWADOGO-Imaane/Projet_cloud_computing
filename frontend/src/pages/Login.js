// Page de connexion

import React, { useState } from 'react';
import { authAPI } from '../services/api';
import { setToken } from '../services/auth';

function Login({ onConnexion }) {
    const [email, setEmail] = useState('');
    const [motDePasse, setMotDePasse] = useState('');
    const [erreur, setErreur] = useState('');
    const [chargement, setChargement] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');
        setChargement(true);

        try {
            const response = await authAPI.connexion(email, motDePasse);
            
            if (response.data.success) {
                setToken(response.data.data.token);
                onConnexion(response.data.data);
            } else {
                setErreur(response.data.message || 'Erreur de connexion');
            }
        } catch (error) {
            if (error.response) {
                setErreur(error.response.data.message || 'Email ou mot de passe incorrect');
            } else {
                setErreur('Erreur de connexion au serveur');
            }
        } finally {
            setChargement(false);
        }
    };

    return (
        <div className="page-connexion">
            <form className="formulaire-connexion" onSubmit={handleSubmit}>
                <h1>Universite BF</h1>
                <p className="sous-titre">Systeme de Gestion Universitaire</p>

                {erreur && <div className="erreur">{erreur}</div>}

                <div className="groupe-champ">
                    <label htmlFor="email">Identifiant</label>
                    <input
                        type="text"
                        id="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Votre identifiant Nextcloud"
                        required
                    />
                </div>

                <div className="groupe-champ">
                    <label htmlFor="motDePasse">Mot de passe</label>
                    <input
                        type="password"
                        id="motDePasse"
                        value={motDePasse}
                        onChange={(e) => setMotDePasse(e.target.value)}
                        placeholder="Votre mot de passe"
                        required
                    />
                </div>

                <button 
                    type="submit" 
                    className="btn btn-primaire"
                    disabled={chargement}
                >
                    {chargement ? 'Connexion...' : 'Se connecter'}
                </button>

                <p style={{ marginTop: '20px', fontSize: '0.85rem', color: '#666', textAlign: 'center' }}>
                    Contactez l'administrateur si vous avez oublie vos identifiants
                </p>
            </form>
        </div>
    );
}

export default Login;
