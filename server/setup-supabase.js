const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuración de Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan las variables de entorno de Supabase');
  console.log('💡 Crea el archivo .env con las credenciales de Supabase');
  console.log('   Usa el archivo env-template.txt como referencia');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function testConnection() {
  try {
    console.log('🔍 Probando conexión a Supabase...');
    
    // Probar conexión básica
    const { data, error } = await supabase
      .from('perfumes')
      .select('count', { count: 'exact', head: true });

    if (error) {
      console.log('⚠️  Error al conectar con Supabase:', error.message);
      console.log('💡 Esto es normal si las tablas no existen aún');
      return false;
    }

    console.log('✅ Conexión a Supabase exitosa');
    return true;
  } catch (error) {
    console.error('❌ Error de conexión:', error.message);
    return false;
  }
}

async function checkTables() {
  try {
    console.log('\n🔍 Verificando tablas en Supabase...');
    
    const tables = ['perfumes', 'exchange_operations', 'purchase_orders', 'shipments', 'inventory_lots', 'sales'];
    const existingTables = [];
    const missingTables = [];

    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('count', { count: 'exact', head: true });

        if (error) {
          missingTables.push(table);
        } else {
          existingTables.push(table);
        }
      } catch (error) {
        missingTables.push(table);
      }
    }

    console.log('✅ Tablas existentes:', existingTables);
    if (missingTables.length > 0) {
      console.log('❌ Tablas faltantes:', missingTables);
    }

    return { existingTables, missingTables };
  } catch (error) {
    console.error('❌ Error verificando tablas:', error.message);
    return { existingTables: [], missingTables: [] };
  }
}

async function createTables() {
  console.log('\n🚀 Creando tablas en Supabase...');
  console.log('💡 Ve a tu dashboard de Supabase y ejecuta el siguiente SQL:');
  console.log('\n' + '='.repeat(60));
  console.log(`
-- Crear tabla de perfumes
CREATE TABLE IF NOT EXISTS perfumes (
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

-- Crear tabla de operaciones de cambio
CREATE TABLE IF NOT EXISTS exchange_operations (
  id SERIAL PRIMARY KEY,
  usdt_amount DECIMAL(10,2) NOT NULL,
  bs_amount DECIMAL(10,2) NOT NULL,
  exchange_rate DECIMAL(10,4) NOT NULL,
  operation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

-- Crear tabla de órdenes de compra
CREATE TABLE IF NOT EXISTS purchase_orders (
  id SERIAL PRIMARY KEY,
  supplier_name VARCHAR(255) NOT NULL,
  order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total_amount_usd DECIMAL(10,2),
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de envíos
CREATE TABLE IF NOT EXISTS shipments (
  id SERIAL PRIMARY KEY,
  tracking_number VARCHAR(255) UNIQUE NOT NULL,
  shipping_company VARCHAR(255) NOT NULL,
  origin_address TEXT,
  destination_address TEXT,
  shipping_date TIMESTAMP,
  estimated_arrival TIMESTAMP,
  status VARCHAR(50) DEFAULT 'in_transit',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de lotes de inventario
CREATE TABLE IF NOT EXISTS inventory_lots (
  id SERIAL PRIMARY KEY,
  lot_number VARCHAR(255) UNIQUE NOT NULL,
  purchase_order_id INTEGER REFERENCES purchase_orders(id),
  shipment_id INTEGER REFERENCES shipments(id),
  received_date TIMESTAMP,
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de ventas
CREATE TABLE IF NOT EXISTS sales (
  id SERIAL PRIMARY KEY,
  perfume_id INTEGER REFERENCES perfumes(id),
  sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sale_price_bs DECIMAL(10,2) NOT NULL,
  customer_name VARCHAR(255),
  customer_contact VARCHAR(255),
  payment_method VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`);
  console.log('='.repeat(60));
  console.log('\n📝 Pasos:');
  console.log('1. Ve a https://qkeleyqyuavoyjrrscjq.supabase.co');
  console.log('2. Ve a "SQL Editor"');
  console.log('3. Copia y pega el SQL de arriba');
  console.log('4. Ejecuta el script');
  console.log('5. Vuelve a ejecutar este script para verificar');
}

async function main() {
  console.log('🚀 Configurando Supabase para Calculadora de Perfumes\n');

  // 1. Probar conexión
  const connected = await testConnection();
  
  if (!connected) {
    console.log('\n💡 Soluciones:');
    console.log('1. Verifica que tengas el archivo .env con las credenciales correctas');
    console.log('2. Verifica tu conexión a internet');
    console.log('3. Verifica que las credenciales de Supabase sean correctas');
    return;
  }

  // 2. Verificar tablas
  const { existingTables, missingTables } = await checkTables();

  if (missingTables.length > 0) {
    console.log('\n⚠️  Faltan algunas tablas. Necesitas crearlas en Supabase.');
    await createTables();
  } else {
    console.log('\n🎉 ¡Todas las tablas existen! Tu configuración está lista.');
    console.log('\n📝 Próximos pasos:');
    console.log('1. Ejecuta: npm run dev');
    console.log('2. Prueba crear un perfume en la aplicación');
  }
}

main();
