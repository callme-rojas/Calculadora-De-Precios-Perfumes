const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: 'password'
});

async function checkTable() {
  try {
    console.log('Conectando a la base de datos...');
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'perfumes' 
      ORDER BY ordinal_position
    `);
    
    console.log('\nColumnas de la tabla perfumes:');
    result.rows.forEach(row => {
      console.log(`- ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });
    
    // Verificar si las nuevas columnas existen
    const newColumns = ['price_usd', 'shipping_usa_to_bolivia_usd', 'usdt_to_bs_rate', 'shipping_bolivia_bs', 'usdt_purchase_price_bs', 'total_cost_bs'];
    const existingColumns = result.rows.map(row => row.column_name);
    
    console.log('\nVerificación de nuevas columnas:');
    newColumns.forEach(col => {
      if (existingColumns.includes(col)) {
        console.log(`✅ ${col} - Existe`);
      } else {
        console.log(`❌ ${col} - No existe`);
      }
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkTable();



