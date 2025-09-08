import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { inventoryAPI } from '../../services/api';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const Inventory = () => {
  const [activeTab, setActiveTab] = useState('summary');
  const [searchTerm, setSearchTerm] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState(5);

  const { data: summary, isLoading: summaryLoading } = useQuery(
    'inventory-summary',
    () => inventoryAPI.getInventorySummary()
  );

  const { data: inventory, isLoading: inventoryLoading } = useQuery(
    ['inventory', { search: searchTerm }],
    () => inventoryAPI.getInventory({ search: searchTerm })
  );

  const { data: lowStock, isLoading: lowStockLoading } = useQuery(
    ['low-stock', lowStockThreshold],
    () => inventoryAPI.getLowStock(lowStockThreshold)
  );

  const { data: stats, isLoading: statsLoading } = useQuery(
    'inventory-stats',
    () => inventoryAPI.getStats()
  );

  const tabs = [
    { id: 'summary', name: 'Resumen' },
    { id: 'details', name: 'Detalles' },
    { id: 'low-stock', name: 'Stock Bajo' },
    { id: 'stats', name: 'Estadísticas' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
        <p className="mt-1 text-sm text-gray-500">
          Control de inventario con costeo FIFO
        </p>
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
      {activeTab === 'summary' && (
        <SummaryTab 
          summary={summary?.data?.inventory_summary || []} 
          loading={summaryLoading}
        />
      )}

      {activeTab === 'details' && (
        <DetailsTab 
          inventory={inventory?.data?.inventory || []} 
          loading={inventoryLoading}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
        />
      )}

      {activeTab === 'low-stock' && (
        <LowStockTab 
          lowStock={lowStock?.data?.low_stock_products || []} 
          loading={lowStockLoading}
          threshold={lowStockThreshold}
          onThresholdChange={setLowStockThreshold}
        />
      )}

      {activeTab === 'stats' && (
        <StatsTab 
          stats={stats?.data} 
          loading={statsLoading}
        />
      )}
    </div>
  );
};

// Summary Tab Component
const SummaryTab = ({ summary, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {summary.map((item) => (
          <div key={item.id} className="card">
            <div className="card-body">
              <h3 className="text-lg font-medium text-gray-900">{item.name}</h3>
              <p className="text-sm text-gray-500">{item.brand} - {item.size_ml}ml</p>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Stock:</span>
                  <span className={`text-sm font-medium ${
                    item.total_stock > 10 ? 'text-green-600' : 
                    item.total_stock > 0 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {item.total_stock} unidades
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Lotes:</span>
                  <span className="text-sm font-medium">{item.lot_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Costo Promedio:</span>
                  <span className="text-sm font-medium">
                    ${parseFloat(item.avg_cost_per_unit || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Valor Total:</span>
                  <span className="text-sm font-medium">
                    ${parseFloat(item.total_inventory_value || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Details Tab Component
const DetailsTab = ({ inventory, loading, searchTerm, onSearchChange }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="card">
        <div className="card-body">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              className="input pl-10"
              placeholder="Buscar por nombre de perfume..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Detalles de Inventario ({inventory.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">Perfume</th>
                <th className="table-header-cell">Orden</th>
                <th className="table-header-cell">Envío</th>
                <th className="table-header-cell">Cantidad</th>
                <th className="table-header-cell">Costo Unitario</th>
                <th className="table-header-cell">Costo Envío</th>
                <th className="table-header-cell">Costo Total</th>
                <th className="table-header-cell">Fecha</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {inventory.map((lot) => (
                <tr key={lot.id}>
                  <td className="table-cell">
                    <div>
                      <div className="font-medium">{lot.perfume_name}</div>
                      <div className="text-sm text-gray-500">{lot.brand} - {lot.size_ml}ml</div>
                    </div>
                  </td>
                  <td className="table-cell">{lot.order_number}</td>
                  <td className="table-cell">{lot.shipment_number || '-'}</td>
                  <td className="table-cell">
                    <span className={`badge ${
                      lot.remaining_quantity > 10 ? 'badge-success' : 
                      lot.remaining_quantity > 0 ? 'badge-warning' : 'badge-danger'
                    }`}>
                      {lot.remaining_quantity} unidades
                    </span>
                  </td>
                  <td className="table-cell">
                    ${parseFloat(lot.unit_cost_usd).toFixed(2)}
                  </td>
                  <td className="table-cell">
                    ${parseFloat(lot.shipping_cost_per_unit_usd).toFixed(2)}
                  </td>
                  <td className="table-cell">
                    ${parseFloat(lot.total_cost_per_unit_usd).toFixed(2)}
                  </td>
                  <td className="table-cell">
                    {new Date(lot.received_date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Low Stock Tab Component
const LowStockTab = ({ lowStock, loading, threshold, onThresholdChange }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Threshold Control */}
      <div className="card">
        <div className="card-body">
          <div className="flex items-center space-x-4">
            <label className="label">Umbral de Stock Bajo:</label>
            <input
              type="number"
              min="1"
              className="input w-20"
              value={threshold}
              onChange={(e) => onThresholdChange(parseInt(e.target.value))}
            />
            <span className="text-sm text-gray-500">unidades</span>
          </div>
        </div>
      </div>

      {/* Low Stock Products */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Productos con Stock Bajo ({lowStock.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          {lowStock.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No hay productos con stock bajo
            </div>
          ) : (
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">Perfume</th>
                  <th className="table-header-cell">Stock Actual</th>
                  <th className="table-header-cell">Lotes</th>
                  <th className="table-header-cell">Costo Promedio</th>
                  <th className="table-header-cell">Valor Total</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {lowStock.map((product) => (
                  <tr key={product.id}>
                    <td className="table-cell">
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-gray-500">{product.brand} - {product.size_ml}ml</div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="badge badge-danger">
                        {product.total_stock} unidades
                      </span>
                    </td>
                    <td className="table-cell">{product.lot_count}</td>
                    <td className="table-cell">
                      ${parseFloat(product.avg_cost_per_unit || 0).toFixed(2)}
                    </td>
                    <td className="table-cell">
                      ${parseFloat(product.total_inventory_value || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

// Stats Tab Component
const StatsTab = ({ stats, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="card-body text-center">
            <h3 className="text-lg font-medium text-gray-900">Productos Únicos</h3>
            <p className="text-3xl font-bold text-primary-600 mt-2">
              {stats?.overview?.unique_products || 0}
            </p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <h3 className="text-lg font-medium text-gray-900">Total Unidades</h3>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {stats?.overview?.total_units || 0}
            </p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <h3 className="text-lg font-medium text-gray-900">Total Lotes</h3>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {stats?.overview?.total_lots || 0}
            </p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <h3 className="text-lg font-medium text-gray-900">Valor Total</h3>
            <p className="text-3xl font-bold text-purple-600 mt-2">
              ${parseFloat(stats?.overview?.total_inventory_value || 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {stats?.low_stock?.low_stock_count > 0 && (
        <div className="card border-yellow-200 bg-yellow-50">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-yellow-400">⚠️</span>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Alerta de Stock Bajo
                </h3>
                <p className="text-sm text-yellow-700 mt-1">
                  {stats.low_stock.low_stock_count} productos tienen stock bajo (≤5 unidades)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Products */}
      {stats?.top_products && stats.top_products.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">Top 5 Productos por Valor</h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {stats.top_products.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium">{product.name}</div>
                    <div className="text-sm text-gray-500">{product.brand}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">${parseFloat(product.value).toFixed(2)}</div>
                    <div className="text-sm text-gray-500">{product.stock} unidades</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;




