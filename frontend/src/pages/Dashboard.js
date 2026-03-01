// Page Tableau de bord

import React, { useState, useEffect } from 'react';
import { dashboardAPI } from '../services/api';

function Dashboard({ utilisateur }) {
    const [stats, setStats] = useState(null);
    const [effectifs, setEffectifs] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');

    useEffect(() => {
        chargerDonnees();
    }, [utilisateur]);

    const chargerDonnees = async () => {
        try {
            setChargement(true);
            
            if (utilisateur.role === 'admin') {
                const [statsRes, effectifsRes] = await Promise.all([
                    dashboardAPI.stats(),
                    dashboardAPI.effectifs()
                ]);
                setStats(statsRes.data.data);
                setEffectifs(effectifsRes.data.data);
            } else if (utilisateur.role === 'enseignant') {
                const res = await dashboardAPI.enseignant();
                setStats(res.data.data);
            } else {
                const res = await dashboardAPI.etudiant();
                setStats(res.data.data);
            }
        } catch (error) {
            setErreur('Erreur lors du chargement des donnees');
            console.error(error);
        } finally {
            setChargement(false);
        }
    };

    if (chargement) {
        return <div className="chargement">Chargement...</div>;
    }

    if (erreur) {
        return <div className="message-erreur">{erreur}</div>;
    }

    // Dashboard Admin
    if (utilisateur.role === 'admin' && stats) {
        return (
            <div>
                <div className="entete-page">
                    <h1>Tableau de bord</h1>
                </div>

                <div className="grille-stats">
                    <div className="carte-stat">
                        <h3>Total Etudiants</h3>
                        <div className="valeur">{stats.etudiants}</div>
                    </div>
                    <div className="carte-stat">
                        <h3>Enseignants</h3>
                        <div className="valeur">{stats.enseignants}</div>
                    </div>
                    <div className="carte-stat">
                        <h3>Filieres</h3>
                        <div className="valeur">{stats.filieres}</div>
                    </div>
                    <div className="carte-stat">
                        <h3>Paiements (FCFA)</h3>
                        <div className="valeur">{stats.paiements_total?.toLocaleString()}</div>
                    </div>
                </div>

                <div className="carte">
                    <div className="carte-entete">
                        <h2>Effectifs par filiere</h2>
                    </div>
                    <div className="carte-corps">
                        <table className="tableau">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Filiere</th>
                                    <th>Effectif</th>
                                </tr>
                            </thead>
                            <tbody>
                                {effectifs.map((filiere, index) => (
                                    <tr key={index}>
                                        <td>{filiere.code}</td>
                                        <td>{filiere.filiere}</td>
                                        <td>{filiere.effectif}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    }

    // Dashboard Enseignant
    if (utilisateur.role === 'enseignant' && stats) {
        return (
            <div>
                <div className="entete-page">
                    <h1>Mon espace enseignant</h1>
                </div>

                <div className="grille-stats">
                    <div className="carte-stat">
                        <h3>Mes matieres</h3>
                        <div className="valeur">{stats.matieres?.length || 0}</div>
                    </div>
                    <div className="carte-stat">
                        <h3>Notes saisies</h3>
                        <div className="valeur">{stats.notes_saisies || 0}</div>
                    </div>
                </div>

                <div className="carte">
                    <div className="carte-entete">
                        <h2>Mes matieres</h2>
                    </div>
                    <div className="carte-corps">
                        {stats.matieres && stats.matieres.length > 0 ? (
                            <table className="tableau">
                                <thead>
                                    <tr>
                                        <th>Code</th>
                                        <th>Matiere</th>
                                        <th>Filiere</th>
                                        <th>Niveau</th>
                                        <th>Etudiants</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.matieres.map((matiere, index) => (
                                        <tr key={index}>
                                            <td>{matiere.code}</td>
                                            <td>{matiere.nom}</td>
                                            <td>{matiere.filiere_nom}</td>
                                            <td>{matiere.niveau_nom}</td>
                                            <td>{matiere.nb_etudiants}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="vide">Aucune matiere assignee</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Dashboard Etudiant
    if (utilisateur.role === 'etudiant' && stats) {
        return (
            <div>
                <div className="entete-page">
                    <h1>Mon espace etudiant</h1>
                </div>

                {stats.etudiant && (
                    <div className="carte" style={{ marginBottom: '20px' }}>
                        <div className="carte-corps">
                            <p><strong>Matricule:</strong> {stats.etudiant.matricule}</p>
                            <p><strong>Nom:</strong> {stats.etudiant.nom} {stats.etudiant.prenom}</p>
                            <p><strong>Filiere:</strong> {stats.etudiant.filiere_nom}</p>
                            <p><strong>Niveau:</strong> {stats.etudiant.niveau_nom}</p>
                        </div>
                    </div>
                )}

                <div className="grille-stats">
                    <div className="carte-stat">
                        <h3>Moyenne generale</h3>
                        <div className="valeur">{stats.moyenne || '-'}</div>
                    </div>
                    <div className="carte-stat">
                        <h3>Solde frais (FCFA)</h3>
                        <div className="valeur" style={{ color: stats.solde_frais > 0 ? '#ef2b2d' : '#1a5f2a' }}>
                            {stats.solde_frais?.toLocaleString() || 0}
                        </div>
                    </div>
                </div>

                <div className="carte">
                    <div className="carte-entete">
                        <h2>Mes notes</h2>
                    </div>
                    <div className="carte-corps">
                        {stats.notes && stats.notes.length > 0 ? (
                            <table className="tableau">
                                <thead>
                                    <tr>
                                        <th>Code</th>
                                        <th>Matiere</th>
                                        <th>CC</th>
                                        <th>Examen</th>
                                        <th>Finale</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.notes.map((note, index) => (
                                        <tr key={index}>
                                            <td>{note.matiere_code}</td>
                                            <td>{note.matiere_nom}</td>
                                            <td>{note.note_cc || '-'}</td>
                                            <td>{note.note_examen || '-'}</td>
                                            <td><strong>{note.note_finale || '-'}</strong></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="vide">Aucune note disponible</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return <div className="vide">Aucune donnee disponible</div>;
}

export default Dashboard;
