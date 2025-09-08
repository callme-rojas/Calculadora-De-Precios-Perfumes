const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234' // Tu contraseña
});

async function checkPerfumesTable() {
  try {
    console.log('🔍 Verificando estructura de la tabla perfumes...');
    
    // Verificar columnas
    const columns = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'perfumes' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Columnas de la tabla perfumes:');
    columns.rows.forEach(row => {
      console.log(`- ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });
    
    // Verificar datos existentes
    const perfumes = await pool.query('SELECT * FROM perfumes LIMIT 1');
    if (perfumes.rows.length > 0) {
      console.log('\n📊 Ejemplo de datos:');
      console.log(JSON.stringify(perfumes.rows[0], null, 2));
    } else {
      console.log('\n📊 No hay datos en la tabla perfumes');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkPerfumesTable();



