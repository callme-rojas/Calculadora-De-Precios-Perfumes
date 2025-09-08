const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Configuración para la base de datos local
const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234', // Cambia esto por tu contraseña real
});

async function exportData() {
  try {
    console.log('📤 Exportando datos de la base de datos local...\n');

    const exportData = {};

    // Exportar perfumes
    console.log('📊 Exportando perfumes...');
    const perfumesResult = await localPool.query('SELECT * FROM perfumes');
    exportData.perfumes = perfumesResult.rows;
    console.log(`   ✅ ${perfumesResult.rows.length} perfumes exportados`);

    // Exportar operaciones de cambio
    console.log('💱 Exportando operaciones de cambio...');
    const exchangeResult = await localPool.query('SELECT * FROM exchange_operations');
    exportData.exchange_operations = exchangeResult.rows;
    console.log(`   ✅ ${exchangeResult.rows.length} operaciones exportadas`);

    // Exportar órdenes de compra
    console.log('🛒 Exportando órdenes de compra...');
    const purchasesResult = await localPool.query('SELECT * FROM purchase_orders');
    exportData.purchase_orders = purchasesResult.rows;
    console.log(`   ✅ ${purchasesResult.rows.length} órdenes exportadas`);

    // Exportar envíos
    console.log('📦 Exportando envíos...');
    const shipmentsResult = await localPool.query('SELECT * FROM shipments');
    exportData.shipments = shipmentsResult.rows;
    console.log(`   ✅ ${shipmentsResult.rows.length} envíos exportados`);

    // Exportar lotes de inventario
    console.log('📋 Exportando lotes de inventario...');
    const inventoryResult = await localPool.query('SELECT * FROM inventory_lots');
    exportData.inventory_lots = inventoryResult.rows;
    console.log(`   ✅ ${inventoryResult.rows.length} lotes exportados`);

    // Exportar ventas
    console.log('💰 Exportando ventas...');
    const salesResult = await localPool.query('SELECT * FROM sales');
    exportData.sales = salesResult.rows;
    console.log(`   ✅ ${salesResult.rows.length} ventas exportadas`);

    // Guardar en archivo JSON
    const exportPath = path.join(__dirname, 'exported-data.json');
    fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2));

    console.log(`\n🎉 Datos exportados exitosamente a: ${exportPath}`);
    console.log('\n📝 Resumen de la exportación:');
    console.log(`   📊 Perfumes: ${exportData.perfumes.length}`);
    console.log(`   💱 Operaciones de cambio: ${exportData.exchange_operations.length}`);
    console.log(`   🛒 Órdenes de compra: ${exportData.purchase_orders.length}`);
    console.log(`   📦 Envíos: ${exportData.shipments.length}`);
    console.log(`   📋 Lotes de inventario: ${exportData.inventory_lots.length}`);
    console.log(`   💰 Ventas: ${exportData.sales.length}`);

  } catch (error) {
    console.error('❌ Error exportando datos:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que PostgreSQL esté ejecutándose');
    console.log('2. Verifica las credenciales de la base de datos');
    console.log('3. Verifica que la base de datos "perfume_calculator" exista');
  } finally {
    await localPool.end();
  }
}

exportData();
