const express = require('express');
const { body, validationResult } = require('express-validator');
const { supabase } = require('../config/database');

const router = express.Router();

// Obtener todos los perfumes
router.get('/', async (req, res) => {
  try {
    const { search, brand, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, 
        COALESCE(il.remaining_quantity, 0) as stock_quantity,
        COALESCE(il.total_cost_per_unit_usd, 0) as avg_cost_per_unit
      FROM perfumes p
      LEFT JOIN (
        SELECT perfume_id, 
          SUM(remaining_quantity) as remaining_quantity,
          AVG(total_cost_per_unit_usd) as total_cost_per_unit_usd
        FROM inventory_lots 
        WHERE remaining_quantity > 0
        GROUP BY perfume_id
      ) il ON p.id = il.perfume_id
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (p.name ILIKE $${paramCount} OR p.brand ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    if (brand) {
      paramCount++;
      query += ` AND p.brand ILIKE $${paramCount}`;
      queryParams.push(`%${brand}%`);
    }

    query += ` ORDER BY p.brand, p.name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Obtener total de registros para paginación
    let countQuery = 'SELECT COUNT(*) FROM perfumes p WHERE 1=1';
    const countParams = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND (p.name ILIKE $${countParamCount} OR p.brand ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    if (brand) {
      countParamCount++;
      countQuery += ` AND p.brand ILIKE $${countParamCount}`;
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
        pages: Math.ceil(total / limit)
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

    const result = await pool.query(
      `SELECT p.*, 
        COALESCE(il.remaining_quantity, 0) as stock_quantity,
        COALESCE(il.avg_cost_per_unit, 0) as avg_cost_per_unit,
        COALESCE(s.total_sold, 0) as total_sold,
        COALESCE(s.total_revenue, 0) as total_revenue
      FROM perfumes p
      LEFT JOIN (
        SELECT perfume_id, 
          SUM(remaining_quantity) as remaining_quantity,
          AVG(total_cost_per_unit_usd) as avg_cost_per_unit
        FROM inventory_lots 
        WHERE remaining_quantity > 0
        GROUP BY perfume_id
      ) il ON p.id = il.perfume_id
      LEFT JOIN (
        SELECT perfume_id,
          SUM(quantity) as total_sold,
          SUM(amount_usd) as total_revenue
        FROM sales
        GROUP BY perfume_id
      ) s ON p.id = s.perfume_id
      WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json({ perfume: result.rows[0] });

  } catch (error) {
    console.error('Error obteniendo perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Crear nuevo perfume
router.post('/', [
  body('name').notEmpty().withMessage('Nombre del perfume es requerido'),
  body('brand').notEmpty().withMessage('Marca es requerida'),
  body('size_ml').isInt({ min: 1 }).withMessage('Tamaño debe ser un número entero positivo'),
  body('price_usd').isFloat({ min: 0 }).withMessage('Precio USD debe ser un número positivo'),
  body('shipping_usa_to_bolivia_usd').isFloat({ min: 0 }).withMessage('Envío USA debe ser un número positivo'),
  body('usdt_to_bs_rate').isFloat({ min: 0 }).withMessage('Tipo cambio USDT/BS debe ser un número positivo')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      name, 
      brand, 
      size_ml, 
      description,
      price_usd,
      shipping_usa_to_bolivia_usd,
      usdt_to_bs_rate,
      tracking_number,
      shipping_company,
      shipping_address,
      payment_photo,
      perfume_photo,
      receipt_photo
    } = req.body;

    console.log('Datos recibidos:', req.body);
    console.log('Imágenes Base64 recibidas:', { 
      payment_photo: payment_photo ? `Sí (${payment_photo.length} chars)` : 'No',
      perfume_photo: perfume_photo ? `Sí (${perfume_photo.length} chars)` : 'No', 
      receipt_photo: receipt_photo ? `Sí (${receipt_photo.length} chars)` : 'No'
    });

    // Verificar si ya existe un perfume con el mismo nombre y marca
    const existingPerfume = await pool.query(
      'SELECT id FROM perfumes WHERE name = $1 AND brand = $2',
      [name, brand]
    );

    if (existingPerfume.rows.length > 0) {
      return res.status(400).json({ error: 'Ya existe un perfume con este nombre y marca' });
    }

    const result = await pool.query(
      `INSERT INTO perfumes (
        name, brand, size_ml, description,
        price_usd, shipping_usa_to_bolivia_usd, usdt_to_bs_rate,
        tracking_number, shipping_company, shipping_address,
        payment_photo_url, perfume_photo_url, receipt_photo_url
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        name, brand, size_ml, description,
        price_usd, shipping_usa_to_bolivia_usd, usdt_to_bs_rate,
        tracking_number, shipping_company, shipping_address,
        payment_photo, perfume_photo, receipt_photo
      ]
    );

    res.status(201).json({
      message: 'Perfume creado exitosamente',
      perfume: result.rows[0]
    });

  } catch (error) {
    console.error('Error creando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar perfume
router.put('/:id', [
  body('name').optional().notEmpty().withMessage('Nombre del perfume no puede estar vacío'),
  body('brand').optional().notEmpty().withMessage('Marca no puede estar vacía'),
  body('size_ml').optional().isInt({ min: 1 }).withMessage('Tamaño debe ser un número entero positivo'),
  body('sale_price_bs').optional().isFloat({ min: 0 }).withMessage('Precio de venta debe ser un número positivo'),
  body('is_sold').optional().isBoolean().withMessage('is_sold debe ser true o false')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { 
      name, brand, size_ml, description, sale_price_bs, is_sold,
      price_usd, shipping_usa_to_bolivia_usd, usdt_to_bs_rate,
      tracking_number, shipping_company, shipping_address,
      payment_photo, perfume_photo, receipt_photo
    } = req.body;

    console.log('Actualizando perfume:', { id, name, brand });
    console.log('Imágenes Base64 recibidas para actualización:', { 
      payment_photo: payment_photo ? `Sí (${payment_photo.length} chars)` : 'No',
      perfume_photo: perfume_photo ? `Sí (${perfume_photo.length} chars)` : 'No', 
      receipt_photo: receipt_photo ? `Sí (${receipt_photo.length} chars)` : 'No'
    });

    // Verificar si el perfume existe
    const existingPerfume = await pool.query(
      'SELECT id FROM perfumes WHERE id = $1',
      [id]
    );

    if (existingPerfume.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    // Construir query dinámico para actualización
    const updateFields = [];
    const values = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      values.push(name);
    }

    if (brand !== undefined) {
      paramCount++;
      updateFields.push(`brand = $${paramCount}`);
      values.push(brand);
    }

    if (size_ml !== undefined) {
      paramCount++;
      updateFields.push(`size_ml = $${paramCount}`);
      values.push(size_ml);
    }

    if (description !== undefined) {
      paramCount++;
      updateFields.push(`description = $${paramCount}`);
      values.push(description);
    }

    if (sale_price_bs !== undefined) {
      paramCount++;
      updateFields.push(`sale_price_bs = $${paramCount}`);
      values.push(sale_price_bs);
    }

    if (is_sold !== undefined) {
      paramCount++;
      updateFields.push(`is_sold = $${paramCount}`);
      values.push(is_sold);
      
      // Si se marca como vendido, agregar fecha de venta
      if (is_sold === true) {
        paramCount++;
        updateFields.push(`sale_date = CURRENT_TIMESTAMP`);
      }
    }

    // Agregar campos de costo
    if (price_usd !== undefined) {
      paramCount++;
      updateFields.push(`price_usd = $${paramCount}`);
      values.push(price_usd);
    }

    if (shipping_usa_to_bolivia_usd !== undefined) {
      paramCount++;
      updateFields.push(`shipping_usa_to_bolivia_usd = $${paramCount}`);
      values.push(shipping_usa_to_bolivia_usd);
    }

    if (usdt_to_bs_rate !== undefined) {
      paramCount++;
      updateFields.push(`usdt_to_bs_rate = $${paramCount}`);
      values.push(usdt_to_bs_rate);
    }

    // Agregar campos de tracking
    if (tracking_number !== undefined) {
      paramCount++;
      updateFields.push(`tracking_number = $${paramCount}`);
      values.push(tracking_number);
    }

    if (shipping_company !== undefined) {
      paramCount++;
      updateFields.push(`shipping_company = $${paramCount}`);
      values.push(shipping_company);
    }

    if (shipping_address !== undefined) {
      paramCount++;
      updateFields.push(`shipping_address = $${paramCount}`);
      values.push(shipping_address);
    }

    // Agregar campos de imágenes
    if (payment_photo !== undefined) {
      paramCount++;
      updateFields.push(`payment_photo_url = $${paramCount}`);
      values.push(payment_photo);
    }

    if (perfume_photo !== undefined) {
      paramCount++;
      updateFields.push(`perfume_photo_url = $${paramCount}`);
      values.push(perfume_photo);
    }

    if (receipt_photo !== undefined) {
      paramCount++;
      updateFields.push(`receipt_photo_url = $${paramCount}`);
      values.push(receipt_photo);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE perfumes SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`;
    const result = await pool.query(query, values);

    res.json({
      message: 'Perfume actualizado exitosamente',
      perfume: result.rows[0]
    });

  } catch (error) {
    console.error('Error actualizando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Eliminar perfume
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si el perfume tiene inventario o ventas
    const inventoryCheck = await pool.query(
      'SELECT COUNT(*) FROM inventory_lots WHERE perfume_id = $1 AND remaining_quantity > 0',
      [id]
    );

    const salesCheck = await pool.query(
      'SELECT COUNT(*) FROM sales WHERE perfume_id = $1',
      [id]
    );

    if (parseInt(inventoryCheck.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el perfume porque tiene inventario disponible' 
      });
    }

    if (parseInt(salesCheck.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el perfume porque tiene ventas registradas' 
      });
    }

    const result = await pool.query(
      'DELETE FROM perfumes WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json({
      message: 'Perfume eliminado exitosamente',
      perfume: result.rows[0]
    });

  } catch (error) {
    console.error('Error eliminando perfume:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Marcar perfume como vendido
router.post('/:id/sell', [
  body('sale_price_bs').isFloat({ min: 0 }).withMessage('Precio de venta debe ser un número positivo')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { sale_price_bs } = req.body;

    const result = await pool.query(
      `UPDATE perfumes 
       SET is_sold = true, sale_price_bs = $1, sale_date = CURRENT_TIMESTAMP
       WHERE id = $2 
       RETURNING *`,
      [sale_price_bs, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Perfume no encontrado' });
    }

    res.json({
      message: 'Perfume marcado como vendido exitosamente',
      perfume: result.rows[0]
    });

  } catch (error) {
    console.error('Error marcando perfume como vendido:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener marcas únicas
router.get('/brands/list', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT DISTINCT brand FROM perfumes ORDER BY brand'
    );

    res.json({
      brands: result.rows.map(row => row.brand)
    });

  } catch (error) {
    console.error('Error obteniendo marcas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

