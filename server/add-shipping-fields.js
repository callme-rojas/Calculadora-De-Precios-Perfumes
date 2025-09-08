const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234' // Tu contraseña
});

async function addShippingFields() {
  try {
    console.log('🔧 Agregando campos de envío...');
    
    // Agregar campos de envío
    const fields = [
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS shipping_company VARCHAR(100)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS shipping_address TEXT'
    ];
    
    for (const field of fields) {
      try {
        await pool.query(field);
        console.log(`✅ Campo agregado: ${field.split(' ')[5]}`);
      } catch (error) {
        console.log(`⚠️  Error: ${error.message}`);
      }
    }
    
    console.log('\n✅ Campos de envío agregados correctamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

addShippingFields();



