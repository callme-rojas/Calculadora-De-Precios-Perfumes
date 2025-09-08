import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { salesAPI, dashboardAPI } from '../../services/api';
import { DocumentArrowDownIcon } from '@heroicons/react/24/outline';

const Reports = () => {
  const [activeTab, setActiveTab] = useState('profit');
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: ''
  });

  const { data: profitReport, isLoading: profitLoading } = useQuery(
    ['profit-report', dateRange],
    () => salesAPI.getProfitReport(dateRange),
    { enabled: !!dateRange.start_date && !!dateRange.end_date }
  );

  const { data: financialSummary, isLoading: financialLoading } = useQuery(
    ['financial-summary', dateRange],
    () => dashboardAPI.getFinancialSummary(dateRange),
    { enabled: !!dateRange.start_date && !!dateRange.end_date }
  );

  const tabs = [
    { id: 'profit', name: 'Ganancias por Producto' },
    { id: 'financial', name: 'Resumen Financiero' },
    { id: 'export', name: 'Exportar Datos' },
  ];

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header]).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
        <p className="mt-1 text-sm text-gray-500">
          Análisis y reportes de tu negocio de perfumes
        </p>
      </div>

      {/* Date Range Filter */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label">Fecha Inicio</label>
              <input
                type="date"
                required
                className="input"
                value={dateRange.start_date}
                onChange={(e) => setDateRange({...dateRange, start_date: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Fecha Fin</label>
              <input
                type="date"
                required
                className="input"
                value={dateRange.end_date}
                onChange={(e) => setDateRange({...dateRange, end_date: e.target.value})}
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => {
                  const today = new Date();
                  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                  setDateRange({
                    start_date: lastMonth.toISOString().split('T')[0],
                    end_date: today.toISOString().split('T')[0]
                  });
                }}
                className="btn-outline w-full"
              >
                Último Mes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm`}
            >
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'profit' && (
        <ProfitReportTab 
          data={profitReport?.data?.profit_by_product || []} 
          loading={profitLoading}
          dateRange={dateRange}
          onExport={() => exportToCSV(
            profitReport?.data?.profit_by_product || [], 
            `ganancias-por-producto-${dateRange.start_date}-${dateRange.end_date}.csv`
          )}
        />
      )}

      {activeTab === 'financial' && (
        <FinancialReportTab 
          data={financialSummary?.data} 
          loading={financialLoading}
          dateRange={dateRange}
        />
      )}

      {activeTab === 'export' && (
        <ExportTab 
          onExportCSV={exportToCSV}
          dateRange={dateRange}
        />
      )}
    </div>
  );
};

// Profit Report Tab Component
const ProfitReportTab = ({ data, loading, dateRange, onExport }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!dateRange.start_date || !dateRange.end_date) {
    return (
      <div className="text-center py-8 text-gray-500">
        Selecciona un rango de fechas para ver el reporte
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">
          Ganancias por Producto ({data.length} productos)
        </h3>
        <button
          onClick={onExport}
          className="btn-primary flex items-center"
          disabled={data.length === 0}
        >
          <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
          Exportar CSV
        </button>
      </div>

      {data.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No hay datos de ventas para el período seleccionado
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">Perfume</th>
                  <th className="table-header-cell">Marca</th>
                  <th className="table-header-cell">Tamaño</th>
                  <th className="table-header-cell">Ventas</th>
                  <th className="table-header-cell">Unidades Vendidas</th>
                  <th className="table-header-cell">Ingresos</th>
                  <th className="table-header-cell">Costo Total</th>
                  <th className="table-header-cell">Ganancia</th>
                  <th className="table-header-cell">Margen Promedio</th>
                  <th className="table-header-cell">Margen Mín</th>
                  <th className="table-header-cell">Margen Máx</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {data.map((product) => (
                  <tr key={product.id}>
                    <td className="table-cell font-medium">{product.name}</td>
                    <td className="table-cell">{product.brand}</td>
                    <td className="table-cell">{product.size_ml}ml</td>
                    <td className="table-cell">{product.sales_count}</td>
                    <td className="table-cell">{product.total_units_sold}</td>
                    <td className="table-cell">
                      ${parseFloat(product.total_revenue).toLocaleString()}
                    </td>
                    <td className="table-cell">
                      ${parseFloat(product.total_cost).toLocaleString()}
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(product.total_profit) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        ${parseFloat(product.total_profit).toLocaleString()}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(product.avg_profit_margin) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {parseFloat(product.avg_profit_margin).toFixed(1)}%
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(product.min_profit_margin) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {parseFloat(product.min_profit_margin).toFixed(1)}%
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(product.max_profit_margin) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {parseFloat(product.max_profit_margin).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// Financial Report Tab Component
const FinancialReportTab = ({ data, loading, dateRange }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!dateRange.start_date || !dateRange.end_date) {
    return (
      <div className="text-center py-8 text-gray-500">
        Selecciona un rango de fechas para ver el reporte
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">Resumen Financiero</h3>
      
      {!data ? (
        <div className="text-center py-8 text-gray-500">
          No hay datos financieros para el período seleccionado
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Sales Summary */}
          <div className="card">
            <div className="card-header">
              <h4 className="text-md font-medium text-gray-900">Resumen de Ventas</h4>
            </div>
            <div className="card-body space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Total Ventas:</span>
                <span className="text-sm font-medium">{data.sales.count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Ingresos:</span>
                <span className="text-sm font-medium">
                  ${parseFloat(data.sales.revenue).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Costo Total:</span>
                <span className="text-sm font-medium">
                  ${parseFloat(data.sales.cost).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Ganancia:</span>
                <span className={`text-sm font-medium ${
                  parseFloat(data.sales.profit) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  ${parseFloat(data.sales.profit).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Margen Promedio:</span>
                <span className={`text-sm font-medium ${
                  parseFloat(data.sales.margin) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {parseFloat(data.sales.margin).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Investment Summary */}
          <div className="card">
            <div className="card-header">
              <h4 className="text-md font-medium text-gray-900">Resumen de Inversión</h4>
            </div>
            <div className="card-body space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Total Invertido (Bs):</span>
                <span className="text-sm font-medium">
                  Bs {parseFloat(data.investment.total_invested_bs).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">USD Disponible:</span>
                <span className="text-sm font-medium">
                  ${parseFloat(data.investment.usd_available).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">ROI:</span>
                <span className={`text-sm font-medium ${
                  parseFloat(data.investment.roi_percentage) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {parseFloat(data.investment.roi_percentage).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Inventory Summary */}
          <div className="card">
            <div className="card-header">
              <h4 className="text-md font-medium text-gray-900">Resumen de Inventario</h4>
            </div>
            <div className="card-body space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Valor del Inventario:</span>
                <span className="text-sm font-medium">
                  ${parseFloat(data.inventory.value).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Unidades en Stock:</span>
                <span className="text-sm font-medium">{data.inventory.units}</span>
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="card">
            <div className="card-header">
              <h4 className="text-md font-medium text-gray-900">Resumen General</h4>
            </div>
            <div className="card-body space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Total de Activos:</span>
                <span className="text-sm font-medium">
                  ${parseFloat(data.summary.total_assets).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Patrimonio Neto:</span>
                <span className={`text-sm font-medium ${
                  parseFloat(data.summary.net_worth) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  ${parseFloat(data.summary.net_worth).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Export Tab Component
const ExportTab = ({ onExportCSV, dateRange }) => {
  const exportOptions = [
    {
      name: 'Ganancias por Producto',
      description: 'Reporte detallado de ganancias por cada perfume',
      filename: `ganancias-por-producto-${dateRange.start_date || 'inicio'}-${dateRange.end_date || 'fin'}.csv`
    },
    {
      name: 'Ventas Detalladas',
      description: 'Lista completa de todas las ventas',
      filename: `ventas-detalladas-${dateRange.start_date || 'inicio'}-${dateRange.end_date || 'fin'}.csv`
    },
    {
      name: 'Inventario Actual',
      description: 'Estado actual del inventario',
      filename: `inventario-actual-${new Date().toISOString().split('T')[0]}.csv`
    }
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">Exportar Datos</h3>
      
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {exportOptions.map((option, index) => (
          <div key={index} className="card">
            <div className="card-body">
              <h4 className="text-md font-medium text-gray-900 mb-2">{option.name}</h4>
              <p className="text-sm text-gray-500 mb-4">{option.description}</p>
              <button
                onClick={() => {
                  // Aquí se implementaría la lógica para obtener los datos específicos
                  // Por ahora solo mostramos un mensaje
                  alert(`Función de exportación para "${option.name}" en desarrollo`);
                }}
                className="btn-primary w-full flex items-center justify-center"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                Exportar
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="card border-blue-200 bg-blue-50">
        <div className="card-body">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-blue-400">ℹ️</span>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                Información sobre Exportación
              </h3>
              <p className="text-sm text-blue-700 mt-1">
                Los archivos se descargarán en formato CSV, compatible con Excel y Google Sheets.
                Asegúrate de seleccionar un rango de fechas antes de exportar los reportes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;




