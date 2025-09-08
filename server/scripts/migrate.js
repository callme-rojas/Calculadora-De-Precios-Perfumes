const pool = require('../config/database');

const createTables = async () => {
  try {
    console.log('🔄 Creando tablas de la base de datos...');

    // Tabla de usuarios
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de perfumes (catálogo)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS perfumes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        brand VARCHAR(100) NOT NULL,
        size_ml INTEGER NOT NULL,
        description TEXT,
        -- Costos del perfume
        price_usd DECIMAL(10,2) NOT NULL,
        shipping_usa_to_bolivia_usd DECIMAL(10,2) NOT NULL,
        usdt_to_bs_rate DECIMAL(10,4) NOT NULL,
        -- Costo total calculado
        total_cost_bs DECIMAL(10,2) GENERATED ALWAYS AS (
          (price_usd + shipping_usa_to_bolivia_usd) * usdt_to_bs_rate
        ) STORED,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de operaciones de exchange (USDT)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exchange_operations (
        id SERIAL PRIMARY KEY,
        type VARCHAR(20) NOT NULL CHECK (type IN ('buy_usdt', 'sell_usdt')),
        amount_bs DECIMAL(15,2) NOT NULL,
        amount_usdt DECIMAL(15,8) NOT NULL,
        amount_usd DECIMAL(15,2),
        exchange_rate DECIMAL(15,8) NOT NULL,
        commission DECIMAL(15,2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER REFERENCES users(id)
      )
    `);

    // Tabla de órdenes de compra
    await pool.query(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id SERIAL PRIMARY KEY,
        order_number VARCHAR(50) UNIQUE NOT NULL,
        supplier VARCHAR(200) NOT NULL,
        total_amount_usd DECIMAL(15,2) NOT NULL,
        shipping_cost_usd DECIMAL(15,2) DEFAULT 0,
        taxes_usd DECIMAL(15,2) DEFAULT 0,
        total_cost_usd DECIMAL(15,2) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled')),
        order_date DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER REFERENCES users(id)
      )
    `);

    // Tabla de items de compra
    await pool.query(`
      CREATE TABLE IF NOT EXISTS purchase_items (
        id SERIAL PRIMARY KEY,
        purchase_order_id INTEGER REFERENCES purchase_orders(id) ON DELETE CASCADE,
        perfume_id INTEGER REFERENCES perfumes(id),
        quantity INTEGER NOT NULL,
        unit_price_usd DECIMAL(15,2) NOT NULL,
        total_price_usd DECIMAL(15,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de envíos
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shipments (
        id SERIAL PRIMARY KEY,
        shipment_number VARCHAR(50) UNIQUE NOT NULL,
        purchase_order_id INTEGER REFERENCES purchase_orders(id),
        weight_lbs DECIMAL(8,2) NOT NULL,
        cost_per_lb_usd DECIMAL(8,2) NOT NULL,
        total_shipping_cost_usd DECIMAL(15,2) NOT NULL,
        tracking_number VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_transit', 'delivered', 'lost')),
        shipped_date DATE,
        delivered_date DATE,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER REFERENCES users(id)
      )
    `);

    // Tabla de lotes de inventario
    await pool.query(`
      CREATE TABLE IF NOT EXISTS inventory_lots (
        id SERIAL PRIMARY KEY,
        purchase_order_id INTEGER REFERENCES purchase_orders(id),
        shipment_id INTEGER REFERENCES shipments(id),
        perfume_id INTEGER REFERENCES perfumes(id),
        quantity_received INTEGER NOT NULL,
        unit_cost_usd DECIMAL(15,2) NOT NULL,
        shipping_cost_per_unit_usd DECIMAL(15,2) NOT NULL,
        total_cost_per_unit_usd DECIMAL(15,2) NOT NULL,
        remaining_quantity INTEGER NOT NULL,
        received_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER REFERENCES users(id)
      )
    `);

    // Tabla de ventas
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        sale_number VARCHAR(50) UNIQUE NOT NULL,
        inventory_lot_id INTEGER REFERENCES inventory_lots(id),
        perfume_id INTEGER REFERENCES perfumes(id),
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(15,2) NOT NULL,
        total_amount DECIMAL(15,2) NOT NULL,
        currency VARCHAR(3) NOT NULL CHECK (currency IN ('USD', 'BS')),
        exchange_rate DECIMAL(15,8),
        amount_usd DECIMAL(15,2) NOT NULL,
        cost_usd DECIMAL(15,2) NOT NULL,
        profit_usd DECIMAL(15,2) NOT NULL,
        profit_margin DECIMAL(5,2) NOT NULL,
        sale_date DATE NOT NULL,
        customer_name VARCHAR(200),
        customer_contact VARCHAR(200),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INTEGER REFERENCES users(id)
      )
    `);

    // Tabla de tipos de cambio históricos
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exchange_rates (
        id SERIAL PRIMARY KEY,
        from_currency VARCHAR(3) NOT NULL,
        to_currency VARCHAR(3) NOT NULL,
        rate DECIMAL(15,8) NOT NULL,
        date DATE NOT NULL,
        source VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Índices para mejorar performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_exchange_operations_type ON exchange_operations(type);
      CREATE INDEX IF NOT EXISTS idx_exchange_operations_date ON exchange_operations(created_at);
      CREATE INDEX IF NOT EXISTS idx_purchase_orders_date ON purchase_orders(order_date);
      CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
      CREATE INDEX IF NOT EXISTS idx_inventory_lots_perfume ON inventory_lots(perfume_id);
      CREATE INDEX IF NOT EXISTS idx_sales_perfume ON sales(perfume_id);
    `);

    console.log('✅ Tablas creadas exitosamente');
    
    // Insertar datos de ejemplo
    await insertSampleData();
    
  } catch (error) {
    console.error('❌ Error creando tablas:', error);
  } finally {
    await pool.end();
  }
};

const insertSampleData = async () => {
  try {
    console.log('🔄 Insertando datos de ejemplo...');

    // Insertar perfumes de ejemplo
    await pool.query(`
      INSERT INTO perfumes (name, brand, size_ml, description) VALUES
      ('Chanel No. 5', 'Chanel', 100, 'Fragancia icónica con notas florales'),
      ('Dior Sauvage', 'Dior', 100, 'Fragancia masculina fresca y especiada'),
      ('Tom Ford Black Orchid', 'Tom Ford', 100, 'Fragancia oriental intensa y misteriosa'),
      ('Yves Saint Laurent Libre', 'YSL', 90, 'Fragancia floral moderna y elegante'),
      ('Versace Eros', 'Versace', 100, 'Fragancia masculina sensual y poderosa')
      ON CONFLICT DO NOTHING
    `);

    // Insertar tipos de cambio de ejemplo
    await pool.query(`
      INSERT INTO exchange_rates (from_currency, to_currency, rate, date, source) VALUES
      ('BS', 'USD', 0.144, CURRENT_DATE, 'manual'),
      ('USD', 'BS', 6.94, CURRENT_DATE, 'manual'),
      ('USDT', 'USD', 1.00, CURRENT_DATE, 'manual')
      ON CONFLICT DO NOTHING
    `);

    console.log('✅ Datos de ejemplo insertados');
  } catch (error) {
    console.error('❌ Error insertando datos de ejemplo:', error);
  }
};

// Ejecutar migración
createTables();

