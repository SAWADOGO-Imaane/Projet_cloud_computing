// Composant Layout
// Structure principale de l'application

import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

function Layout({ utilisateur, onDeconnexion }) {
    // Menu selon le role
    const menuItems = [
        { path: '/dashboard', label: 'Tableau de bord', roles: ['admin', 'enseignant', 'etudiant'] },
        { path: '/etudiants', label: 'Etudiants', roles: ['admin', 'enseignant'] },
        { path: '/enseignants', label: 'Enseignants', roles: ['admin'] },
        { path: '/notes', label: 'Notes', roles: ['admin', 'enseignant', 'etudiant'] },
        { path: '/paiements', label: 'Paiements', roles: ['admin', 'etudiant'] }
    ];

    const menuFiltre = menuItems.filter(item => 
        item.roles.includes(utilisateur.role)
    );

    return (
        <div className="layout">
            {/* Barre laterale */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <h2>Universite BF</h2>
                    <p>Systeme de Gestion</p>
                </div>

                <nav className="sidebar-nav">
                    {menuFiltre.map(item => (
                        <NavLink 
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) => 
                                `nav-lien ${isActive ? 'actif' : ''}`
                            }
                        >
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <p style={{ marginBottom: '10px', fontSize: '0.85rem' }}>
                        {utilisateur.email}
                    </p>
                    <p style={{ marginBottom: '15px', fontSize: '0.8rem', opacity: 0.8 }}>
                        Role: {utilisateur.role}
                    </p>
                    <button 
                        className="btn btn-deconnexion"
                        onClick={onDeconnexion}
                    >
                        Deconnexion
                    </button>
                </div>
            </aside>

            {/* Contenu principal */}
            <main className="contenu-principal">
                <Outlet />
            </main>
        </div>
    );
}

export default Layout;
