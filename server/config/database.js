const { Pool } = require('pg');
require('dotenv').config();

// Configuración de la base de datos
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Falta la variable de entorno DATABASE_URL');
  process.exit(1);
}

// Crear pool de conexiones usando la URL de conexión directa
const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false // Necesario para Supabase
  }
});

// Test de conexión
pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL (Supabase)');
});

pool.on('error', (err) => {
  console.error('❌ Error de conexión a PostgreSQL:', err);
});

module.exports = pool;

