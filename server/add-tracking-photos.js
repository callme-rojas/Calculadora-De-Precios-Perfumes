const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234' // Tu contraseña
});

async function addTrackingAndPhotos() {
  try {
    console.log('🔧 Agregando campos de tracking y fotos...');
    
    // Agregar campos de tracking y fotos
    const fields = [
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100)',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS payment_photo_url TEXT',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS perfume_photo_url TEXT',
      'ALTER TABLE perfumes ADD COLUMN IF NOT EXISTS receipt_photo_url TEXT'
    ];
    
    for (const field of fields) {
      try {
        await pool.query(field);
        console.log(`✅ Campo agregado: ${field.split(' ')[5]}`);
      } catch (error) {
        console.log(`⚠️  Error: ${error.message}`);
      }
    }
    
    console.log('\n✅ Campos de tracking y fotos agregados correctamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

addTrackingAndPhotos();



