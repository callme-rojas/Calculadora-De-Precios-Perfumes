const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Obtener KPIs principales del dashboard
router.get('/kpis', async (req, res) => {
  try {
    const { period = '30' } = req.query; // días
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // KPIs de Exchange
    const exchangeResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_bs ELSE 0 END), 0) as total_invested_bs,
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_usdt ELSE 0 END), 0) as total_usdt_bought,
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usdt ELSE 0 END), 0) as total_usdt_sold,
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usd ELSE 0 END), 0) as total_usd_received,
        COUNT(*) as total_exchange_operations
       FROM exchange_operations 
       WHERE user_id = $1 AND created_at >= $2`,
      [req.user.userId, startDate]
    );

    // KPIs de Inventario
    const inventoryResult = await pool.query(
      `SELECT 
        COUNT(DISTINCT il.perfume_id) as unique_products,
        SUM(il.remaining_quantity) as total_units_in_stock,
        COALESCE(SUM(il.remaining_quantity * il.total_cost_per_unit_usd), 0) as total_inventory_value,
        COUNT(il.id) as total_lots
       FROM inventory_lots il
       WHERE il.user_id = $1 AND il.remaining_quantity > 0`,
      [req.user.userId]
    );

    // KPIs de Ventas
    const salesResult = await pool.query(
      `SELECT 
        COUNT(*) as total_sales,
        SUM(quantity) as total_units_sold,
        COALESCE(SUM(amount_usd), 0) as total_revenue,
        COALESCE(SUM(profit_usd), 0) as total_profit,
        COALESCE(AVG(profit_margin), 0) as avg_profit_margin,
        COALESCE(SUM(CASE WHEN currency = 'USD' THEN total_amount ELSE 0 END), 0) as revenue_usd,
        COALESCE(SUM(CASE WHEN currency = 'BS' THEN total_amount ELSE 0 END), 0) as revenue_bs
       FROM sales 
       WHERE user_id = $1 AND sale_date >= $2`,
      [req.user.userId, startDate.toISOString().split('T')[0]]
    );

    // KPIs de Compras
    const purchasesResult = await pool.query(
      `SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total_cost_usd), 0) as total_purchased,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders
       FROM purchase_orders 
       WHERE user_id = $1 AND order_date >= $2`,
      [req.user.userId, startDate.toISOString().split('T')[0]]
    );

    // Balance actual
    const balanceResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_usdt ELSE 0 END), 0) - 
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usdt ELSE 0 END), 0) as usdt_balance,
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usd ELSE 0 END), 0) as usd_balance,
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_bs ELSE 0 END), 0) as bs_invested
       FROM exchange_operations 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    res.json({
      period_days: parseInt(period),
      exchange: exchangeResult.rows[0],
      inventory: inventoryResult.rows[0],
      sales: salesResult.rows[0],
      purchases: purchasesResult.rows[0],
      balance: balanceResult.rows[0]
    });

  } catch (error) {
    console.error('Error obteniendo KPIs:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener gráficos de tendencias
router.get('/charts', async (req, res) => {
  try {
    const { period = '30' } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Ventas por día
    const dailySalesResult = await pool.query(
      `SELECT 
        sale_date,
        COUNT(*) as sales_count,
        SUM(amount_usd) as revenue,
        SUM(profit_usd) as profit
       FROM sales 
       WHERE user_id = $1 AND sale_date >= $2
       GROUP BY sale_date
       ORDER BY sale_date`,
      [req.user.userId, startDate.toISOString().split('T')[0]]
    );

    // Ventas por producto (top 10)
    const topProductsResult = await pool.query(
      `SELECT 
        p.name,
        p.brand,
        SUM(s.amount_usd) as revenue,
        SUM(s.profit_usd) as profit,
        SUM(s.quantity) as units_sold
       FROM sales s
       JOIN perfumes p ON s.perfume_id = p.id
       WHERE s.user_id = $1 AND s.sale_date >= $2
       GROUP BY p.id, p.name, p.brand
       ORDER BY revenue DESC
       LIMIT 10`,
      [req.user.userId, startDate.toISOString().split('T')[0]]
    );

    // Operaciones de exchange por día
    const dailyExchangeResult = await pool.query(
      `SELECT 
        DATE(created_at) as date,
        type,
        SUM(CASE WHEN type = 'buy_usdt' THEN amount_bs ELSE 0 END) as bs_invested,
        SUM(CASE WHEN type = 'sell_usdt' THEN amount_usd ELSE 0 END) as usd_received
       FROM exchange_operations 
       WHERE user_id = $1 AND created_at >= $2
       GROUP BY DATE(created_at), type
       ORDER BY date`,
      [req.user.userId, startDate]
    );

    // Inventario por marca
    const inventoryByBrandResult = await pool.query(
      `SELECT 
        p.brand,
        COUNT(DISTINCT p.id) as products_count,
        SUM(il.remaining_quantity) as total_stock,
        SUM(il.remaining_quantity * il.total_cost_per_unit_usd) as total_value
       FROM inventory_lots il
       JOIN perfumes p ON il.perfume_id = p.id
       WHERE il.user_id = $1 AND il.remaining_quantity > 0
       GROUP BY p.brand
       ORDER BY total_value DESC`,
      [req.user.userId]
    );

    res.json({
      daily_sales: dailySalesResult.rows,
      top_products: topProductsResult.rows,
      daily_exchange: dailyExchangeResult.rows,
      inventory_by_brand: inventoryByBrandResult.rows
    });

  } catch (error) {
    console.error('Error obteniendo gráficos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener alertas y notificaciones
router.get('/alerts', async (req, res) => {
  try {
    const alerts = [];

    // Stock bajo
    const lowStockResult = await pool.query(
      `SELECT 
        p.name,
        p.brand,
        SUM(il.remaining_quantity) as total_stock
       FROM inventory_lots il
       JOIN perfumes p ON il.perfume_id = p.id
       WHERE il.user_id = $1 AND il.remaining_quantity > 0
       GROUP BY p.id, p.name, p.brand
       HAVING SUM(il.remaining_quantity) <= 5
       ORDER BY total_stock ASC`,
      [req.user.userId]
    );

    if (lowStockResult.rows.length > 0) {
      alerts.push({
        type: 'low_stock',
        severity: 'warning',
        title: 'Stock Bajo',
        message: `${lowStockResult.rows.length} productos con stock bajo (≤5 unidades)`,
        data: lowStockResult.rows
      });
    }

    // Órdenes pendientes
    const pendingOrdersResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM purchase_orders 
       WHERE user_id = $1 AND status = 'pending'`,
      [req.user.userId]
    );

    if (parseInt(pendingOrdersResult.rows[0].count) > 0) {
      alerts.push({
        type: 'pending_orders',
        severity: 'info',
        title: 'Órdenes Pendientes',
        message: `${pendingOrdersResult.rows[0].count} órdenes de compra pendientes`,
        count: parseInt(pendingOrdersResult.rows[0].count)
      });
    }

    // Envíos en tránsito
    const inTransitResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM shipments 
       WHERE user_id = $1 AND status = 'in_transit'`,
      [req.user.userId]
    );

    if (parseInt(inTransitResult.rows[0].count) > 0) {
      alerts.push({
        type: 'in_transit',
        severity: 'info',
        title: 'Envíos en Tránsito',
        message: `${inTransitResult.rows[0].count} envíos en camino`,
        count: parseInt(inTransitResult.rows[0].count)
      });
    }

    // Ventas recientes (últimas 24 horas)
    const recentSalesResult = await pool.query(
      `SELECT COUNT(*) as count, SUM(amount_usd) as revenue
       FROM sales 
       WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '24 hours'`,
      [req.user.userId]
    );

    if (parseInt(recentSalesResult.rows[0].count) > 0) {
      alerts.push({
        type: 'recent_sales',
        severity: 'success',
        title: 'Ventas Recientes',
        message: `${recentSalesResult.rows[0].count} ventas en las últimas 24 horas`,
        revenue: parseFloat(recentSalesResult.rows[0].revenue)
      });
    }

    res.json({
      alerts,
      total_alerts: alerts.length
    });

  } catch (error) {
    console.error('Error obteniendo alertas:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Obtener resumen financiero
router.get('/financial-summary', async (req, res) => {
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

    // Resumen financiero
    const financialResult = await pool.query(
      `SELECT 
        COALESCE(SUM(s.amount_usd), 0) as total_revenue,
        COALESCE(SUM(s.cost_usd), 0) as total_cost,
        COALESCE(SUM(s.profit_usd), 0) as total_profit,
        COALESCE(AVG(s.profit_margin), 0) as avg_profit_margin,
        COUNT(s.id) as total_sales
       FROM sales s
       WHERE s.user_id = $1${dateFilter}`,
      params
    );

    // Inversión total
    const investmentResult = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'buy_usdt' THEN amount_bs ELSE 0 END), 0) as total_invested_bs,
        COALESCE(SUM(CASE WHEN type = 'sell_usdt' THEN amount_usd ELSE 0 END), 0) as total_usd_available
       FROM exchange_operations 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    // Valor del inventario
    const inventoryValueResult = await pool.query(
      `SELECT 
        COALESCE(SUM(remaining_quantity * total_cost_per_unit_usd), 0) as inventory_value,
        SUM(remaining_quantity) as total_units
       FROM inventory_lots 
       WHERE user_id = $1 AND remaining_quantity > 0`,
      [req.user.userId]
    );

    const financial = financialResult.rows[0];
    const investment = investmentResult.rows[0];
    const inventory = inventoryValueResult.rows[0];

    // Calcular ROI
    const totalInvestment = parseFloat(investment.total_invested_bs);
    const totalProfit = parseFloat(financial.total_profit);
    const roi = totalInvestment > 0 ? (totalProfit / totalInvestment) * 100 : 0;

    res.json({
      period: {
        start_date: start_date || null,
        end_date: end_date || null
      },
      sales: {
        revenue: parseFloat(financial.total_revenue),
        cost: parseFloat(financial.total_cost),
        profit: parseFloat(financial.total_profit),
        margin: parseFloat(financial.avg_profit_margin),
        count: parseInt(financial.total_sales)
      },
      investment: {
        total_invested_bs: parseFloat(investment.total_invested_bs),
        usd_available: parseFloat(investment.total_usd_available),
        roi_percentage: parseFloat(roi.toFixed(2))
      },
      inventory: {
        value: parseFloat(inventory.inventory_value),
        units: parseInt(inventory.total_units)
      },
      summary: {
        total_assets: parseFloat(investment.total_usd_available) + parseFloat(inventory.inventory_value),
        net_worth: parseFloat(investment.total_usd_available) + parseFloat(inventory.inventory_value) + parseFloat(financial.total_profit)
      }
    });

  } catch (error) {
    console.error('Error obteniendo resumen financiero:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;

