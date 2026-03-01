// Configuration de la connexion MySQL
// Gestion du pool de connexions

const mysql = require('mysql2/promise');

// Configuration du pool de connexions
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'univ_user',
    password: process.env.DB_PASSWORD || 'UnivPass2026',
    database: process.env.DB_NAME || 'universite_bf',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});


// Test de connexion
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('Connexion MySQL reussie');
        connection.release();
        return true;
    } catch (error) {
        console.error('Erreur connexion MySQL:', error.message);
        return false;
    }
}


// Fonction d'execution de requetes
async function query(sql, params) {
    try {
        const [results] = await pool.execute(sql, params);
        return results;
    } catch (error) {
        console.error('Erreur requete SQL:', error.message);
        throw error;
    }
}


module.exports = {
    pool,
    query,
    testConnection
};
