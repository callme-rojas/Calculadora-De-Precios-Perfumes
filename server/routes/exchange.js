const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Obtener todas las operaciones de exchange
router.get('/operations', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        id, type, amount_bs, amount_usdt, amount_usd, 
        exchange_rate, commission, notes, created_at
       FROM exchange_operations 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [req.user.userId]
    );

    res.json({
      operations: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Error obteniendo operaciones:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Registrar compra de USDT
router.post('/buy-usdt', [
  body('amount_bs').isDecimal().withMessage('Monto en Bs debe ser un número válido'),
  body('exchange_rate').isDecimal().withMessage('Tipo de cambio debe ser un número válido'),
  body('commission').optional().isDecimal().withMessage('Comisión debe ser un número válido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount_bs, exchange_rate, commission = 0, notes } = req.body;

    // Calcular USDT recibido
    const amount_usdt = (amount_bs - commission) / exchange_rate;

    const result = await pool.query(
      `INSERT INTO exchange_operations 
       (type, amount_bs, amount_usdt, exchange_rate, commission, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      ['buy_usdt', amount_bs, amount_usdt, exchange_rate, commission, notes, req.user.userId]
    );

    res.status(201).json({
      message: 'Compra de USDT registrada exitosamente',
      operation: result.rows[0]
    });

  } catch (error) {
    console.error('Error registrando compra de USDT:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Registrar venta de USDT
router.post('/sell-usdt', [
  body('amount_usdt').isDecimal().withMessage('Monto en USDT debe ser un número válido'),
  body('exchange_rate').isDecimal().withMessage('Tipo de cambio debe ser un número válido'),
  body('commission').optional().isDecimal().withMessage('Comisión debe ser un número válido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount_usdt, exchange_rate, commission = 0, notes } = req.body;

    // Calcular USD recibido
    const amount_usd = (amount_usdt - commission) * exchange_rate;

    const result = await pool.query(
      `INSERT INTO exchange_operations 
       (type, amount_usdt, amount_usd, exchange_rate, commission, notes, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      ['sell_usdt', amount_usdt, amount_usd, exchange_rate, commission, notes, req.user.userId]
    );

    res.status(201).json({
      message: 'Venta de USDT registrada exitosamente',
      operation: result.rows[0]
    });

  } catch (error) {
    console.error('Error registrando venta de USDT:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener balance actual
router.get('/balance', async (req, res) => {
  try {
    // Calcular balance de USDT
    const usdtResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_usdt ELSE 0 END), 0) as total_bought,
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usdt ELSE 0 END), 0) as total_sold
       FROM exchange_operations 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    const usdtBalance = usdtResult.rows[0].total_bought - usdtResult.rows[0].total_sold;

    // Calcular balance de USD
    const usdResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usd ELSE 0 END), 0) as total_received
       FROM exchange_operations 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    const usdBalance = usdResult.rows[0].total_received;

    // Calcular total invertido en Bs
    const bsResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_bs ELSE 0 END), 0) as total_invested
       FROM exchange_operations 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    const bsInvested = bsResult.rows[0].total_invested;

    res.json({
      balances: {
        usdt: parseFloat(usdtBalance.toFixed(8)),
        usd: parseFloat(usdBalance.toFixed(2)),
        bs_invested: parseFloat(bsInvested.toFixed(2))
      },
      summary: {
        total_operations: (await pool.query(
          'SELECT COUNT(*) FROM exchange_operations WHERE user_id = $1',
          [req.user.userId]
        )).rows[0].count
      }
    });

  } catch (error) {
    console.error('Error obteniendo balance:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener tipos de cambio actuales
router.get('/rates', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT from_currency, to_currency, rate, date, source
       FROM exchange_rates 
       WHERE date = CURRENT_DATE
       ORDER BY from_currency, to_currency`
    );

    res.json({
      rates: result.rows,
      date: new Date().toISOString().split('T')[0]
    });

  } catch (error) {
    console.error('Error obteniendo tipos de cambio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Actualizar tipos de cambio
router.post('/rates', [
  body('rates').isArray().withMessage('Rates debe ser un array'),
  body('rates.*.from_currency').isLength({ min: 3, max: 3 }).withMessage('From currency debe tener 3 caracteres'),
  body('rates.*.to_currency').isLength({ min: 3, max: 3 }).withMessage('To currency debe tener 3 caracteres'),
  body('rates.*.rate').isDecimal().withMessage('Rate debe ser un número válido')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rates } = req.body;

    // Insertar o actualizar tipos de cambio
    for (const rate of rates) {
      await pool.query(
        `INSERT INTO exchange_rates (from_currency, to_currency, rate, date, source)
         VALUES ($1, $2, $3, CURRENT_DATE, 'manual')
         ON CONFLICT (from_currency, to_currency, date) 
         DO UPDATE SET rate = EXCLUDED.rate, source = EXCLUDED.source`,
        [rate.from_currency, rate.to_currency, rate.rate]
      );
    }

    res.json({
      message: 'Tipos de cambio actualizados exitosamente',
      updated_rates: rates.length
    });

  } catch (error) {
    console.error('Error actualizando tipos de cambio:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

