const { Pool } = require('pg');

// Usar la misma URL que tienes en Render
const databaseUrl = 'postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres';

console.log('🔍 Probando conexión con la URL de producción...');
console.log('URL (primeros 50 chars):', databaseUrl.substring(0, 50) + '...');

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false
  }
});

async function testConnection() {
  try {
    console.log('🔍 Probando conexión...');
    
    // Test básico
    const result = await pool.query('SELECT NOW() as current_time');
    console.log('✅ Conexión exitosa!');
    console.log('⏰ Hora del servidor:', result.rows[0].current_time);
    
    // Test de tabla perfumes
    console.log('\n🔍 Probando tabla perfumes...');
    const perfumesResult = await pool.query('SELECT COUNT(*) FROM perfumes');
    console.log('📊 Perfumes en la base de datos:', perfumesResult.rows[0].count);
    
    // Test de inserción
    console.log('\n🔍 Probando inserción...');
    const insertResult = await pool.query(`
      INSERT INTO perfumes (name, brand, price_usd, shipping_usa_to_bolivia_usd, usdt_to_bs_rate, total_cost_bs, is_sold)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, name, brand
    `, [
      'Test Perfume',
      'Test Brand',
      50.00,
      10.00,
      6.90,
      414.00,
      false
    ]);
    
    console.log('✅ Inserción exitosa!');
    console.log('📊 Perfume creado:', insertResult.rows[0]);
    
    // Eliminar el perfume de prueba
    await pool.query('DELETE FROM perfumes WHERE id = $1', [insertResult.rows[0].id]);
    console.log('🗑️  Perfume de prueba eliminado');
    
    console.log('\n🎉 ¡Todas las pruebas pasaron! La conexión funciona correctamente.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('🔍 Detalles:', error);
  } finally {
    await pool.end();
  }
}

testConnection();
