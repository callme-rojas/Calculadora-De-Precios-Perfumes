const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234' // Tu contraseña
});

async function addSalesFields() {
  try {
    console.log('🔧 Agregando campos de ventas a la tabla perfumes...');
    
    // Agregar campos de venta
    const fields = [
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS sale_price_bs DECIMAL(10,2)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS sale_date TIMESTAMP',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS is_sold BOOLEAN DEFAULT FALSE',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS profit_bs DECIMAL(10,2)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS profit_percentage DECIMAL(5,2)'
    ];
    
    for (const field of fields) {
      try {
        await pool.query(field);
        console.log(`✅ Campo agregado: ${field.split(' ')[5]}`);
      } catch (error) {
        console.log(`⚠️  Error: ${error.message}`);
      }
    }
    
    // Agregar campos calculados para profit
    try {
      await pool.query(`
        ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS profit_bs_calculated DECIMAL(10,2) 
        GENERATED ALWAYS AS (
          CASE 
            WHEN is_sold = true AND sale_price_bs > 0 
            THEN sale_price_bs - total_cost_bs 
            ELSE 0 
          END
        ) STORED
      `);
      console.log('✅ Campo calculado profit_bs_calculated agregado');
    } catch (error) {
      console.log('⚠️  Campo calculado no se pudo agregar:', error.message);
    }
    
    try {
      await pool.query(`
        ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS profit_percentage_calculated DECIMAL(5,2) 
        GENERATED ALWAYS AS (
          CASE 
            WHEN is_sold = true AND total_cost_bs > 0 
            THEN ((sale_price_bs - total_cost_bs) / total_cost_bs) * 100 
            ELSE 0 
          END
        ) STORED
      `);
      console.log('✅ Campo calculado profit_percentage_calculated agregado');
    } catch (error) {
      console.log('⚠️  Campo calculado no se pudo agregar:', error.message);
    }
    
    console.log('\n✅ Campos de ventas agregados correctamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

addSalesFields();



