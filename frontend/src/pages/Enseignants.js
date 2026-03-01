// Page de gestion des enseignants

import React, { useState, useEffect } from 'react';
import { enseignantsAPI } from '../services/api';

function Enseignants({ utilisateur }) {
    const [enseignants, setEnseignants] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [modal, setModal] = useState(false);
    const [enseignantEdit, setEnseignantEdit] = useState(null);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    const [formData, setFormData] = useState({
        matricule: '',
        nom: '',
        prenom: '',
        date_naissance: '',
        sexe: 'M',
        telephone: '',
        email: '',
        email_personnel: '',
        specialite: '',
        grade: ''
    });

    useEffect(() => {
        chargerDonnees();
    }, []);

    const chargerDonnees = async () => {
        try {
            setChargement(true);
            const res = await enseignantsAPI.liste();
            setEnseignants(res.data.data);
        } catch (error) {
            setErreur('Erreur lors du chargement');
        } finally {
            setChargement(false);
        }
    };

    const ouvrirModal = (enseignant = null) => {
        if (enseignant) {
            setEnseignantEdit(enseignant);
            setFormData({
                matricule: enseignant.matricule,
                nom: enseignant.nom,
                prenom: enseignant.prenom,
                date_naissance: enseignant.date_naissance?.split('T')[0] || '',
                sexe: enseignant.sexe,
                telephone: enseignant.telephone || '',
                email: '',
                email_personnel: enseignant.email_personnel || '',
                specialite: enseignant.specialite || '',
                grade: enseignant.grade || ''
            });
        } else {
            setEnseignantEdit(null);
            setFormData({
                matricule: '',
                nom: '',
                prenom: '',
                date_naissance: '',
                sexe: 'M',
                telephone: '',
                email: '',
                email_personnel: '',
                specialite: '',
                grade: ''
            });
        }
        setModal(true);
    };

    const fermerModal = () => {
        setModal(false);
        setEnseignantEdit(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');
        setMessage('');

        try {
            if (enseignantEdit) {
                await enseignantsAPI.modifier(enseignantEdit.id, formData);
                setMessage('Enseignant modifie avec succes');
            } else {
                await enseignantsAPI.creer(formData);
                setMessage('Enseignant cree avec succes');
            }
            fermerModal();
            chargerDonnees();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de l\'enregistrement');
        }
    };

    const handleSupprimer = async (id) => {
        if (!window.confirm('Etes-vous sur de vouloir supprimer cet enseignant?')) return;

        try {
            await enseignantsAPI.supprimer(id);
            setMessage('Enseignant supprime avec succes');
            chargerDonnees();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de la suppression');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    if (utilisateur.role !== 'admin') {
        return <div className="message-erreur">Acces reserve aux administrateurs</div>;
    }

    return (
        <div>
            <div className="entete-page">
                <h1>Gestion des Enseignants</h1>
                <button className="btn btn-primaire" onClick={() => ouvrirModal()}>
                    Nouvel enseignant
                </button>
            </div>

            {message && <div className="message-succes">{message}</div>}
            {erreur && <div className="message-erreur">{erreur}</div>}

            <div className="carte">
                <div className="carte-corps">
                    {chargement ? (
                        <p className="vide">Chargement...</p>
                    ) : enseignants.length === 0 ? (
                        <p className="vide">Aucun enseignant enregistre</p>
                    ) : (
                        <table className="tableau">
                            <thead>
                                <tr>
                                    <th>Matricule</th>
                                    <th>Nom</th>
                                    <th>Prenom</th>
                                    <th>Specialite</th>
                                    <th>Grade</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {enseignants.map(enseignant => (
                                    <tr key={enseignant.id}>
                                        <td>{enseignant.matricule}</td>
                                        <td>{enseignant.nom}</td>
                                        <td>{enseignant.prenom}</td>
                                        <td>{enseignant.specialite}</td>
                                        <td>{enseignant.grade}</td>
                                        <td>
                                            <button 
                                                className="btn btn-action btn-secondaire"
                                                onClick={() => ouvrirModal(enseignant)}
                                            >
                                                Modifier
                                            </button>
                                            <button 
                                                className="btn btn-action btn-danger"
                                                onClick={() => handleSupprimer(enseignant.id)}
                                            >
                                                Supprimer
                                            </button>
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
                            <h2>{enseignantEdit ? 'Modifier l\'enseignant' : 'Nouvel enseignant'}</h2>
                            <button className="btn-fermer" onClick={fermerModal}>x</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-corps">
                                {erreur && <div className="message-erreur" style={{marginBottom: '15px'}}>{erreur}</div>}
                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Matricule</label>
                                        <input
                                            type="text"
                                            name="matricule"
                                            value={formData.matricule}
                                            onChange={handleChange}
                                            required
                                            disabled={enseignantEdit}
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
                                        <label>Telephone</label>
                                        <input
                                            type="tel"
                                            name="telephone"
                                            value={formData.telephone}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Specialite</label>
                                        <input
                                            type="text"
                                            name="specialite"
                                            value={formData.specialite}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Grade</label>
                                        <input
                                            type="text"
                                            name="grade"
                                            value={formData.grade}
                                            onChange={handleChange}
                                            placeholder="Ex: Maitre de Conferences"
                                        />
                                    </div>
                                </div>

                                {!enseignantEdit && (
                                    <div className="groupe-champ">
                                        <label>Email (compte utilisateur)</label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                        />
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondaire" onClick={fermerModal}>
                                    Annuler
                                </button>
                                <button type="submit" className="btn btn-primaire">
                                    {enseignantEdit ? 'Modifier' : 'Creer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Enseignants;
