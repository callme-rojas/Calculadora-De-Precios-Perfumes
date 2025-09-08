const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener inventario actual
router.get('/', async (req, res) => {
  try {
    const { perfume_id, low_stock, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        il.*,
        p.name as perfume_name,
        p.brand,
        p.size_ml,
        po.order_number,
        s.shipment_number,
        s.received_date
      FROM inventory_lots il
      JOIN perfumes p ON il.perfume_id = p.id
      JOIN purchase_orders po ON il.purchase_order_id = po.id
      LEFT JOIN shipments s ON il.shipment_id = s.id
      WHERE il.user_id = $1 AND il.remaining_quantity > 0
    `;
    
    const queryParams = [req.user.userId];
    let paramCount = 1;

    if (perfume_id) {
      paramCount++;
      query += ` AND il.perfume_id = $${paramCount}`;
      queryParams.push(perfume_id);
    }

    if (low_stock) {
      paramCount++;
      query += ` AND il.remaining_quantity <= $${paramCount}`;
      queryParams.push(parseInt(low_stock));
    }

    query += ` ORDER BY il.received_date ASC, il.id ASC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros
    let countQuery = `
      SELECT COUNT(*) 
      FROM inventory_lots il
      WHERE il.user_id = $1 AND il.remaining_quantity > 0
    `;
    const countParams = [req.user.userId];
    let countParamCount = 1;

    if (perfume_id) {
      countParamCount++;
      countQuery += ` AND il.perfume_id = $${countParamCount}`;
      countParams.push(perfume_id);
    }

    if (low_stock) {
      countParamCount++;
      countQuery += ` AND il.remaining_quantity <= $${countParamCount}`;
      countParams.push(parseInt(low_stock));
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      inventory: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo inventario:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener inventario agrupado por perfume
router.get('/summary', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.brand,
        p.size_ml,
        SUM(il.remaining_quantity) as total_stock,
        COUNT(il.id) as lot_count,
        AVG(il.total_cost_per_unit_usd) as avg_cost_per_unit,
        MIN(il.total_cost_per_unit_usd) as min_cost_per_unit,
        MAX(il.total_cost_per_unit_usd) as max_cost_per_unit,
        SUM(il.remaining_quantity * il.total_cost_per_unit_usd) as total_inventory_value
      FROM perfumes p
      LEFT JOIN inventory_lots il ON p.id = il.perfume_id AND il.remaining_quantity > 0
      GROUP BY p.id, p.name, p.brand, p.size_ml
      HAVING SUM(il.remaining_quantity) > 0 OR SUM(il.remaining_quantity) IS NULL
      ORDER BY p.brand, p.name`
    );

    res.json({
      inventory_summary: result.rows
    });

  } catch (error) {
    console.error('Error obteniendo resumen de inventario:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener lote específico
router.get('/lot/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        il.*,
        p.name as perfume_name,
        p.brand,
        p.size_ml,
        po.order_number,
        s.shipment_number
      FROM inventory_lots il
      JOIN perfumes p ON il.perfume_id = p.id
      JOIN purchase_orders po ON il.purchase_order_id = po.id
      LEFT JOIN shipments s ON il.shipment_id = s.id
      WHERE il.id = $1 AND il.user_id = $2`,
      [id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lote no encontrado' });
    }

    res.json({ lot: result.rows[0] });

  } catch (error) {
    console.error('Error obteniendo lote:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Ajustar inventario (para correcciones)
router.patch('/lot/:id/adjust', [
  body('quantity').isInt().withMessage('Cantidad debe ser un número entero'),
  body('reason').notEmpty().withMessage('Razón del ajuste es requerida')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { quantity, reason } = req.body;

    // Verificar que el lote existe
    const lotResult = await pool.query(
      'SELECT * FROM inventory_lots WHERE id = $1 AND user_id = $2',
      [id, req.user.userId]
    );

    if (lotResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lote no encontrado' });
    }

    const lot = lotResult.rows[0];
    const newQuantity = lot.remaining_quantity + quantity;

    if (newQuantity < 0) {
      return res.status(400).json({ 
        error: 'No se puede ajustar a cantidad negativa',
        current_quantity: lot.remaining_quantity,
        adjustment: quantity
      });
    }

    // Actualizar cantidad
    const result = await pool.query(
      'UPDATE inventory_lots SET remaining_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [newQuantity, id]
    );

    // TODO: Registrar el ajuste en una tabla de historial de inventario
    // Por ahora solo actualizamos la cantidad

    res.json({
      message: 'Inventario ajustado exitosamente',
      lot: result.rows[0],
      adjustment: {
        previous_quantity: lot.remaining_quantity,
        adjustment: quantity,
        new_quantity: newQuantity,
        reason
      }
    });

  } catch (error) {
    console.error('Error ajustando inventario:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener historial de movimientos de inventario
router.get('/history/:perfume_id', async (req, res) => {
  try {
    const { perfume_id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Obtener movimientos de entrada (lotes)
    const lotsResult = await pool.query(
      `SELECT 
        'entry' as movement_type,
        il.quantity_received as quantity,
        il.unit_cost_usd,
        il.total_cost_per_unit_usd,
        il.received_date as date,
        po.order_number as reference,
        s.shipment_number
      FROM inventory_lots il
      JOIN purchase_orders po ON il.purchase_order_id = po.id
      LEFT JOIN shipments s ON il.shipment_id = s.id
      WHERE il.perfume_id = $1 AND il.user_id = $2
      ORDER BY il.received_date DESC, il.id DESC
      LIMIT $3 OFFSET $4`,
      [perfume_id, req.user.userId, limit, offset]
    );

    // Obtener movimientos de salida (ventas)
    const salesResult = await pool.query(
      `SELECT 
        'sale' as movement_type,
        -s.quantity as quantity,
        s.unit_price as unit_price,
        s.amount_usd / s.quantity as unit_price_usd,
        s.sale_date as date,
        s.sale_number as reference,
        s.customer_name
      FROM sales s
      WHERE s.perfume_id = $1 AND s.user_id = $2
      ORDER BY s.sale_date DESC, s.id DESC
      LIMIT $3 OFFSET $4`,
      [perfume_id, req.user.userId, limit, offset]
    );

    // Combinar y ordenar movimientos
    const movements = [...lotsResult.rows, ...salesResult.rows]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, limit);

    res.json({
      movements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo historial:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener estadísticas de inventario
router.get('/stats/overview', async (req, res) => {
  try {
    const statsResult = await pool.query(
      `SELECT 
        COUNT(DISTINCT il.perfume_id) as unique_products,
        SUM(il.remaining_quantity) as total_units,
        COUNT(il.id) as total_lots,
        COALESCE(SUM(il.remaining_quantity * il.total_cost_per_unit_usd), 0) as total_inventory_value,
        COALESCE(AVG(il.total_cost_per_unit_usd), 0) as avg_cost_per_unit
      FROM inventory_lots il
      WHERE il.user_id = $1 AND il.remaining_quantity > 0`,
      [req.user.userId]
    );

    const lowStockResult = await pool.query(
      `SELECT COUNT(*) as low_stock_count
       FROM (
         SELECT il.perfume_id, SUM(il.remaining_quantity) as total_stock
         FROM inventory_lots il
         WHERE il.user_id = $1 AND il.remaining_quantity > 0
         GROUP BY il.perfume_id
         HAVING SUM(il.remaining_quantity) <= 5
       ) low_stock`,
      [req.user.userId]
    );

    const topProductsResult = await pool.query(
      `SELECT 
        p.name,
        p.brand,
        SUM(il.remaining_quantity) as stock,
        SUM(il.remaining_quantity * il.total_cost_per_unit_usd) as value
      FROM inventory_lots il
      JOIN perfumes p ON il.perfume_id = p.id
      WHERE il.user_id = $1 AND il.remaining_quantity > 0
      GROUP BY p.id, p.name, p.brand
      ORDER BY value DESC
      LIMIT 5`,
      [req.user.userId]
    );

    res.json({
      overview: statsResult.rows[0],
      low_stock: lowStockResult.rows[0],
      top_products: topProductsResult.rows
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener productos con stock bajo
router.get('/low-stock', async (req, res) => {
  try {
    const { threshold = 5 } = req.query;

    const result = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.brand,
        p.size_ml,
        SUM(il.remaining_quantity) as total_stock,
        COUNT(il.id) as lot_count,
        AVG(il.total_cost_per_unit_usd) as avg_cost_per_unit
      FROM perfumes p
      JOIN inventory_lots il ON p.id = il.perfume_id
      WHERE il.user_id = $1 AND il.remaining_quantity > 0
      GROUP BY p.id, p.name, p.brand, p.size_ml
      HAVING SUM(il.remaining_quantity) <= $2
      ORDER BY total_stock ASC`,
      [req.user.userId, parseInt(threshold)]
    );

    res.json({
      low_stock_products: result.rows,
      threshold: parseInt(threshold)
    });

  } catch (error) {
    console.error('Error obteniendo productos con stock bajo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

