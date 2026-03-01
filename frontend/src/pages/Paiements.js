// Page de gestion des paiements

import React, { useState, useEffect } from 'react';
import { paiementsAPI, etudiantsAPI } from '../services/api';

function Paiements({ utilisateur }) {
    const [paiements, setPaiements] = useState([]);
    const [typesFrais, setTypesFrais] = useState([]);
    const [etudiants, setEtudiants] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [modal, setModal] = useState(false);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');

    const [formData, setFormData] = useState({
        etudiant_id: '',
        type_frais_id: '',
        montant_paye: '',
        mode_paiement: 'especes',
        numero_recu: '',
        observations: ''
    });

    useEffect(() => {
        chargerDonnees();
    }, []);

    const chargerDonnees = async () => {
        try {
            setChargement(true);
            const [paiRes, typesRes] = await Promise.all([
                paiementsAPI.liste(),
                paiementsAPI.typesFrais()
            ]);
            setPaiements(paiRes.data.data);
            setTypesFrais(typesRes.data.data);
        } catch (error) {
            setErreur('Erreur lors du chargement');
        } finally {
            setChargement(false);
        }
    };

    const chargerEtudiants = async () => {
        try {
            const res = await etudiantsAPI.liste({ limite: 100 });
            setEtudiants(res.data.data);
        } catch (error) {
            console.error('Erreur chargement etudiants');
        }
    };

    const ouvrirModal = () => {
        chargerEtudiants();
        setFormData({
            etudiant_id: '',
            type_frais_id: '',
            montant_paye: '',
            mode_paiement: 'especes',
            numero_recu: '',
            observations: ''
        });
        setModal(true);
    };

    const fermerModal = () => {
        setModal(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErreur('');
        setMessage('');

        try {
            await paiementsAPI.enregistrer(formData);
            setMessage('Paiement enregistre avec succes');
            fermerModal();
            chargerDonnees();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de l\'enregistrement');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Pre-remplir le montant selon le type de frais
        if (name === 'type_frais_id') {
            const typeFrais = typesFrais.find(t => t.id == value);
            if (typeFrais) {
                setFormData(prev => ({ ...prev, montant_paye: typeFrais.montant }));
            }
        }
    };

    const estAdmin = utilisateur.role === 'admin';

    return (
        <div>
            <div className="entete-page">
                <h1>Gestion des Paiements</h1>
                {estAdmin && (
                    <button className="btn btn-primaire" onClick={ouvrirModal}>
                        Nouveau paiement
                    </button>
                )}
            </div>

            {message && <div className="message-succes">{message}</div>}
            {erreur && <div className="message-erreur">{erreur}</div>}

            {/* Types de frais */}
            <div className="grille-stats" style={{ marginBottom: '20px' }}>
                {typesFrais.map(type => (
                    <div key={type.id} className="carte-stat">
                        <h3>{type.libelle}</h3>
                        <div className="valeur">{type.montant?.toLocaleString()} FCFA</div>
                        <span className={`badge ${type.obligatoire ? 'badge-erreur' : 'badge-succes'}`}>
                            {type.obligatoire ? 'Obligatoire' : 'Facultatif'}
                        </span>
                    </div>
                ))}
            </div>

            <div className="carte">
                <div className="carte-entete">
                    <h2>Historique des paiements</h2>
                </div>
                <div className="carte-corps">
                    {chargement ? (
                        <p className="vide">Chargement...</p>
                    ) : paiements.length === 0 ? (
                        <p className="vide">Aucun paiement enregistre</p>
                    ) : (
                        <table className="tableau">
                            <thead>
                                <tr>
                                    <th>Reference</th>
                                    <th>Date</th>
                                    <th>Etudiant</th>
                                    <th>Type</th>
                                    <th>Montant</th>
                                    <th>Mode</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paiements.map(paiement => (
                                    <tr key={paiement.id}>
                                        <td><strong>{paiement.reference}</strong></td>
                                        <td>{new Date(paiement.date_paiement).toLocaleDateString('fr-FR')}</td>
                                        <td>{paiement.matricule} - {paiement.etudiant_nom} {paiement.etudiant_prenom}</td>
                                        <td>{paiement.type_frais_libelle}</td>
                                        <td><strong>{paiement.montant_paye?.toLocaleString()} FCFA</strong></td>
                                        <td>
                                            <span className="badge badge-succes">
                                                {paiement.mode_paiement}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal de paiement */}
            {modal && (
                <div className="modal-overlay" onClick={fermerModal}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-entete">
                            <h2>Enregistrer un paiement</h2>
                            <button className="btn-fermer" onClick={fermerModal}>x</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-corps">
                                <div className="groupe-champ">
                                    <label>Etudiant</label>
                                    <select 
                                        name="etudiant_id" 
                                        value={formData.etudiant_id} 
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Selectionner un etudiant</option>
                                        {etudiants.map(e => (
                                            <option key={e.id} value={e.id}>
                                                {e.matricule} - {e.nom} {e.prenom}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="groupe-champ">
                                    <label>Type de frais</label>
                                    <select 
                                        name="type_frais_id" 
                                        value={formData.type_frais_id} 
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Selectionner</option>
                                        {typesFrais.map(t => (
                                            <option key={t.id} value={t.id}>
                                                {t.libelle} - {t.montant?.toLocaleString()} FCFA
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Montant paye (FCFA)</label>
                                        <input
                                            type="number"
                                            name="montant_paye"
                                            value={formData.montant_paye}
                                            onChange={handleChange}
                                            required
                                            min="0"
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Mode de paiement</label>
                                        <select 
                                            name="mode_paiement" 
                                            value={formData.mode_paiement} 
                                            onChange={handleChange}
                                        >
                                            <option value="especes">Especes</option>
                                            <option value="cheque">Cheque</option>
                                            <option value="mobile_money">Mobile Money</option>
                                            <option value="virement">Virement</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="groupe-champ">
                                    <label>Numero de recu (optionnel)</label>
                                    <input
                                        type="text"
                                        name="numero_recu"
                                        value={formData.numero_recu}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="groupe-champ">
                                    <label>Observations</label>
                                    <input
                                        type="text"
                                        name="observations"
                                        value={formData.observations}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondaire" onClick={fermerModal}>
                                    Annuler
                                </button>
                                <button type="submit" className="btn btn-primaire">
                                    Enregistrer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Paiements;
