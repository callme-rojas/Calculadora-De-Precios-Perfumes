const { Pool } = require('pg');

// Configuración con session pooler
const pool = new Pool({
  connectionString: 'postgresql://postgres.qkeleyqyuavoyjrrscjq:SSETrDVc9Ce9RtcM@aws-1-sa-east-1.pooler.supabase.com:5432/postgres',
  ssl: {
    rejectUnauthorized: false
  }
});

async function createPerfumesTable() {
  try {
    console.log('🔍 Verificando si la tabla perfumes existe...');
    
    // Verificar si la tabla existe
    const checkTable = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'perfumes'
      );
    `);
    
    if (checkTable.rows[0].exists) {
      console.log('✅ La tabla perfumes ya existe');
      
      // Mostrar estructura de la tabla
      const structure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'perfumes'
        ORDER BY ordinal_position;
      `);
      
      console.log('📋 Estructura de la tabla perfumes:');
      structure.rows.forEach(row => {
        console.log(`   - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
      
    } else {
      console.log('🔧 Creando tabla perfumes...');
      
      // Crear tabla perfumes
      await pool.query(`
        CREATE TABLE perfumes (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          brand VARCHAR(255) NOT NULL,
          size VARCHAR(50),
          price_usd DECIMAL(10,2),
          shipping_usa_to_bolivia_usd DECIMAL(10,2),
          usdt_to_bs_rate DECIMAL(10,4),
          total_cost_bs DECIMAL(10,2),
          is_sold BOOLEAN DEFAULT FALSE,
          sale_price_bs DECIMAL(10,2),
          sale_date TIMESTAMP,
          tracking_number VARCHAR(255),
          shipping_company VARCHAR(255),
          shipping_address TEXT,
          payment_photo_url TEXT,
          perfume_photo_url TEXT,
          receipt_photo_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      
      console.log('✅ Tabla perfumes creada exitosamente');
    }
    
    // Verificar todas las tablas
    console.log('\n📋 Todas las tablas en la base de datos:');
    const allTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    allTables.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    console.log('\n🎉 ¡Configuración de base de datos completada!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

createPerfumesTable();
