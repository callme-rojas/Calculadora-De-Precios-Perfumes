import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { salesAPI, inventoryAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { PlusIcon } from '@heroicons/react/24/outline';

const Sales = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    currency: '',
    perfume_id: ''
  });

  const queryClient = useQueryClient();

  const { data: sales, isLoading } = useQuery(
    ['sales', filters],
    () => salesAPI.getSales(filters)
  );

  const { data: inventory } = useQuery(
    'inventory-for-sales',
    () => inventoryAPI.getInventorySummary()
  );

  const { data: stats } = useQuery(
    ['sales-stats', filters],
    () => salesAPI.getStats(filters)
  );

  const createMutation = useMutation(salesAPI.createSale, {
    onSuccess: () => {
      queryClient.invalidateQueries('sales');
      queryClient.invalidateQueries('inventory');
      queryClient.invalidateQueries('dashboard');
      toast.success('Venta registrada exitosamente');
      setShowForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al registrar venta');
    }
  });

  const deleteMutation = useMutation(salesAPI.deleteSale, {
    onSuccess: () => {
      queryClient.invalidateQueries('sales');
      queryClient.invalidateQueries('inventory');
      queryClient.invalidateQueries('dashboard');
      toast.success('Venta eliminada exitosamente');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al eliminar venta');
    }
  });

  const handleDelete = (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta venta?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ventas</h1>
          <p className="mt-1 text-sm text-gray-500">
            Registra y gestiona las ventas de perfumes
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Nueva Venta
        </button>
      </div>

      {/* Stats Cards */}
      {stats?.data && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="card-body text-center">
              <h3 className="text-lg font-medium text-gray-900">Total Ventas</h3>
              <p className="text-3xl font-bold text-primary-600 mt-2">
                {stats.data.summary.total_sales}
              </p>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <h3 className="text-lg font-medium text-gray-900">Ingresos</h3>
              <p className="text-3xl font-bold text-green-600 mt-2">
                ${parseFloat(stats.data.summary.total_revenue).toLocaleString()}
              </p>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <h3 className="text-lg font-medium text-gray-900">Ganancia</h3>
              <p className="text-3xl font-bold text-emerald-600 mt-2">
                ${parseFloat(stats.data.summary.total_profit).toLocaleString()}
              </p>
            </div>
          </div>
          
          <div className="card">
            <div className="card-body text-center">
              <h3 className="text-lg font-medium text-gray-900">Margen Promedio</h3>
              <p className="text-3xl font-bold text-blue-600 mt-2">
                {parseFloat(stats.data.summary.avg_profit_margin).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label">Fecha Inicio</label>
              <input
                type="date"
                className="input"
                value={filters.start_date}
                onChange={(e) => setFilters({...filters, start_date: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Fecha Fin</label>
              <input
                type="date"
                className="input"
                value={filters.end_date}
                onChange={(e) => setFilters({...filters, end_date: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Moneda</label>
              <select
                className="input"
                value={filters.currency}
                onChange={(e) => setFilters({...filters, currency: e.target.value})}
              >
                <option value="">Todas</option>
                <option value="USD">USD</option>
                <option value="BS">Bs</option>
              </select>
            </div>
            <div>
              <label className="label">Perfume</label>
              <select
                className="input"
                value={filters.perfume_id}
                onChange={(e) => setFilters({...filters, perfume_id: e.target.value})}
              >
                <option value="">Todos</option>
                {inventory?.data?.inventory_summary?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.brand} - {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Historial de Ventas ({sales?.data?.pagination?.total || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">Número</th>
                  <th className="table-header-cell">Fecha</th>
                  <th className="table-header-cell">Perfume</th>
                  <th className="table-header-cell">Cantidad</th>
                  <th className="table-header-cell">Precio Unitario</th>
                  <th className="table-header-cell">Total</th>
                  <th className="table-header-cell">Moneda</th>
                  <th className="table-header-cell">Ganancia</th>
                  <th className="table-header-cell">Margen</th>
                  <th className="table-header-cell">Acciones</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {sales?.data?.sales?.map((sale) => (
                  <tr key={sale.id}>
                    <td className="table-cell font-medium">{sale.sale_number}</td>
                    <td className="table-cell">
                      {new Date(sale.sale_date).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      <div>
                        <div className="font-medium">{sale.perfume_name}</div>
                        <div className="text-sm text-gray-500">{sale.brand} - {sale.size_ml}ml</div>
                      </div>
                    </td>
                    <td className="table-cell">{sale.quantity}</td>
                    <td className="table-cell">
                      {sale.currency === 'USD' ? '$' : 'Bs '}
                      {parseFloat(sale.unit_price).toLocaleString()}
                    </td>
                    <td className="table-cell">
                      {sale.currency === 'USD' ? '$' : 'Bs '}
                      {parseFloat(sale.total_amount).toLocaleString()}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${
                        sale.currency === 'USD' ? 'badge-success' : 'badge-warning'
                      }`}>
                        {sale.currency}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(sale.profit_usd) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        ${parseFloat(sale.profit_usd).toFixed(2)}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${
                        parseFloat(sale.profit_margin) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {parseFloat(sale.profit_margin).toFixed(1)}%
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setSelectedSale(sale)}
                          className="text-primary-600 hover:text-primary-900 text-sm"
                        >
                          Ver
                        </button>
                        <button
                          onClick={() => handleDelete(sale.id)}
                          className="text-danger-600 hover:text-danger-900 text-sm"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <SaleForm
          inventory={inventory?.data?.inventory_summary || []}
          onClose={() => setShowForm(false)}
          onSubmit={createMutation.mutate}
          loading={createMutation.isLoading}
        />
      )}

      {/* Detail Modal */}
      {selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          onClose={() => setSelectedSale(null)}
        />
      )}
    </div>
  );
};

// Sale Form Component
const SaleForm = ({ inventory, onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    sale_number: '',
    perfume_id: '',
    quantity: '',
    unit_price: '',
    currency: 'USD',
    exchange_rate: '',
    sale_date: new Date().toISOString().split('T')[0],
    customer_name: '',
    customer_contact: '',
    notes: ''
  });

  const selectedPerfume = inventory.find(p => p.id === parseInt(formData.perfume_id));

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (formData.currency === 'BS' && !formData.exchange_rate) {
      toast.error('Tipo de cambio requerido para ventas en Bs');
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Nueva Venta</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Número de Venta</label>
              <input
                type="text"
                required
                className="input"
                value={formData.sale_number}
                onChange={(e) => setFormData({...formData, sale_number: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Perfume</label>
              <select
                required
                className="input"
                value={formData.perfume_id}
                onChange={(e) => setFormData({...formData, perfume_id: e.target.value})}
              >
                <option value="">Seleccionar perfume</option>
                {inventory.filter(p => p.total_stock > 0).map((perfume) => (
                  <option key={perfume.id} value={perfume.id}>
                    {perfume.brand} - {perfume.name} (Stock: {perfume.total_stock})
                  </option>
                ))}
              </select>
            </div>
            {selectedPerfume && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600">
                  <div>Stock disponible: {selectedPerfume.total_stock} unidades</div>
                  <div>Costo promedio: ${parseFloat(selectedPerfume.avg_cost_per_unit || 0).toFixed(2)}</div>
                </div>
              </div>
            )}
            <div>
              <label className="label">Cantidad</label>
              <input
                type="number"
                required
                min="1"
                max={selectedPerfume?.total_stock || 999}
                className="input"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Precio Unitario</label>
              <input
                type="number"
                step="0.01"
                required
                className="input"
                value={formData.unit_price}
                onChange={(e) => setFormData({...formData, unit_price: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Moneda</label>
              <select
                required
                className="input"
                value={formData.currency}
                onChange={(e) => setFormData({...formData, currency: e.target.value})}
              >
                <option value="USD">USD</option>
                <option value="BS">Bs</option>
              </select>
            </div>
            {formData.currency === 'BS' && (
              <div>
                <label className="label">Tipo de Cambio (Bs/USD)</label>
                <input
                  type="number"
                  step="0.00000001"
                  required
                  className="input"
                  value={formData.exchange_rate}
                  onChange={(e) => setFormData({...formData, exchange_rate: e.target.value})}
                />
              </div>
            )}
            <div>
              <label className="label">Fecha de Venta</label>
              <input
                type="date"
                required
                className="input"
                value={formData.sale_date}
                onChange={(e) => setFormData({...formData, sale_date: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Cliente</label>
              <input
                type="text"
                className="input"
                value={formData.customer_name}
                onChange={(e) => setFormData({...formData, customer_name: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Contacto del Cliente</label>
              <input
                type="text"
                className="input"
                value={formData.customer_contact}
                onChange={(e) => setFormData({...formData, customer_contact: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Notas</label>
              <textarea
                className="input"
                rows="3"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="btn-outline"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Registrando...' : 'Registrar Venta'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Sale Detail Modal Component
const SaleDetailModal = ({ sale, onClose }) => {
  const { data: saleDetail, isLoading } = useQuery(
    ['sale-detail', sale.id],
    () => salesAPI.getSale(sale.id),
    { enabled: !!sale.id }
  );

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Venta: {saleDetail?.data?.sale?.sale_number}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Sale Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-500">Perfume</label>
                <p className="text-sm text-gray-900">
                  {saleDetail?.data?.sale?.perfume_name} ({saleDetail?.data?.sale?.brand})
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Cantidad</label>
                <p className="text-sm text-gray-900">{saleDetail?.data?.sale?.quantity}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Precio Unitario</label>
                <p className="text-sm text-gray-900">
                  {saleDetail?.data?.sale?.currency === 'USD' ? '$' : 'Bs '}
                  {parseFloat(saleDetail?.data?.sale?.unit_price).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Total</label>
                <p className="text-sm text-gray-900">
                  {saleDetail?.data?.sale?.currency === 'USD' ? '$' : 'Bs '}
                  {parseFloat(saleDetail?.data?.sale?.total_amount).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Costo Total</label>
                <p className="text-sm text-gray-900">
                  ${parseFloat(saleDetail?.data?.sale?.cost_usd).toFixed(2)}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Ganancia</label>
                <p className={`text-sm font-medium ${
                  parseFloat(saleDetail?.data?.sale?.profit_usd) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  ${parseFloat(saleDetail?.data?.sale?.profit_usd).toFixed(2)}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Margen de Ganancia</label>
                <p className={`text-sm font-medium ${
                  parseFloat(saleDetail?.data?.sale?.profit_margin) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {parseFloat(saleDetail?.data?.sale?.profit_margin).toFixed(1)}%
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Fecha</label>
                <p className="text-sm text-gray-900">
                  {new Date(saleDetail?.data?.sale?.sale_date).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Customer Info */}
            {(saleDetail?.data?.sale?.customer_name || saleDetail?.data?.sale?.customer_contact) && (
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Información del Cliente</h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {saleDetail?.data?.sale?.customer_name && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Nombre</label>
                      <p className="text-sm text-gray-900">{saleDetail?.data?.sale?.customer_name}</p>
                    </div>
                  )}
                  {saleDetail?.data?.sale?.customer_contact && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Contacto</label>
                      <p className="text-sm text-gray-900">{saleDetail?.data?.sale?.customer_contact}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notes */}
            {saleDetail?.data?.sale?.notes && (
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-2">Notas</h4>
                <p className="text-sm text-gray-900">{saleDetail?.data?.sale?.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sales;




