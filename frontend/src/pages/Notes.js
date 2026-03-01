// Page de gestion des notes

import React, { useState, useEffect } from 'react';
import { notesAPI, filieresAPI, etudiantsAPI, reclamationsAPI } from '../services/api';

function Notes({ utilisateur }) {
    const [notes, setNotes] = useState([]);
    const [matieres, setMatieres] = useState([]);
    const [etudiants, setEtudiants] = useState([]);
    const [reclamations, setReclamations] = useState([]);
    const [chargement, setChargement] = useState(true);
    const [matiereSelectionnee, setMatiereSelectionnee] = useState('');
    const [modal, setModal] = useState(false);
    const [modalReclamation, setModalReclamation] = useState(false);
    const [noteSelectionnee, setNoteSelectionnee] = useState(null);
    const [erreur, setErreur] = useState('');
    const [message, setMessage] = useState('');
    const [motifReclamation, setMotifReclamation] = useState('');
    const [etudiantId, setEtudiantId] = useState(null);
    const [onglet, setOnglet] = useState('notes');

    const [formData, setFormData] = useState({
        etudiant_id: '',
        matiere_id: '',
        note_cc: '',
        note_examen: '',
        note_rattrapage: ''
    });

    const estEtudiant = utilisateur.role === 'etudiant';
    const peutModifier = utilisateur.role === 'admin' || utilisateur.role === 'enseignant';

    useEffect(() => {
        if (estEtudiant) {
            chargerMesNotes();
            chargerMesReclamations();
        } else {
            chargerDonnees();
        }
    }, []);

    // ========== FONCTIONS ETUDIANT ==========

    const chargerMesNotes = async () => {
        try {
            setChargement(true);
            const res = await notesAPI.mesNotes();
            setNotes(res.data.data);
            setEtudiantId(res.data.etudiant_id);
        } catch (error) {
            setErreur('Erreur lors du chargement de vos notes');
        } finally {
            setChargement(false);
        }
    };

    const chargerMesReclamations = async () => {
        try {
            const res = await reclamationsAPI.mesReclamations();
            setReclamations(res.data.data);
        } catch (error) {
            console.error('Erreur chargement reclamations');
        }
    };

    const ouvrirModalReclamation = (note) => {
        setNoteSelectionnee(note);
        setMotifReclamation('');
        setModalReclamation(true);
    };

    const fermerModalReclamation = () => {
        setModalReclamation(false);
        setNoteSelectionnee(null);
        setMotifReclamation('');
    };

    const soumettreReclamation = async (e) => {
        e.preventDefault();
        setErreur('');

        if (!motifReclamation.trim()) {
            setErreur('Veuillez indiquer le motif de votre reclamation');
            return;
        }

        try {
            await reclamationsAPI.creer({
                note_id: noteSelectionnee.id,
                motif: motifReclamation
            });
            setMessage('Reclamation envoyee avec succes');
            fermerModalReclamation();
            chargerMesReclamations();
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de l\'envoi');
        }
    };

    const getStatutBadgeClass = (statut) => {
        switch (statut) {
            case 'en_attente': return 'badge badge-avertissement';
            case 'en_cours': return 'badge badge-info';
            case 'acceptee': return 'badge badge-succes';
            case 'rejetee': return 'badge badge-erreur';
            default: return 'badge';
        }
    };

    const getStatutLabel = (statut) => {
        switch (statut) {
            case 'en_attente': return 'En attente';
            case 'en_cours': return 'En cours';
            case 'acceptee': return 'Acceptee';
            case 'rejetee': return 'Rejetee';
            default: return statut;
        }
    };

    // Verifier si une note a deja une reclamation en cours
    const aReclamationEnCours = (noteId) => {
        return reclamations.some(r => 
            r.note_id === noteId && 
            (r.statut === 'en_attente' || r.statut === 'en_cours')
        );
    };

    // ========== FONCTIONS ADMIN/ENSEIGNANT ==========

    const chargerDonnees = async () => {
        try {
            setChargement(true);
            const [matRes] = await Promise.all([
                filieresAPI.toutesMatieres()
            ]);
            setMatieres(matRes.data.data);
        } catch (error) {
            setErreur('Erreur lors du chargement');
        } finally {
            setChargement(false);
        }
    };

    const chargerNotesMatiere = async (matiereId) => {
        if (!matiereId) {
            setNotes([]);
            return;
        }

        try {
            setChargement(true);
            const res = await notesAPI.parMatiere(matiereId);
            setNotes(res.data.data);
        } catch (error) {
            setErreur('Erreur lors du chargement des notes');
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

    const handleMatiereChange = (e) => {
        const matiereId = e.target.value;
        setMatiereSelectionnee(matiereId);
        chargerNotesMatiere(matiereId);
    };

    const ouvrirModal = (note = null) => {
        chargerEtudiants();

        if (note) {
            setFormData({
                etudiant_id: note.etudiant_id,
                matiere_id: note.matiere_id,
                note_cc: note.note_cc || '',
                note_examen: note.note_examen || '',
                note_rattrapage: note.note_rattrapage || ''
            });
        } else {
            setFormData({
                etudiant_id: '',
                matiere_id: matiereSelectionnee,
                note_cc: '',
                note_examen: '',
                note_rattrapage: ''
            });
        }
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
            await notesAPI.saisir(formData);
            setMessage('Note enregistree avec succes');
            fermerModal();
            if (matiereSelectionnee) {
                chargerNotesMatiere(matiereSelectionnee);
            }
        } catch (error) {
            setErreur(error.response?.data?.message || 'Erreur lors de l\'enregistrement');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // ========== RENDU ETUDIANT ==========
    if (estEtudiant) {
        return (
            <div>
                <div className="entete-page">
                    <h1>Mes Notes</h1>
                </div>

                {message && <div className="message-succes">{message}</div>}
                {erreur && <div className="message-erreur">{erreur}</div>}

                {/* Onglets */}
                <div className="onglets" style={{ marginBottom: '20px' }}>
                    <button 
                        className={`btn ${onglet === 'notes' ? 'btn-primaire' : 'btn-secondaire'}`}
                        onClick={() => setOnglet('notes')}
                        style={{ marginRight: '10px' }}
                    >
                        Mes Notes
                    </button>
                    <button 
                        className={`btn ${onglet === 'reclamations' ? 'btn-primaire' : 'btn-secondaire'}`}
                        onClick={() => setOnglet('reclamations')}
                    >
                        Mes Reclamations ({reclamations.length})
                    </button>
                </div>

                {/* Onglet Notes */}
                {onglet === 'notes' && (
                    <div className="carte">
                        <div className="carte-corps">
                            {chargement ? (
                                <p className="vide">Chargement...</p>
                            ) : notes.length === 0 ? (
                                <p className="vide">Aucune note disponible</p>
                            ) : (
                                <table className="tableau">
                                    <thead>
                                        <tr>
                                            <th>Matiere</th>
                                            <th>CC (30%)</th>
                                            <th>Examen (70%)</th>
                                            <th>Rattrapage</th>
                                            <th>Note Finale</th>
                                            <th>Mention</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {notes.map(note => (
                                            <tr key={note.id}>
                                                <td>
                                                    <strong>{note.matiere_code}</strong><br/>
                                                    <small>{note.matiere_nom}</small>
                                                </td>
                                                <td>{note.note_cc || '-'}</td>
                                                <td>{note.note_examen || '-'}</td>
                                                <td>{note.note_rattrapage || '-'}</td>
                                                <td>
                                                    <strong className={parseFloat(note.note_finale) >= 10 ? 'badge badge-succes' : 'badge badge-erreur'}>
                                                        {note.note_finale ? parseFloat(note.note_finale).toFixed(2) : '-'}
                                                    </strong>
                                                </td>
                                                <td>{note.mention || '-'}</td>
                                                <td>
                                                    {aReclamationEnCours(note.id) ? (
                                                        <span className="badge badge-avertissement">Reclamation en cours</span>
                                                    ) : (
                                                        <button 
                                                            className="btn btn-action btn-secondaire"
                                                            onClick={() => ouvrirModalReclamation(note)}
                                                        >
                                                            Reclamer
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}

                {/* Onglet Reclamations */}
                {onglet === 'reclamations' && (
                    <div className="carte">
                        <div className="carte-corps">
                            {reclamations.length === 0 ? (
                                <p className="vide">Aucune reclamation</p>
                            ) : (
                                <table className="tableau">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Matiere</th>
                                            <th>Notes</th>
                                            <th>Motif</th>
                                            <th>Statut</th>
                                            <th>Reponse</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reclamations.map(rec => (
                                            <tr key={rec.id}>
                                                <td>{new Date(rec.date_creation).toLocaleDateString('fr-FR')}</td>
                                                <td>{rec.matiere_code} - {rec.matiere_nom}</td>
                                                <td>
                                                    CC: {rec.note_cc || '-'} | 
                                                    Exam: {rec.note_examen || '-'} | 
                                                    Final: {rec.note_finale || '-'}
                                                </td>
                                                <td style={{ maxWidth: '200px' }}>{rec.motif}</td>
                                                <td>
                                                    <span className={getStatutBadgeClass(rec.statut)}>
                                                        {getStatutLabel(rec.statut)}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: '200px' }}>{rec.reponse || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}

                {/* Modal de reclamation */}
                {modalReclamation && noteSelectionnee && (
                    <div className="modal-overlay" onClick={fermerModalReclamation}>
                        <div className="modal" onClick={e => e.stopPropagation()}>
                            <div className="modal-entete">
                                <h2>Faire une reclamation</h2>
                                <button className="btn-fermer" onClick={fermerModalReclamation}>x</button>
                            </div>
                            <form onSubmit={soumettreReclamation}>
                                <div className="modal-corps">
                                    <div className="groupe-champ">
                                        <label>Matiere</label>
                                        <input 
                                            type="text" 
                                            value={`${noteSelectionnee.matiere_code} - ${noteSelectionnee.matiere_nom}`}
                                            disabled 
                                        />
                                    </div>

                                    <div className="ligne-champs">
                                        <div className="groupe-champ">
                                            <label>Note CC</label>
                                            <input type="text" value={noteSelectionnee.note_cc || '-'} disabled />
                                        </div>
                                        <div className="groupe-champ">
                                            <label>Note Examen</label>
                                            <input type="text" value={noteSelectionnee.note_examen || '-'} disabled />
                                        </div>
                                        <div className="groupe-champ">
                                            <label>Note Finale</label>
                                            <input type="text" value={noteSelectionnee.note_finale || '-'} disabled />
                                        </div>
                                    </div>

                                    <div className="groupe-champ">
                                        <label>Motif de la reclamation *</label>
                                        <textarea
                                            value={motifReclamation}
                                            onChange={(e) => setMotifReclamation(e.target.value)}
                                            placeholder="Decrivez la raison de votre reclamation..."
                                            rows={4}
                                            required
                                            style={{ width: '100%', padding: '10px' }}
                                        />
                                    </div>

                                    <p style={{ fontSize: '0.85rem', color: '#666' }}>
                                        Votre reclamation sera examinee par l'administration.
                                        Vous serez informe de la decision.
                                    </p>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondaire" onClick={fermerModalReclamation}>
                                        Annuler
                                    </button>
                                    <button type="submit" className="btn btn-primaire">
                                        Envoyer la reclamation
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // ========== RENDU ADMIN/ENSEIGNANT ==========
    return (
        <div>
            <div className="entete-page">
                <h1>Gestion des Notes</h1>
                {peutModifier && matiereSelectionnee && (
                    <button className="btn btn-primaire" onClick={() => ouvrirModal()}>
                        Saisir une note
                    </button>
                )}
            </div>

            {message && <div className="message-succes">{message}</div>}
            {erreur && <div className="message-erreur">{erreur}</div>}

            <div className="barre-recherche">
                <select 
                    value={matiereSelectionnee} 
                    onChange={handleMatiereChange}
                    style={{ flex: 1 }}
                >
                    <option value="">Selectionner une matiere</option>
                    {matieres.map(m => (
                        <option key={m.id} value={m.id}>
                            {m.code} - {m.nom} ({m.filiere_nom} / {m.niveau_nom})
                        </option>
                    ))}
                </select>
            </div>

            <div className="carte">
                <div className="carte-corps">
                    {!matiereSelectionnee ? (
                        <p className="vide">Selectionnez une matiere pour voir les notes</p>
                    ) : chargement ? (
                        <p className="vide">Chargement...</p>
                    ) : notes.length === 0 ? (
                        <p className="vide">Aucune note pour cette matiere</p>
                    ) : (
                        <table className="tableau">
                            <thead>
                                <tr>
                                    <th>Matricule</th>
                                    <th>Nom</th>
                                    <th>Prenom</th>
                                    <th>CC (30%)</th>
                                    <th>Examen (70%)</th>
                                    <th>Rattrapage</th>
                                    <th>Note Finale</th>
                                    {peutModifier && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {notes.map(note => (
                                    <tr key={note.id}>
                                        <td>{note.matricule}</td>
                                        <td>{note.etudiant_nom}</td>
                                        <td>{note.etudiant_prenom}</td>
                                        <td>{note.note_cc || '-'}</td>
                                        <td>{note.note_examen || '-'}</td>
                                        <td>{note.note_rattrapage || '-'}</td>
                                        <td>
                                            <strong className={parseFloat(note.note_finale) >= 10 ? '' : 'badge badge-erreur'}>
                                                {note.note_finale ? parseFloat(note.note_finale).toFixed(2) : '-'}
                                            </strong>
                                        </td>
                                        {peutModifier && (
                                            <td>
                                                <button 
                                                    className="btn btn-action btn-secondaire"
                                                    onClick={() => ouvrirModal(note)}
                                                >
                                                    Modifier
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal de saisie */}
            {modal && (
                <div className="modal-overlay" onClick={fermerModal}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-entete">
                            <h2>Saisie de note</h2>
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
                                        <option value="">Selectionner</option>
                                        {etudiants.map(e => (
                                            <option key={e.id} value={e.id}>
                                                {e.matricule} - {e.nom} {e.prenom}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="groupe-champ">
                                    <label>Matiere</label>
                                    <select 
                                        name="matiere_id" 
                                        value={formData.matiere_id} 
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Selectionner</option>
                                        {matieres.map(m => (
                                            <option key={m.id} value={m.id}>
                                                {m.code} - {m.nom}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="ligne-champs">
                                    <div className="groupe-champ">
                                        <label>Note CC (sur 20)</label>
                                        <input
                                            type="number"
                                            name="note_cc"
                                            value={formData.note_cc}
                                            onChange={handleChange}
                                            min="0"
                                            max="20"
                                            step="0.25"
                                        />
                                    </div>
                                    <div className="groupe-champ">
                                        <label>Note Examen (sur 20)</label>
                                        <input
                                            type="number"
                                            name="note_examen"
                                            value={formData.note_examen}
                                            onChange={handleChange}
                                            min="0"
                                            max="20"
                                            step="0.25"
                                        />
                                    </div>
                                </div>

                                <div className="groupe-champ">
                                    <label>Note Rattrapage (sur 20)</label>
                                    <input
                                        type="number"
                                        name="note_rattrapage"
                                        value={formData.note_rattrapage}
                                        onChange={handleChange}
                                        min="0"
                                        max="20"
                                        step="0.25"
                                    />
                                </div>

                                <p style={{ fontSize: '0.85rem', color: '#666' }}>
                                    Note finale = 30% CC + 70% Examen (ou meilleure avec rattrapage)
                                </p>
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

export default Notes;
