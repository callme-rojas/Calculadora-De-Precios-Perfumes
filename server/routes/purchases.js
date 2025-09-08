const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener todas las órdenes de compra
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT po.*, 
        COUNT(pi.id) as items_count,
        COALESCE(s.status, 'no_shipment') as shipment_status
      FROM purchase_orders po
      LEFT JOIN purchase_items pi ON po.id = pi.purchase_order_id
      LEFT JOIN shipments s ON po.id = s.purchase_order_id
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND po.status = $${paramCount}`;
      queryParams.push(status);
    }

    query += ` GROUP BY po.id, s.status ORDER BY po.order_date DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros
    let countQuery = 'SELECT COUNT(*) FROM purchase_orders WHERE 1=1';
    const countParams = [];

    if (status) {
      countQuery += ' AND status = $1';
      countParams.push(status);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      orders: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo órdenes de compra:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener orden de compra por ID con items
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Obtener orden de compra
    const orderResult = await pool.query(
      'SELECT * FROM purchase_orders WHERE id = $1 AND user_id = $2',
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Orden de compra no encontrada' });
    }

    // Obtener items de la orden
    const itemsResult = await pool.query(
      `SELECT pi.*, p.name as perfume_name, p.brand, p.size_ml
       FROM purchase_items pi
       JOIN perfumes p ON pi.perfume_id = p.id
       WHERE pi.purchase_order_id = $1
       ORDER BY pi.id`,
      [id]
    );

    // Obtener envíos asociados
    const shipmentsResult = await pool.query(
      'SELECT * FROM shipments WHERE purchase_order_id = $1 ORDER BY created_at',
      [id]
    );

    res.json({
      order: orderResult.rows[0],
      items: itemsResult.rows,
      shipments: shipmentsResult.rows
    });

  } catch (error) {
    console.error('Error obteniendo orden de compra:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Crear nueva orden de compra
router.post('/', [
  body('order_number').notEmpty().withMessage('Número de orden es requerido'),
  body('supplier').notEmpty().withMessage('Proveedor es requerido'),
  body('order_date').isISO8601().withMessage('Fecha de orden debe ser válida'),
  body('items').isArray({ min: 1 }).withMessage('Debe incluir al menos un item'),
  body('items.*.perfume_id').isInt().withMessage('ID de perfume debe ser un número entero'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Cantidad debe ser un número entero positivo'),
  body('items.*.unit_price_usd').isDecimal().withMessage('Precio unitario debe ser un número válido')
], async (req, res) => {
  const client = await pool.connect();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      order_number,
      supplier,
      order_date,
      shipping_cost_usd = 0,
      taxes_usd = 0,
      notes,
      items
    } = req.body;

    await client.query('BEGIN');

    // Verificar si el número de orden ya existe
    const existingOrder = await client.query(
      'SELECT id FROM purchase_orders WHERE order_number = $1',
      [order_number]
    );

    if (existingOrder.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El número de orden ya existe' });
    }

    // Calcular totales
    let total_amount_usd = 0;
    for (const item of items) {
      total_amount_usd += item.quantity * item.unit_price_usd;
    }

    const total_cost_usd = total_amount_usd + shipping_cost_usd + taxes_usd;

    // Crear orden de compra
    const orderResult = await client.query(
      `INSERT INTO purchase_orders 
       (order_number, supplier, total_amount_usd, shipping_cost_usd, taxes_usd, 
        total_cost_usd, order_date, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [order_number, supplier, total_amount_usd, shipping_cost_usd, taxes_usd,
       total_cost_usd, order_date, notes, 'demo-user-123']
    );

    const order = orderResult.rows[0];

    // Crear items de la orden
    const createdItems = [];
    for (const item of items) {
      const total_price_usd = item.quantity * item.unit_price_usd;
      
      const itemResult = await client.query(
        `INSERT INTO purchase_items 
         (purchase_order_id, perfume_id, quantity, unit_price_usd, total_price_usd)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [order.id, item.perfume_id, item.quantity, item.unit_price_usd, total_price_usd]
      );

      createdItems.push(itemResult.rows[0]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Orden de compra creada exitosamente',
      order,
      items: createdItems
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creando orden de compra:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

// Actualizar estado de orden de compra
router.patch('/:id/status', [
  body('status').isIn(['pending', 'shipped', 'delivered', 'cancelled']).withMessage('Estado inválido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      'UPDATE purchase_orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Orden de compra no encontrada' });
    }

    res.json({
      message: 'Estado de orden actualizado exitosamente',
      order: result.rows[0]
    });

  } catch (error) {
    console.error('Error actualizando estado:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Agregar item a orden existente
router.post('/:id/items', [
  body('perfume_id').isInt().withMessage('ID de perfume debe ser un número entero'),
  body('quantity').isInt({ min: 1 }).withMessage('Cantidad debe ser un número entero positivo'),
  body('unit_price_usd').isDecimal().withMessage('Precio unitario debe ser un número válido')
], async (req, res) => {
  const client = await pool.connect();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { perfume_id, quantity, unit_price_usd } = req.body;

    await client.query('BEGIN');

    // Verificar que la orden existe y pertenece al usuario
    const orderResult = await client.query(
      'SELECT * FROM purchase_orders WHERE id = $1 AND user_id = $2',
      [id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden de compra no encontrada' });
    }

    const order = orderResult.rows[0];

    // Crear item
    const total_price_usd = quantity * unit_price_usd;
    const itemResult = await client.query(
      `INSERT INTO purchase_items 
       (purchase_order_id, perfume_id, quantity, unit_price_usd, total_price_usd)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, perfume_id, quantity, unit_price_usd, total_price_usd]
    );

    // Actualizar totales de la orden
    const new_total_amount = parseFloat(order.total_amount_usd) + total_price_usd;
    const new_total_cost = new_total_amount + parseFloat(order.shipping_cost_usd) + parseFloat(order.taxes_usd);

    await client.query(
      'UPDATE purchase_orders SET total_amount_usd = $1, total_cost_usd = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      [new_total_amount, new_total_cost, id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Item agregado exitosamente',
      item: itemResult.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error agregando item:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

// Eliminar item de orden
router.delete('/:id/items/:itemId', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id, itemId } = req.params;

    await client.query('BEGIN');

    // Verificar que la orden existe y pertenece al usuario
    const orderResult = await client.query(
      'SELECT * FROM purchase_orders WHERE id = $1 AND user_id = $2',
      [id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Orden de compra no encontrada' });
    }

    // Obtener item a eliminar
    const itemResult = await client.query(
      'SELECT * FROM purchase_items WHERE id = $1 AND purchase_order_id = $2',
      [itemId, id]
    );

    if (itemResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item no encontrado' });
    }

    const item = itemResult.rows[0];
    const order = orderResult.rows[0];

    // Eliminar item
    await client.query(
      'DELETE FROM purchase_items WHERE id = $1',
      [itemId]
    );

    // Actualizar totales de la orden
    const new_total_amount = parseFloat(order.total_amount_usd) - parseFloat(item.total_price_usd);
    const new_total_cost = new_total_amount + parseFloat(order.shipping_cost_usd) + parseFloat(order.taxes_usd);

    await client.query(
      'UPDATE purchase_orders SET total_amount_usd = $1, total_cost_usd = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      [new_total_amount, new_total_cost, id]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Item eliminado exitosamente'
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error eliminando item:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  } finally {
    client.release();
  }
});

module.exports = router;

