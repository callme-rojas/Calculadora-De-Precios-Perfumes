const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Configuración de Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan las variables de entorno de Supabase');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function importData() {
  try {
    console.log('📥 Importando datos a Supabase...\n');

    // Leer archivo de datos exportados
    const exportPath = path.join(__dirname, 'exported-data.json');
    
    if (!fs.existsSync(exportPath)) {
      console.error('❌ No se encontró el archivo exported-data.json');
      console.log('💡 Primero ejecuta: node export-data.js');
      return;
    }

    const exportData = JSON.parse(fs.readFileSync(exportPath, 'utf8'));

    // 1. Importar perfumes
    if (exportData.perfumes && exportData.perfumes.length > 0) {
      console.log(`📊 Importando ${exportData.perfumes.length} perfumes...`);
      
      const { data: insertedPerfumes, error: perfumesError } = await supabase
        .from('perfumes')
        .insert(exportData.perfumes);

      if (perfumesError) {
        console.error('❌ Error importando perfumes:', perfumesError);
      } else {
        console.log(`✅ ${exportData.perfumes.length} perfumes importados exitosamente`);
      }
    }

    // 2. Importar operaciones de cambio
    if (exportData.exchange_operations && exportData.exchange_operations.length > 0) {
      console.log(`💱 Importando ${exportData.exchange_operations.length} operaciones de cambio...`);
      
      const { data: insertedExchange, error: exchangeError } = await supabase
        .from('exchange_operations')
        .insert(exportData.exchange_operations);

      if (exchangeError) {
        console.error('❌ Error importando operaciones de cambio:', exchangeError);
      } else {
        console.log(`✅ ${exportData.exchange_operations.length} operaciones importadas exitosamente`);
      }
    }

    // 3. Importar órdenes de compra
    if (exportData.purchase_orders && exportData.purchase_orders.length > 0) {
      console.log(`🛒 Importando ${exportData.purchase_orders.length} órdenes de compra...`);
      
      const { data: insertedPurchases, error: purchasesError } = await supabase
        .from('purchase_orders')
        .insert(exportData.purchase_orders);

      if (purchasesError) {
        console.error('❌ Error importando órdenes de compra:', purchasesError);
      } else {
        console.log(`✅ ${exportData.purchase_orders.length} órdenes importadas exitosamente`);
      }
    }

    // 4. Importar envíos
    if (exportData.shipments && exportData.shipments.length > 0) {
      console.log(`📦 Importando ${exportData.shipments.length} envíos...`);
      
      const { data: insertedShipments, error: shipmentsError } = await supabase
        .from('shipments')
        .insert(exportData.shipments);

      if (shipmentsError) {
        console.error('❌ Error importando envíos:', shipmentsError);
      } else {
        console.log(`✅ ${exportData.shipments.length} envíos importados exitosamente`);
      }
    }

    // 5. Importar lotes de inventario
    if (exportData.inventory_lots && exportData.inventory_lots.length > 0) {
      console.log(`📋 Importando ${exportData.inventory_lots.length} lotes de inventario...`);
      
      const { data: insertedInventory, error: inventoryError } = await supabase
        .from('inventory_lots')
        .insert(exportData.inventory_lots);

      if (inventoryError) {
        console.error('❌ Error importando lotes de inventario:', inventoryError);
      } else {
        console.log(`✅ ${exportData.inventory_lots.length} lotes importados exitosamente`);
      }
    }

    // 6. Importar ventas
    if (exportData.sales && exportData.sales.length > 0) {
      console.log(`💰 Importando ${exportData.sales.length} ventas...`);
      
      const { data: insertedSales, error: salesError } = await supabase
        .from('sales')
        .insert(exportData.sales);

      if (salesError) {
        console.error('❌ Error importando ventas:', salesError);
      } else {
        console.log(`✅ ${exportData.sales.length} ventas importadas exitosamente`);
      }
    }

    console.log('\n🎉 Importación completada exitosamente!');
    console.log('\n📝 Próximos pasos:');
    console.log('1. Verifica los datos en tu dashboard de Supabase');
    console.log('2. Prueba la aplicación con los datos importados');
    console.log('3. Si todo funciona correctamente, puedes eliminar la base de datos local');

  } catch (error) {
    console.error('❌ Error durante la importación:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que las tablas existan en Supabase');
    console.log('2. Verifica tu conexión a internet');
    console.log('3. Verifica las credenciales de Supabase');
  }
}

importData();
