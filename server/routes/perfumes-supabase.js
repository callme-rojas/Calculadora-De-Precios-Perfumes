const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener todos los perfumes
router.get('/', async (req, res) => {
  try {
    const { search, brand, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * parseInt(limit);

    let query = `
      SELECT * FROM perfumes
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (name ILIKE $${paramCount} OR brand ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    if (brand) {
      paramCount++;
      query += ` AND brand ILIKE $${paramCount}`;
      queryParams.push(`%${brand}%`);
    }

    query += ` ORDER BY brand, name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(parseInt(limit), offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros para paginación
    let countQuery = 'SELECT COUNT(*) FROM perfumes WHERE 1=1';
    const countParams = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND (name ILIKE $${countParamCount} OR brand ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    if (brand) {
      countParamCount++;
      countQuery += ` AND brand ILIKE $${countParamCount}`;
      countParams.push(`%${brand}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      perfumes: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error obteniendo perfumes:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener perfume por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM perfumes WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error obteniendo perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Crear nuevo perfume
router.post('/', [
  body('name').notEmpty().withMessage('El nombre es requerido'),
  body('brand').notEmpty().withMessage('La marca es requerida'),
  body('price_usd').isNumeric().withMessage('El precio en USD debe ser numérico'),
  body('shipping_usa_to_bolivia_usd').isNumeric().withMessage('El costo de envío debe ser numérico'),
  body('usdt_to_bs_rate').isNumeric().withMessage('La tasa de cambio debe ser numérica')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      brand,
      size,
      price_usd,
      shipping_usa_to_bolivia_usd,
      usdt_to_bs_rate,
      tracking_number,
      shipping_company,
      shipping_address,
      payment_photo_url,
      perfume_photo_url,
      receipt_photo_url
    } = req.body;

    // Calcular costo total en bolivianos
    const total_cost_bs = (parseFloat(price_usd) + parseFloat(shipping_usa_to_bolivia_usd)) * parseFloat(usdt_to_bs_rate);

    const query = `
      INSERT INTO perfumes (
        name, brand, size, price_usd, shipping_usa_to_bolivia_usd, 
        usdt_to_bs_rate, total_cost_bs, tracking_number, shipping_company, 
        shipping_address, payment_photo_url, perfume_photo_url, receipt_photo_url, is_sold
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;

    const values = [
      name,
      brand,
      size,
      parseFloat(price_usd),
      parseFloat(shipping_usa_to_bolivia_usd),
      parseFloat(usdt_to_bs_rate),
      total_cost_bs,
      tracking_number,
      shipping_company,
      shipping_address,
      payment_photo_url,
      perfume_photo_url,
      receipt_photo_url,
      false
    ];

    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar perfume
router.put('/:id', [
  body('name').notEmpty().withMessage('El nombre es requerido'),
  body('brand').notEmpty().withMessage('La marca es requerida'),
  body('price_usd').isNumeric().withMessage('El precio en USD debe ser numérico'),
  body('shipping_usa_to_bolivia_usd').isNumeric().withMessage('El costo de envío debe ser numérico'),
  body('usdt_to_bs_rate').isNumeric().withMessage('La tasa de cambio debe ser numérica')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const {
      name,
      brand,
      size,
      price_usd,
      shipping_usa_to_bolivia_usd,
      usdt_to_bs_rate,
      tracking_number,
      shipping_company,
      shipping_address,
      payment_photo_url,
      perfume_photo_url,
      receipt_photo_url
    } = req.body;

    // Calcular costo total en bolivianos
    const total_cost_bs = (parseFloat(price_usd) + parseFloat(shipping_usa_to_bolivia_usd)) * parseFloat(usdt_to_bs_rate);

    const query = `
      UPDATE perfumes SET
        name = $1, brand = $2, size = $3, price_usd = $4, 
        shipping_usa_to_bolivia_usd = $5, usdt_to_bs_rate = $6, 
        total_cost_bs = $7, tracking_number = $8, shipping_company = $9, 
        shipping_address = $10, payment_photo_url = $11, 
        perfume_photo_url = $12, receipt_photo_url = $13, 
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $14
      RETURNING *
    `;

    const values = [
      name,
      brand,
      size,
      parseFloat(price_usd),
      parseFloat(shipping_usa_to_bolivia_usd),
      parseFloat(usdt_to_bs_rate),
      total_cost_bs,
      tracking_number,
      shipping_company,
      shipping_address,
      payment_photo_url,
      perfume_photo_url,
      receipt_photo_url,
      id
    ];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error actualizando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Marcar perfume como vendido
router.post('/:id/sell', [
  body('sale_price_bs').isNumeric().withMessage('El precio de venta debe ser numérico')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { sale_price_bs } = req.body;

    const query = `
      UPDATE perfumes SET
        is_sold = true,
        sale_price_bs = $1,
        sale_date = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;

    const result = await pool.query(query, [parseFloat(sale_price_bs), id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error marcando perfume como vendido:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Eliminar perfume
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM perfumes WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json({ message: 'Perfume eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
