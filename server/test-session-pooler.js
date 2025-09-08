const { Pool } = require('pg');
require('dotenv').config();

// Configuración con session pooler
const pool = new Pool({
  connectionString: 'postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres',
  ssl: {
    rejectUnauthorized: false
  }
});

async function testSessionPooler() {
  try {
    console.log('🔍 Probando conexión con Session Pooler de Supabase...');
    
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
    
    // Probar inserción de un perfume de prueba
    console.log('\n🔍 Probando inserción de perfume...');
    const testPerfume = {
      name: 'Perfume de Prueba',
      brand: 'Marca Test',
      price_usd: 50.00,
      shipping_usa_to_bolivia_usd: 10.00,
      usdt_to_bs_rate: 6.90,
      total_cost_bs: 414.00,
      is_sold: false
    };
    
    const insertResult = await pool.query(`
      INSERT INTO perfumes (name, brand, price_usd, shipping_usa_to_bolivia_usd, usdt_to_bs_rate, total_cost_bs, is_sold)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, name, brand
    `, [
      testPerfume.name,
      testPerfume.brand,
      testPerfume.price_usd,
      testPerfume.shipping_usa_to_bolivia_usd,
      testPerfume.usdt_to_bs_rate,
      testPerfume.total_cost_bs,
      testPerfume.is_sold
    ]);
    
    console.log('✅ Inserción exitosa!');
    console.log('📊 Perfume creado:', insertResult.rows[0]);
    
    // Eliminar el perfume de prueba
    await pool.query('DELETE FROM perfumes WHERE id = $1', [insertResult.rows[0].id]);
    console.log('🗑️  Perfume de prueba eliminado');
    
    console.log('\n🎉 ¡Configuración completada exitosamente!');
    console.log('💡 Ahora puedes ejecutar: npm run dev');
    
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que tengas el archivo .env con la URL correcta');
    console.log('2. Verifica tu conexión a internet');
    console.log('3. Verifica que las credenciales sean correctas');
  } finally {
    await pool.end();
  }
}

testSessionPooler();
