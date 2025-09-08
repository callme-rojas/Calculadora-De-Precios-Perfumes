const pool = require('./config/database');

async function testConnection() {
  try {
    console.log('🔍 Probando conexión a PostgreSQL (Supabase)...');
    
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
    console.log('💡 Ahora puedes ejecutar: npm run dev');
    
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que tengas el archivo .env con DATABASE_URL');
    console.log('2. Verifica tu conexión a internet');
    console.log('3. Verifica que las credenciales sean correctas');
  } finally {
    await pool.end();
  }
}

testConnection();
