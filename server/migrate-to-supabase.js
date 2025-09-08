const { Pool } = require('pg');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuración para la base de datos local
const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234', // Cambia esto por tu contraseña real
});

// Configuración de Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan las variables de entorno de Supabase');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function migrateData() {
  try {
    console.log('🚀 Iniciando migración de datos a Supabase...\n');

    // 1. Migrar perfumes
    console.log('📊 Migrando perfumes...');
    const perfumesResult = await localPool.query('SELECT * FROM perfumes');
    console.log(`   Encontrados ${perfumesResult.rows.length} perfumes`);

    if (perfumesResult.rows.length > 0) {
      const { data: insertedPerfumes, error: perfumesError } = await supabase
        .from('perfumes')
        .insert(perfumesResult.rows);

      if (perfumesError) {
        console.error('❌ Error migrando perfumes:', perfumesError);
      } else {
        console.log(`✅ ${perfumesResult.rows.length} perfumes migrados exitosamente`);
      }
    }

    // 2. Migrar operaciones de cambio
    console.log('\n💱 Migrando operaciones de cambio...');
    const exchangeResult = await localPool.query('SELECT * FROM exchange_operations');
    console.log(`   Encontradas ${exchangeResult.rows.length} operaciones`);

    if (exchangeResult.rows.length > 0) {
      const { data: insertedExchange, error: exchangeError } = await supabase
        .from('exchange_operations')
        .insert(exchangeResult.rows);

      if (exchangeError) {
        console.error('❌ Error migrando operaciones de cambio:', exchangeError);
      } else {
        console.log(`✅ ${exchangeResult.rows.length} operaciones migradas exitosamente`);
      }
    }

    // 3. Migrar órdenes de compra
    console.log('\n🛒 Migrando órdenes de compra...');
    const purchasesResult = await localPool.query('SELECT * FROM purchase_orders');
    console.log(`   Encontradas ${purchasesResult.rows.length} órdenes`);

    if (purchasesResult.rows.length > 0) {
      const { data: insertedPurchases, error: purchasesError } = await supabase
        .from('purchase_orders')
        .insert(purchasesResult.rows);

      if (purchasesError) {
        console.error('❌ Error migrando órdenes de compra:', purchasesError);
      } else {
        console.log(`✅ ${purchasesResult.rows.length} órdenes migradas exitosamente`);
      }
    }

    // 4. Migrar envíos
    console.log('\n📦 Migrando envíos...');
    const shipmentsResult = await localPool.query('SELECT * FROM shipments');
    console.log(`   Encontrados ${shipmentsResult.rows.length} envíos`);

    if (shipmentsResult.rows.length > 0) {
      const { data: insertedShipments, error: shipmentsError } = await supabase
        .from('shipments')
        .insert(shipmentsResult.rows);

      if (shipmentsError) {
        console.error('❌ Error migrando envíos:', shipmentsError);
      } else {
        console.log(`✅ ${shipmentsResult.rows.length} envíos migrados exitosamente`);
      }
    }

    // 5. Migrar lotes de inventario
    console.log('\n📋 Migrando lotes de inventario...');
    const inventoryResult = await localPool.query('SELECT * FROM inventory_lots');
    console.log(`   Encontrados ${inventoryResult.rows.length} lotes`);

    if (inventoryResult.rows.length > 0) {
      const { data: insertedInventory, error: inventoryError } = await supabase
        .from('inventory_lots')
        .insert(inventoryResult.rows);

      if (inventoryError) {
        console.error('❌ Error migrando lotes de inventario:', inventoryError);
      } else {
        console.log(`✅ ${inventoryResult.rows.length} lotes migrados exitosamente`);
      }
    }

    // 6. Migrar ventas
    console.log('\n💰 Migrando ventas...');
    const salesResult = await localPool.query('SELECT * FROM sales');
    console.log(`   Encontradas ${salesResult.rows.length} ventas`);

    if (salesResult.rows.length > 0) {
      const { data: insertedSales, error: salesError } = await supabase
        .from('sales')
        .insert(salesResult.rows);

      if (salesError) {
        console.error('❌ Error migrando ventas:', salesError);
      } else {
        console.log(`✅ ${salesResult.rows.length} ventas migradas exitosamente`);
      }
    }

    console.log('\n🎉 Migración completada exitosamente!');
    console.log('\n📝 Próximos pasos:');
    console.log('1. Verifica los datos en tu dashboard de Supabase');
    console.log('2. Prueba la aplicación con los datos migrados');
    console.log('3. Si todo funciona correctamente, puedes eliminar la base de datos local');

  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que PostgreSQL esté ejecutándose');
    console.log('2. Verifica las credenciales de la base de datos local');
    console.log('3. Verifica que las tablas existan en Supabase');
    console.log('4. Verifica tu conexión a internet');
  } finally {
    await localPool.end();
  }
}

// Función para verificar datos antes de migrar
async function verifyData() {
  try {
    console.log('🔍 Verificando datos antes de la migración...\n');

    // Verificar perfumes
    const perfumesResult = await localPool.query('SELECT COUNT(*) FROM perfumes');
    console.log(`📊 Perfumes: ${perfumesResult.rows[0].count} registros`);

    // Verificar operaciones de cambio
    const exchangeResult = await localPool.query('SELECT COUNT(*) FROM exchange_operations');
    console.log(`💱 Operaciones de cambio: ${exchangeResult.rows[0].count} registros`);

    // Verificar órdenes de compra
    const purchasesResult = await localPool.query('SELECT COUNT(*) FROM purchase_orders');
    console.log(`🛒 Órdenes de compra: ${purchasesResult.rows[0].count} registros`);

    // Verificar envíos
    const shipmentsResult = await localPool.query('SELECT COUNT(*) FROM shipments');
    console.log(`📦 Envíos: ${shipmentsResult.rows[0].count} registros`);

    // Verificar lotes de inventario
    const inventoryResult = await localPool.query('SELECT COUNT(*) FROM inventory_lots');
    console.log(`📋 Lotes de inventario: ${inventoryResult.rows[0].count} registros`);

    // Verificar ventas
    const salesResult = await localPool.query('SELECT COUNT(*) FROM sales');
    console.log(`💰 Ventas: ${salesResult.rows[0].count} registros`);

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error verificando datos:', error.message);
  } finally {
    await localPool.end();
  }
}

// Ejecutar según el argumento
const command = process.argv[2];

if (command === 'verify') {
  verifyData();
} else if (command === 'migrate') {
  migrateData();
} else {
  console.log('📖 Uso del script:');
  console.log('  node migrate-to-supabase.js verify  - Verificar datos locales');
  console.log('  node migrate-to-supabase.js migrate - Migrar datos a Supabase');
}
