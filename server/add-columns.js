const { Pool } = require('pg');

// Usa la contraseña correcta de tu PostgreSQL
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: 'tu_password_de_postgres' // Cambia esto por tu contraseña real
});

async function addColumns() {
  try {
    console.log('Conectando a la base de datos...');
    
    // Agregar las nuevas columnas si no existen
    const columns = [
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS price_usd DECIMAL(10,2)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS shipping_usa_to_bolivia_usd DECIMAL(10,2)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS usdt_to_bs_rate DECIMAL(10,4)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS shipping_bolivia_bs DECIMAL(10,2)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS usdt_purchase_price_bs DECIMAL(10,2)'
    ];
    
    for (const column of columns) {
      try {
        await pool.query(column);
        console.log(`✅ Ejecutado: ${column}`);
      } catch (error) {
        console.log(`⚠️  ${column} - ${error.message}`);
      }
    }
    
    // Agregar la columna calculada (esto puede fallar en versiones antiguas de PostgreSQL)
    try {
      await pool.query(`
        ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS total_cost_bs DECIMAL(10,2) 
        GENERATED ALWAYS AS (
          (price_usd + shipping_usa_to_bolivia_usd) * usdt_to_bs_rate + 
          shipping_bolivia_bs + usdt_purchase_price_bs
        ) STORED
      `);
      console.log('✅ Columna calculada agregada');
    } catch (error) {
      console.log('⚠️  Columna calculada no se pudo agregar (versión de PostgreSQL):', error.message);
    }
    
    console.log('\n✅ Migración completada');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

addColumns();



