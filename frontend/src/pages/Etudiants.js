// Page de gestion des etudiants

import React, { useState, useEffect } from 'react';
import { etudiantsAPI, filieresAPI } from '../services/api';

function Etudiants({ utilisateur }) {
    const [etudiants, setEtudiants] = useState([]);
    const [filieres, setFilieres] = useState([]);
    const [niveaux, setNiveaux] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [recherche, setRecherche] = useState('');
    const [filtreFiliere, setFiltreFiliere] = useState('');
    const [modal, setModal] = useState(false);
    const [etudiantEdit, setEtudiantEdit] = useState(null);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    // Formulaire
    const [formData, setFormData] = useState({
        matricule: '',
        nom: '',
        prenom: '',
        date_naissance: '',
        lieu_naissance: '',
        sexe: 'M',
        telephone: '',
        email: '',
        filiere_id: '',
        niveau_id: '',
        annee_inscription: new Date().getFullYear()
    });

    useEffect(() => {
        chargerDonnees();
    }, []);

    const chargerDonnees = async () => {
        try {
            setChargement(true);
            const [etudRes, filRes, nivRes] = await Promise.all([
                etudiantsAPI.liste(),
                filieresAPI.liste(),
                filieresAPI.tousNiveaux()
            ]);
            setEtudiants(etudRes.data.data);
            setFilieres(filRes.data.data);
            setNiveaux(nivRes.data.data);
        } catch (error) {
            setErreur('Erreur lors du chargement');
        } finally {
            setChargement(false);
        }
    };

    const handleRecherche = async () => {
        try {
            setChargement(true);
            const params = { terme: recherche };
            if (filtreFiliere) params.filiere_id = filtreFiliere;
            const res = await etudiantsAPI.recherche(params);
            setEtudiants(res.data.data);
        } catch (error) {
            setErreur('Erreur lors de la recherche');
        } finally {
            setChargement(false);
        }
    };

    const ouvrirModal = (etudiant = null) => {
        if (etudiant) {
            setEtudiantEdit(etudiant);
            setFormData({
                matricule: etudiant.matricule,
                nom: etudiant.nom,
                prenom: etudiant.prenom,
                date_naissance: etudiant.date_naissance?.split('T')[0] || '',
                lieu_naissance: etudiant.lieu_naissance || '',
                sexe: etudiant.sexe,
                telephone: etudiant.telephone || '',
                email: '',
                filiere_id: etudiant.filiere_id || '',
                niveau_id: etudiant.niveau_id || '',
                annee_inscription: etudiant.annee_inscription || new Date().getFullYear()
            });
        } else {
            setEtudiantEdit(null);
            setFormData({
                matricule: '',
                nom: '',
                prenom: '',
                date_naissance: '',
                lieu_naissance: '',
                sexe: 'M',
                telephone: '',
                email: '',
                filiere_id: '',
                niveau_id: '',
                annee_inscription: new Date().getFullYear()
            });
        }
        setModal(true);
    };

    const fermerModal = () => {
        setModal(false);
        setEtudiantEdit(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');
        setMessage('');

        try {
            if (etudiantEdit) {
                await etudiantsAPI.modifier(etudiantEdit.id, formData);
                setMessage('Etudiant modifie avec succes');
            } else {
                await etudiantsAPI.creer(formData);
                setMessage('Etudiant cree avec succes');
            }
            fermerModal();
            chargerDonnees();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de l\'enregistrement');
        }
    };

    const handleSupprimer = async (id) => {
        if (!window.confirm('Etes-vous sur de vouloir supprimer cet etudiant?')) return;

        try {
            await etudiantsAPI.supprimer(id);
            setMessage('Etudiant supprime avec succes');
            chargerDonnees();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de la suppression');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div>
            <div className="entete-page">
                <h1>Gestion des Etudiants</h1>
                {utilisateur.role === 'admin' && (
                    <button className="btn btn-primaire" onClick={() => ouvrirModal()}>
                        Nouvel etudiant
                    </button>
                )}
            </div>

            {message && <div className="message-succes">{message}</div>}
            {erreur && <div className="message-erreur">{erreur}</div>}

            <div className="barre-recherche">
                <input
                    type="text"
                    placeholder="Rechercher par nom, prenom ou matricule..."
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                />
                <select value={filtreFiliere} onChange={(e) => setFiltreFiliere(e.target.value)}>
                    <option value="">Toutes les filieres</option>
                    {filieres.map(f => (
                        <option key={f.id} value={f.id}>{f.nom}</option>
                    ))}
                </select>
                <button className="btn btn-secondaire" onClick={handleRecherche}>
                    Rechercher
                </button>
            </div>

            <div className="carte">
                <div className="carte-corps">
                    {chargement ? (
                        <p className="vide">Chargement...</p>
                    ) : etudiants.length === 0 ? (
                        <p className="vide">Aucun etudiant trouve</p>
                    ) : (
                        <table className="tableau">
                            <thead>
                                <tr>
                                    <th>Matricule</th>
                                    <th>Nom</th>
                                    <th>Prenom</th>
                                    <th>Filiere</th>
                                    <th>Niveau</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {etudiants.map(etudiant => (
                                    <tr key={etudiant.id}>
                                        <td>{etudiant.matricule}</td>
                                        <td>{etudiant.nom}</td>
                                        <td>{etudiant.prenom}</td>
                                        <td>{etudiant.filiere_nom}</td>
                                        <td>{etudiant.niveau_nom}</td>
                                        <td>
                                            {utilisateur.role === 'admin' && (
                                                <>
                                                    <button 
                                                        className="btn btn-action btn-secondaire"
                                                        onClick={() => ouvrirModal(etudiant)}
                                                    >
                                                        Modifier
                                                    </button>
                                                    <button 
                                                        className="btn btn-action btn-danger"
                                                        onClick={() => handleSupprimer(etudiant.id)}
                                                    >
                                                        Supprimer
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal */}
            {modal && (
                <div className="modal-overlay" onClick={fermerModal}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-entete">
                            <h2>{etudiantEdit ? 'Modifier l\'etudiant' : 'Nouvel etudiant'}</h2>
                            <button className="btn-fermer" onClick={fermerModal}>x</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-corps">
                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Matricule</label>
                                        <input
                                            type="text"
                                            name="matricule"
                                            value={formData.matricule}
                                            onChange={handleChange}
                                            required
                                            disabled={etudiantEdit}
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Sexe</label>
                                        <select name="sexe" value={formData.sexe} onChange={handleChange}>
                                            <option value="M">Masculin</option>
                                            <option value="F">Feminin</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Nom</label>
                                        <input
                                            type="text"
                                            name="nom"
                                            value={formData.nom}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Prenom</label>
                                        <input
                                            type="text"
                                            name="prenom"
                                            value={formData.prenom}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Date de naissance</label>
                                        <input
                                            type="date"
                                            name="date_naissance"
                                            value={formData.date_naissance}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Lieu de naissance</label>
                                        <input
                                            type="text"
                                            name="lieu_naissance"
                                            value={formData.lieu_naissance}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Telephone</label>
                                        <input
                                            type="tel"
                                            name="telephone"
                                            value={formData.telephone}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    {!etudiantEdit && (
                                        <div className="groupe-champ">
                                            <label>Email (compte)</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Filiere</label>
                                        <select name="filiere_id" value={formData.filiere_id} onChange={handleChange}>
                                            <option value="">Selectionner</option>
                                            {filieres.map(f => (
                                                <option key={f.id} value={f.id}>{f.nom}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Niveau</label>
                                        <select name="niveau_id" value={formData.niveau_id} onChange={handleChange}>
                                            <option value="">Selectionner</option>
                                            {niveaux.filter(n => !formData.filiere_id || n.filiere_id == formData.filiere_id).map(n => (
                                                <option key={n.id} value={n.id}>{n.nom}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondaire" onClick={fermerModal}>
                                    Annuler
                                </button>
                                <button type="submit" className="btn btn-primaire">
                                    {etudiantEdit ? 'Modifier' : 'Creer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Etudiants;
