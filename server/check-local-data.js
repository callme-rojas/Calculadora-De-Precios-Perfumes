const { Pool } = require('pg');
require('dotenv').config();

// Configuración para la base de datos local
const localPool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'perfume_calculator',
  user: 'postgres',
  password: '1234', // Cambia esto por tu contraseña
});

async function checkLocalData() {
  try {
    console.log('🔍 Verificando datos en la base de datos local...\n');

    // Verificar perfumes
    const perfumesResult = await localPool.query('SELECT COUNT(*) FROM perfumes');
    console.log(`📊 Perfumes: ${perfumesResult.rows[0].count} registros`);

    if (perfumesResult.rows[0].count > 0) {
      const samplePerfumes = await localPool.query('SELECT id, name, brand, price_usd, total_cost_bs FROM perfumes LIMIT 5');
      console.log('   Ejemplos:');
      samplePerfumes.rows.forEach(perfume => {
        console.log(`   - ${perfume.name} (${perfume.brand}) - $${perfume.price_usd} - ${perfume.total_cost_bs} Bs`);
      });
    }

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
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Verifica que PostgreSQL esté ejecutándose');
    console.log('2. Verifica las credenciales de la base de datos');
    console.log('3. Verifica que la base de datos "perfume_calculator" exista');
  } finally {
    await localPool.end();
  }
}

checkLocalData();
