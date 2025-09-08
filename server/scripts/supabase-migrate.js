const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan las variables de entorno de Supabase');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTables() {
  console.log('🚀 Iniciando migración a Supabase...');

  try {
    // Crear tabla de perfumes
    const { data: perfumesTable, error: perfumesError } = await supabase.rpc('exec', {
      sql: `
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
      `
    });

    if (perfumesError) {
      console.error('Error creando tabla perfumes:', perfumesError);
    } else {
      console.log('✅ Tabla perfumes creada');
    }

    // Crear tabla de operaciones de cambio
    const { data: exchangeTable, error: exchangeError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS exchange_operations (
          id SERIAL PRIMARY KEY,
          usdt_amount DECIMAL(10,2) NOT NULL,
          bs_amount DECIMAL(10,2) NOT NULL,
          exchange_rate DECIMAL(10,4) NOT NULL,
          operation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          notes TEXT
        );
      `
    });

    if (exchangeError) {
      console.error('Error creando tabla exchange_operations:', exchangeError);
    } else {
      console.log('✅ Tabla exchange_operations creada');
    }

    // Crear tabla de órdenes de compra
    const { data: purchasesTable, error: purchasesError } = await supabase.rpc('exec', {
      sql: `
        CREATE TABLE IF NOT EXISTS purchase_orders (
          id SERIAL PRIMARY KEY,
          supplier_name VARCHAR(255) NOT NULL,
          order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          total_amount_usd DECIMAL(10,2),
          status VARCHAR(50) DEFAULT 'pending',
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `
    });

    if (purchasesError) {
      console.error('Error creando tabla purchase_orders:', purchasesError);
    } else {
      console.log('✅ Tabla purchase_orders creada');
    }

    // Crear tabla de envíos
    const { data: shipmentsTable, error: shipmentsError } = await supabase.rpc('exec', {
      sql: `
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
      `
    });

    if (shipmentsError) {
      console.error('Error creando tabla shipments:', shipmentsError);
    } else {
      console.log('✅ Tabla shipments creada');
    }

    // Crear tabla de lotes de inventario
    const { data: inventoryTable, error: inventoryError } = await supabase.rpc('exec', {
      sql: `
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
      `
    });

    if (inventoryError) {
      console.error('Error creando tabla inventory_lots:', inventoryError);
    } else {
      console.log('✅ Tabla inventory_lots creada');
    }

    // Crear tabla de ventas
    const { data: salesTable, error: salesError } = await supabase.rpc('exec', {
      sql: `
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
      `
    });

    if (salesError) {
      console.error('Error creando tabla sales:', salesError);
    } else {
      console.log('✅ Tabla sales creada');
    }

    console.log('🎉 Migración completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la migración:', error);
  }
}

// Ejecutar migración
createTables();
