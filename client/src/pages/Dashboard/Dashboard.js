import React from 'react';
import { useQuery } from 'react-query';
import { dashboardAPI } from '../../services/api';
import KPICard from '../../components/Dashboard/KPICard';
import ChartCard from '../../components/Dashboard/ChartCard';
import AlertsCard from '../../components/Dashboard/AlertsCard';
import { 
  CurrencyDollarIcon, 
  CubeIcon, 
  ChartBarIcon, 
  ShoppingBagIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const { data: kpis, isLoading: kpisLoading } = useQuery(
    'dashboard-kpis',
    () => dashboardAPI.getKPIs(30),
    { refetchInterval: 30000 }
  );

  const { data: charts, isLoading: chartsLoading } = useQuery(
    'dashboard-charts',
    () => dashboardAPI.getCharts(30)
  );

  const { data: alerts, isLoading: alertsLoading } = useQuery(
    'dashboard-alerts',
    () => dashboardAPI.getAlerts(),
    { refetchInterval: 60000 }
  );

  if (kpisLoading || chartsLoading || alertsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const kpiData = kpis?.data;
  const chartData = charts?.data;
  const alertData = alerts?.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Resumen general de tu negocio de perfumes
        </p>
      </div>

      {/* Alerts */}
      {alertData?.alerts?.length > 0 && (
        <AlertsCard alerts={alertData.alerts} />
      )}

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Capital Invertido"
          value={`Bs ${kpiData?.balance?.bs_invested?.toLocaleString() || '0'}`}
          icon={CurrencyDollarIcon}
          trend={null}
          color="blue"
        />
        
        <KPICard
          title="Balance USD"
          value={`$${kpiData?.balance?.usd_balance?.toLocaleString() || '0'}`}
          icon={CurrencyDollarIcon}
          trend={null}
          color="green"
        />
        
        <KPICard
          title="Inventario"
          value={`${kpiData?.inventory?.total_units_in_stock || '0'} unidades`}
          icon={CubeIcon}
          trend={null}
          color="purple"
        />
        
        <KPICard
          title="Valor Inventario"
          value={`$${kpiData?.inventory?.total_inventory_value?.toLocaleString() || '0'}`}
          icon={ArrowTrendingUpIcon}
          trend={null}
          color="indigo"
        />
      </div>

      {/* Sales KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <KPICard
          title="Ventas (30 días)"
          value={kpiData?.sales?.total_sales || '0'}
          subtitle={`$${kpiData?.sales?.total_revenue?.toLocaleString() || '0'} en ingresos`}
          icon={ChartBarIcon}
          trend={null}
          color="green"
        />
        
        <KPICard
          title="Ganancia Total"
          value={`$${kpiData?.sales?.total_profit?.toLocaleString() || '0'}`}
          subtitle={`${typeof kpiData?.sales?.avg_profit_margin === 'number' ? kpiData.sales.avg_profit_margin.toFixed(1) : '0'}% margen promedio`}
          icon={ArrowTrendingUpIcon}
          trend={null}
          color="emerald"
        />
        
        <KPICard
          title="Órdenes Pendientes"
          value={kpiData?.purchases?.pending_orders || '0'}
          subtitle={`${kpiData?.purchases?.delivered_orders || '0'} entregadas`}
          icon={ShoppingBagIcon}
          trend={null}
          color="orange"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Ventas Diarias"
          data={chartData?.daily_sales}
          type="line"
          dataKey="revenue"
          xAxisKey="sale_date"
        />
        
        <ChartCard
          title="Top Productos"
          data={chartData?.top_products}
          type="bar"
          dataKey="revenue"
          xAxisKey="name"
        />
      </div>

      {/* Inventory by Brand */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Inventario por Marca"
          data={chartData?.inventory_by_brand}
          type="pie"
          dataKey="total_value"
          xAxisKey="brand"
        />
        
        <ChartCard
          title="Operaciones de Exchange"
          data={chartData?.daily_exchange}
          type="area"
          dataKey="usd_received"
          xAxisKey="date"
        />
      </div>
    </div>
  );
};

export default Dashboard;

