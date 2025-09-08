const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener todas las ventas
router.get('/', async (req, res) => {
  try {
    const { perfume_id, currency, start_date, end_date, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        s.*,
        p.name as perfume_name,
        p.brand,
        p.size_ml,
        il.purchase_order_id,
        il.shipment_id
      FROM sales s
      JOIN perfumes p ON s.perfume_id = p.id
      LEFT JOIN inventory_lots il ON s.inventory_lot_id = il.id
      WHERE s.user_id = $1
    `;
    
    const queryParams = [req.user.userId];
    let paramCount = 1;

    if (perfume_id) {
      paramCount++;
      query += ` AND s.perfume_id = $${paramCount}`;
      queryParams.push(perfume_id);
    }

    if (currency) {
      paramCount++;
      query += ` AND s.currency = $${paramCount}`;
      queryParams.push(currency);
    }

    if (start_date) {
      paramCount++;
      query += ` AND s.sale_date >= $${paramCount}`;
      queryParams.push(start_date);
    }

    if (end_date) {
      paramCount++;
      query += ` AND s.sale_date <= $${paramCount}`;
      queryParams.push(end_date);
    }

    query += ` ORDER BY s.sale_date DESC, s.id DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros
    let countQuery = 'SELECT COUNT(*) FROM sales s WHERE s.user_id = $1';
    const countParams = [req.user.userId];
    let countParamCount = 1;

    if (perfume_id) {
      countParamCount++;
      countQuery += ` AND s.perfume_id = $${countParamCount}`;
      countParams.push(perfume_id);
    }

    if (currency) {
      countParamCount++;
      countQuery += ` AND s.currency = $${countParamCount}`;
      countParams.push(currency);
    }

    if (start_date) {
      countParamCount++;
      countQuery += ` AND s.sale_date >= $${countParamCount}`;
      countParams.push(start_date);
    }

    if (end_date) {
      countParamCount++;
      countQuery += ` AND s.sale_date <= $${countParamCount}`;
      countParams.push(end_date);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      sales: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo ventas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener venta por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        s.*,
        p.name as perfume_name,
        p.brand,
        p.size_ml,
        il.purchase_order_id,
        il.shipment_id,
        po.order_number,
        sh.shipment_number
      FROM sales s
      JOIN perfumes p ON s.perfume_id = p.id
      LEFT JOIN inventory_lots il ON s.inventory_lot_id = il.id
      LEFT JOIN purchase_orders po ON il.purchase_order_id = po.id
      LEFT JOIN shipments sh ON il.shipment_id = sh.id
      WHERE s.id = $1 AND s.user_id = $2`,
      [id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    res.json({ sale: result.rows[0] });

  } catch (error) {
    console.error('Error obteniendo venta:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Crear nueva venta
router.post('/', [
  body('sale_number').notEmpty().withMessage('Número de venta es requerido'),
  body('perfume_id').isInt().withMessage('ID de perfume debe ser un número entero'),
  body('quantity').isInt({ min: 1 }).withMessage('Cantidad debe ser un número entero positivo'),
  body('unit_price').isDecimal().withMessage('Precio unitario debe ser un número válido'),
  body('currency').isIn(['USD', 'BS']).withMessage('Moneda debe ser USD o BS'),
  body('sale_date').isISO8601().withMessage('Fecha de venta debe ser válida')
], async (req, res) => {
  const client = await pool.connect();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      sale_number,
      perfume_id,
      quantity,
      unit_price,
      currency,
      exchange_rate,
      sale_date,
      customer_name,
      customer_contact,
      notes
    } = req.body;

    await client.query('BEGIN');

    // Verificar si el número de venta ya existe
    const existingSale = await client.query(
      'SELECT id FROM sales WHERE sale_number = $1',
      [sale_number]
    );

    if (existingSale.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El número de venta ya existe' });
    }

    // Verificar que hay suficiente inventario (FIFO)
    const inventoryResult = await client.query(
      `SELECT il.*, p.name as perfume_name
       FROM inventory_lots il
       JOIN perfumes p ON il.perfume_id = p.id
       WHERE il.perfume_id = $1 AND il.remaining_quantity > 0 AND il.user_id = $2
       ORDER BY il.received_date ASC, il.id ASC`,
      [perfume_id, req.user.userId]
    );

    if (inventoryResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No hay inventario disponible para este perfume' });
    }

    // Verificar stock total disponible
    const totalStock = inventoryResult.rows.reduce((sum, lot) => sum + lot.remaining_quantity, 0);
    if (totalStock < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: 'Stock insuficiente',
        requested: quantity,
        available: totalStock
      });
    }

    // Calcular totales
    const total_amount = quantity * unit_price;
    let amount_usd, cost_usd = 0;

    if (currency === 'USD') {
      amount_usd = total_amount;
    } else {
      if (!exchange_rate) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Tipo de cambio requerido para ventas en Bs' });
      }
      amount_usd = total_amount / exchange_rate;
    }

    // Procesar venta usando FIFO
    let remainingQuantity = quantity;
    const soldLots = [];

    for (const lot of inventoryResult.rows) {
      if (remainingQuantity <= 0) break;

      const quantityFromLot = Math.min(remainingQuantity, lot.remaining_quantity);
      const lotCost = quantityFromLot * lot.total_cost_per_unit_usd;
      cost_usd += lotCost;

      // Actualizar inventario del lote
      const newRemainingQuantity = lot.remaining_quantity - quantityFromLot;
      await client.query(
        'UPDATE inventory_lots SET remaining_quantity = $1 WHERE id = $2',
        [newRemainingQuantity, lot.id]
      );

      soldLots.push({
        lot_id: lot.id,
        quantity: quantityFromLot,
        cost: lotCost
      });

      remainingQuantity -= quantityFromLot;
    }

    // Calcular ganancia
    const profit_usd = amount_usd - cost_usd;
    const profit_margin = amount_usd > 0 ? (profit_usd / amount_usd) * 100 : 0;

    // Crear venta
    const saleResult = await client.query(
      `INSERT INTO sales 
       (sale_number, perfume_id, quantity, unit_price, total_amount, currency, 
        exchange_rate, amount_usd, cost_usd, profit_usd, profit_margin, 
        sale_date, customer_name, customer_contact, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [sale_number, perfume_id, quantity, unit_price, total_amount, currency,
       exchange_rate, amount_usd, cost_usd, profit_usd, profit_margin,
       sale_date, customer_name, customer_contact, notes, req.user.userId]
    );

    const sale = saleResult.rows[0];

    // Actualizar el inventory_lot_id con el primer lote usado (para referencia)
    if (soldLots.length > 0) {
      await client.query(
        'UPDATE sales SET inventory_lot_id = $1 WHERE id = $2',
        [soldLots[0].lot_id, sale.id]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Venta registrada exitosamente',
      sale: {
        ...sale,
        inventory_lot_id: soldLots[0]?.lot_id
      },
      sold_lots: soldLots,
      summary: {
        total_amount,
        amount_usd,
        cost_usd,
        profit_usd,
        profit_margin
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error registrando venta:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

// Obtener estadísticas de ventas
router.get('/stats/summary', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [req.user.userId];
    let paramCount = 1;

    if (start_date && end_date) {
      paramCount++;
      dateFilter = ` AND s.sale_date BETWEEN $${paramCount} AND $${paramCount + 1}`;
      params.push(start_date, end_date);
      paramCount++;
    }

    const statsResult = await pool.query(
      `SELECT 
        COUNT(*) as total_sales,
        SUM(s.quantity) as total_units_sold,
        COALESCE(SUM(s.amount_usd), 0) as total_revenue,
        COALESCE(SUM(s.cost_usd), 0) as total_cost,
        COALESCE(SUM(s.profit_usd), 0) as total_profit,
        COALESCE(AVG(s.profit_margin), 0) as avg_profit_margin,
        COALESCE(SUM(CASE WHEN s.currency = 'USD' THEN s.total_amount ELSE 0 END), 0) as revenue_usd,
        COALESCE(SUM(CASE WHEN s.currency = 'BS' THEN s.total_amount ELSE 0 END), 0) as revenue_bs
       FROM sales s
       WHERE s.user_id = $1${dateFilter}`,
      params
    );

    const topProductsResult = await pool.query(
      `SELECT 
        p.name,
        p.brand,
        SUM(s.quantity) as units_sold,
        SUM(s.amount_usd) as revenue,
        SUM(s.profit_usd) as profit,
        AVG(s.profit_margin) as avg_margin
      FROM sales s
      JOIN perfumes p ON s.perfume_id = p.id
      WHERE s.user_id = $1${dateFilter}
      GROUP BY p.id, p.name, p.brand
      ORDER BY revenue DESC
      LIMIT 5`,
      params
    );

    const monthlyResult = await pool.query(
      `SELECT 
        DATE_TRUNC('month', s.sale_date) as month,
        COUNT(*) as sales_count,
        SUM(s.amount_usd) as revenue,
        SUM(s.profit_usd) as profit
      FROM sales s
      WHERE s.user_id = $1${dateFilter}
      GROUP BY DATE_TRUNC('month', s.sale_date)
      ORDER BY month DESC
      LIMIT 12`,
      params
    );

    res.json({
      summary: statsResult.rows[0],
      top_products: topProductsResult.rows,
      monthly_trend: monthlyResult.rows
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de ventas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener reporte de ganancias por perfume
router.get('/report/profit-by-product', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [req.user.userId];
    let paramCount = 1;

    if (start_date && end_date) {
      paramCount++;
      dateFilter = ` AND s.sale_date BETWEEN $${paramCount} AND $${paramCount + 1}`;
      params.push(start_date, end_date);
      paramCount++;
    }

    const result = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.brand,
        p.size_ml,
        COUNT(s.id) as sales_count,
        SUM(s.quantity) as total_units_sold,
        SUM(s.amount_usd) as total_revenue,
        SUM(s.cost_usd) as total_cost,
        SUM(s.profit_usd) as total_profit,
        AVG(s.profit_margin) as avg_profit_margin,
        MIN(s.profit_margin) as min_profit_margin,
        MAX(s.profit_margin) as max_profit_margin
      FROM sales s
      JOIN perfumes p ON s.perfume_id = p.id
      WHERE s.user_id = $1${dateFilter}
      GROUP BY p.id, p.name, p.brand, p.size_ml
      ORDER BY total_profit DESC`,
      params
    );

    res.json({
      profit_by_product: result.rows,
      period: {
        start_date: start_date || null,
        end_date: end_date || null
      }
    });

  } catch (error) {
    console.error('Error obteniendo reporte de ganancias:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Eliminar venta (solo si es reciente y no afecta inventario ya procesado)
router.delete('/:id', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    // Verificar que la venta existe
    const saleResult = await client.query(
      'SELECT * FROM sales WHERE id = $1 AND user_id = $2',
      [id, req.user.userId]
    );

    if (saleResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    const sale = saleResult.rows[0];

    // Verificar que la venta es reciente (menos de 24 horas)
    const saleDate = new Date(sale.created_at);
    const now = new Date();
    const hoursDiff = (now - saleDate) / (1000 * 60 * 60);

    if (hoursDiff > 24) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: 'No se puede eliminar ventas de más de 24 horas',
        sale_date: sale.created_at
      });
    }

    // Eliminar venta
    await client.query(
      'DELETE FROM sales WHERE id = $1',
      [id]
    );

    // TODO: Restaurar inventario si es necesario
    // Por ahora solo eliminamos la venta

    await client.query('COMMIT');

    res.json({
      message: 'Venta eliminada exitosamente',
      deleted_sale: sale
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error eliminando venta:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

module.exports = router;

