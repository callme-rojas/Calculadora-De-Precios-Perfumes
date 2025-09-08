const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener todos los envíos
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT s.*, po.order_number, po.supplier
      FROM shipments s
      JOIN purchase_orders po ON s.purchase_order_id = po.id
      WHERE s.user_id = $1
    `;
    
    const queryParams = [req.user.userId];
    let paramCount = 1;

    if (status) {
      paramCount++;
      query += ` AND s.status = $${paramCount}`;
      queryParams.push(status);
    }

    query += ` ORDER BY s.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros
    let countQuery = `
      SELECT COUNT(*) 
      FROM shipments s
      JOIN purchase_orders po ON s.purchase_order_id = po.id
      WHERE s.user_id = $1
    `;
    const countParams = [req.user.userId];

    if (status) {
      countQuery += ' AND s.status = $2';
      countParams.push(status);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      shipments: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo envíos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener envío por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT s.*, po.order_number, po.supplier, po.total_amount_usd
       FROM shipments s
       JOIN purchase_orders po ON s.purchase_order_id = po.id
       WHERE s.id = $1 AND s.user_id = $2`,
      [id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Envío no encontrado' });
    }

    // Obtener items del envío (desde la orden de compra)
    const itemsResult = await pool.query(
      `SELECT pi.*, p.name as perfume_name, p.brand, p.size_ml
       FROM purchase_items pi
       JOIN perfumes p ON pi.perfume_id = p.id
       WHERE pi.purchase_order_id = $1
       ORDER BY pi.id`,
      [result.rows[0].purchase_order_id]
    );

    res.json({
      shipment: result.rows[0],
      items: itemsResult.rows
    });

  } catch (error) {
    console.error('Error obteniendo envío:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Crear nuevo envío
router.post('/', [
  body('shipment_number').notEmpty().withMessage('Número de envío es requerido'),
  body('purchase_order_id').isInt().withMessage('ID de orden de compra debe ser un número entero'),
  body('weight_lbs').isDecimal().withMessage('Peso debe ser un número válido'),
  body('cost_per_lb_usd').isDecimal().withMessage('Costo por libra debe ser un número válido')
], async (req, res) => {
  const client = await pool.connect();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      shipment_number,
      purchase_order_id,
      weight_lbs,
      cost_per_lb_usd,
      tracking_number,
      shipped_date,
      notes
    } = req.body;

    await client.query('BEGIN');

    // Verificar que el número de envío no existe
    const existingShipment = await client.query(
      'SELECT id FROM shipments WHERE shipment_number = $1',
      [shipment_number]
    );

    if (existingShipment.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El número de envío ya existe' });
    }

    // Verificar que la orden de compra existe y pertenece al usuario
    const orderResult = await client.query(
      'SELECT * FROM purchase_orders WHERE id = $1 AND user_id = $2',
      [purchase_order_id, req.user.userId]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden de compra no encontrada' });
    }

    // Calcular costo total del envío
    const total_shipping_cost_usd = weight_lbs * cost_per_lb_usd;

    // Crear envío
    const shipmentResult = await client.query(
      `INSERT INTO shipments 
       (shipment_number, purchase_order_id, weight_lbs, cost_per_lb_usd, 
        total_shipping_cost_usd, tracking_number, shipped_date, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [shipment_number, purchase_order_id, weight_lbs, cost_per_lb_usd,
       total_shipping_cost_usd, tracking_number, shipped_date, notes, req.user.userId]
    );

    const shipment = shipmentResult.rows[0];

    // Obtener items de la orden de compra para calcular costos por unidad
    const itemsResult = await client.query(
      'SELECT * FROM purchase_items WHERE purchase_order_id = $1',
      [purchase_order_id]
    );

    const items = itemsResult.rows;
    const total_quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const shipping_cost_per_unit = total_quantity > 0 ? total_shipping_cost_usd / total_quantity : 0;

    // Crear lotes de inventario para cada item
    const inventoryLots = [];
    for (const item of items) {
      const unit_cost_usd = item.unit_price_usd;
      const total_cost_per_unit_usd = unit_cost_usd + shipping_cost_per_unit;

      const lotResult = await client.query(
        `INSERT INTO inventory_lots 
         (purchase_order_id, shipment_id, perfume_id, quantity_received, 
          unit_cost_usd, shipping_cost_per_unit_usd, total_cost_per_unit_usd, 
          remaining_quantity, received_date, user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [purchase_order_id, shipment.id, item.perfume_id, item.quantity,
         unit_cost_usd, shipping_cost_per_unit, total_cost_per_unit_usd,
         item.quantity, shipped_date || new Date().toISOString().split('T')[0], req.user.userId]
      );

      inventoryLots.push(lotResult.rows[0]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Envío creado exitosamente',
      shipment,
      inventory_lots: inventoryLots
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creando envío:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

// Actualizar estado de envío
router.patch('/:id/status', [
  body('status').isIn(['pending', 'in_transit', 'delivered', 'lost']).withMessage('Estado inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, delivered_date } = req.body;

    let query = 'UPDATE shipments SET status = $1, updated_at = CURRENT_TIMESTAMP';
    const params = [status];
    let paramCount = 1;

    if (status === 'delivered' && delivered_date) {
      paramCount++;
      query += `, delivered_date = $${paramCount}`;
      params.push(delivered_date);
    }

    paramCount++;
    query += ` WHERE id = $${paramCount} AND user_id = $${paramCount + 1} RETURNING *`;
    params.push(id, req.user.userId);

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Envío no encontrado' });
    }

    res.json({
      message: 'Estado de envío actualizado exitosamente',
      shipment: result.rows[0]
    });

  } catch (error) {
    console.error('Error actualizando estado de envío:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar tracking
router.patch('/:id/tracking', [
  body('tracking_number').notEmpty().withMessage('Número de tracking es requerido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { tracking_number } = req.body;

    const result = await pool.query(
      'UPDATE shipments SET tracking_number = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3 RETURNING *',
      [tracking_number, id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Envío no encontrado' });
    }

    res.json({
      message: 'Tracking actualizado exitosamente',
      shipment: result.rows[0]
    });

  } catch (error) {
    console.error('Error actualizando tracking:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener estadísticas de envíos
router.get('/stats/summary', async (req, res) => {
  try {
    const statsResult = await pool.query(
      `SELECT 
        COUNT(*) as total_shipments,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered,
        COUNT(CASE WHEN status = 'in_transit' THEN 1 END) as in_transit,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'lost' THEN 1 END) as lost,
        COALESCE(SUM(total_shipping_cost_usd), 0) as total_shipping_cost,
        COALESCE(AVG(cost_per_lb_usd), 0) as avg_cost_per_lb
       FROM shipments 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    const weightResult = await pool.query(
      `SELECT 
        COALESCE(SUM(weight_lbs), 0) as total_weight,
        COALESCE(AVG(weight_lbs), 0) as avg_weight
       FROM shipments 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    res.json({
      stats: statsResult.rows[0],
      weight: weightResult.rows[0]
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

