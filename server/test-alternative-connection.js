const { Pool } = require('pg');
require('dotenv').config();

// Probar diferentes configuraciones de conexión
const connectionConfigs = [
  {
    name: 'Configuración original (con URL completa)',
    config: {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    }
  },
  {
    name: 'Configuración con hostname del proyecto',
    config: {
      host: 'qkeleyqyuavoyjrrscjq.supabase.co',
      port: 5432,
      database: 'postgres',
      user: 'postgres',
      password: 'gnxZ5X8eoXxZ6CTS',
      ssl: { rejectUnauthorized: false }
    }
  },
  {
    name: 'Configuración con hostname db',
    config: {
      host: 'db.qkeleyqyuavoyjrrscjq.supabase.co',
      port: 5432,
      database: 'postgres',
      user: 'postgres',
      password: 'gnxZ5X8eoXxZ6CTS',
      ssl: { rejectUnauthorized: false }
    }
  }
];

async function testConfigurations() {
  console.log('🔍 Probando diferentes configuraciones de conexión...\n');
  
  for (const { name, config } of connectionConfigs) {
    console.log(`🔍 Probando: ${name}`);
    
    try {
      const pool = new Pool(config);
      
      // Probar conexión
      const result = await pool.query('SELECT NOW() as current_time');
      console.log(`✅ ${name} - ¡Conexión exitosa!`);
      console.log(`   ⏰ Hora del servidor: ${result.rows[0].current_time}`);
      
      // Verificar tabla perfumes
      const perfumesResult = await pool.query('SELECT COUNT(*) FROM perfumes');
      console.log(`   📊 Perfumes: ${perfumesResult.rows[0].count}`);
      
      await pool.end();
      console.log(`   🎉 Esta configuración funciona correctamente!\n`);
      
      // Si encontramos una que funciona, la usamos
      console.log('💡 Usa esta configuración en tu archivo .env:');
      if (config.connectionString) {
        console.log(`DATABASE_URL=${config.connectionString}`);
      } else {
        console.log(`DATABASE_URL=postgresql://${config.user}:${config.password}@${config.host}:${config.port}/${config.database}`);
      }
      break;
      
    } catch (error) {
      console.log(`❌ ${name} - Error: ${error.message}\n`);
    }
  }
}

testConfigurations();
