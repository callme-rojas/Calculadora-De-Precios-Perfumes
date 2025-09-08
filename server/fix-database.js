const { Pool } = require('pg');

// Configuración de la base de datos - CAMBIA LA CONTRASEÑA
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234' // CAMBIA ESTO POR TU CONTRASEÑA REAL
});

async function fixDatabase() {
  try {
    console.log('🔧 Arreglando la base de datos...');
    
    // Verificar si las columnas existen
    const checkColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'perfumes'
    `);
    
    const existingColumns = checkColumns.rows.map(row => row.column_name);
    console.log('Columnas existentes:', existingColumns);
    
    // Agregar columnas que faltan
    const columnsToAdd = [
      { name: 'price_usd', type: 'DECIMAL(10,2) DEFAULT 0' },
      { name: 'shipping_usa_to_bolivia_usd', type: 'DECIMAL(10,2) DEFAULT 0' },
      { name: 'usdt_to_bs_rate', type: 'DECIMAL(10,4) DEFAULT 0' }
    ];
    
    for (const column of columnsToAdd) {
      if (!existingColumns.includes(column.name)) {
        try {
          await pool.query(`ALTER TABLE perfumes ADD COLUMN ${column.name} ${column.type}`);
          console.log(`✅ Columna ${column.name} agregada`);
        } catch (error) {
          console.log(`⚠️  Error agregando ${column.name}:`, error.message);
        }
      } else {
        console.log(`✅ Columna ${column.name} ya existe`);
      }
    }
    
    // Intentar agregar la columna calculada
    if (!existingColumns.includes('total_cost_bs')) {
      try {
        await pool.query(`
          ALTER TABLE perfumes ADD COLUMN total_cost_bs DECIMAL(10,2) 
          GENERATED ALWAYS AS (
            (price_usd + shipping_usa_to_bolivia_usd) * usdt_to_bs_rate
          ) STORED
        `);
        console.log('✅ Columna calculada total_cost_bs agregada');
      } catch (error) {
        console.log('⚠️  No se pudo agregar columna calculada (versión PostgreSQL):', error.message);
        // Agregar como columna normal
        try {
          await pool.query('ALTER TABLE perfumes ADD COLUMN total_cost_bs DECIMAL(10,2) DEFAULT 0');
          console.log('✅ Columna total_cost_bs agregada como normal');
        } catch (error2) {
          console.log('⚠️  Error agregando total_cost_bs:', error2.message);
        }
      }
    }
    
    console.log('\n✅ Base de datos arreglada correctamente');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

fixDatabase();
