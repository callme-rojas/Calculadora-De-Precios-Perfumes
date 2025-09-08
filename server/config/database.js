const { Pool } = require('pg');
require('dotenv').config();

// Configuración de la base de datos
const databaseUrl = process.env.DATABASE_URL;

console.log('🔍 Debug - Variables de entorno:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);
console.log('DATABASE_URL existe:', !!databaseUrl);
console.log('DATABASE_URL (primeros 50 chars):', databaseUrl ? databaseUrl.substring(0, 50) + '...' : 'NO DEFINIDA');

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

console.log('🔍 Pool de conexión creado con configuración SSL');

// Test de conexión
pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL (Supabase)');
});

pool.on('error', (err) => {
  console.error('❌ Error de conexión a PostgreSQL:', err);
});

module.exports = pool;

