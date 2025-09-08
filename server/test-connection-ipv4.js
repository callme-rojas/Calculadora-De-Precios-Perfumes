const { Pool } = require('pg');
require('dotenv').config();

// Configuración alternativa usando parámetros individuales
const pool = new Pool({
  host: 'db.qkeleyqyuavoyjrrscjq.supabase.co',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'gnxZ5X8eoXxZ6CTS',
  ssl: {
    rejectUnauthorized: false
  },
  // Forzar IPv4
  family: 4
});

async function testConnection() {
  try {
    console.log('🔍 Probando conexión a PostgreSQL (Supabase) con IPv4...');
    
    // Probar conexión básica
    const result = await pool.query('SELECT NOW() as current_time');
    console.log('✅ Conexión exitosa!');
    console.log('⏰ Hora del servidor:', result.rows[0].current_time);
    
    // Verificar tablas
    console.log('\n🔍 Verificando tablas...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('📋 Tablas encontradas:');
    tablesResult.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    // Verificar tabla perfumes específicamente
    console.log('\n🔍 Verificando tabla perfumes...');
    const perfumesResult = await pool.query('SELECT COUNT(*) FROM perfumes');
    console.log(`📊 Perfumes en la base de datos: ${perfumesResult.rows[0].count}`);
    
    console.log('\n🎉 ¡Configuración completada exitosamente!');
    
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    console.log('\n💡 Probando configuración alternativa...');
    
    // Probar con configuración alternativa
    try {
      const altPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: {
          rejectUnauthorized: false
        }
      });
      
      const altResult = await altPool.query('SELECT NOW() as current_time');
      console.log('✅ Conexión alternativa exitosa!');
      console.log('⏰ Hora del servidor:', altResult.rows[0].current_time);
      
      await altPool.end();
    } catch (altError) {
      console.error('❌ Error en conexión alternativa:', altError.message);
    }
  } finally {
    await pool.end();
  }
}

testConnection();
