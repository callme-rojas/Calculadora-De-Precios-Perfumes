import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { purchasesAPI, perfumesAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { PlusIcon } from '@heroicons/react/24/outline';

const Purchases = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery(
    'purchase-orders',
    () => purchasesAPI.getOrders()
  );

  const { data: perfumes } = useQuery(
    'perfumes-for-purchase',
    () => perfumesAPI.getPerfumes()
  );

  const createMutation = useMutation(purchasesAPI.createOrder, {
    onSuccess: () => {
      queryClient.invalidateQueries('purchase-orders');
      toast.success('Orden de compra creada exitosamente');
      setShowForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al crear orden');
    }
  });

  const updateStatusMutation = useMutation(
    ({ id, status }) => purchasesAPI.updateOrderStatus(id, status),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('purchase-orders');
        toast.success('Estado actualizado exitosamente');
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Error al actualizar estado');
      }
    }
  );

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { class: 'badge-warning', text: 'Pendiente' },
      shipped: { class: 'badge-info', text: 'Enviado' },
      delivered: { class: 'badge-success', text: 'Entregado' },
      cancelled: { class: 'badge-danger', text: 'Cancelado' }
    };
    const statusInfo = statusMap[status] || { class: 'badge-gray', text: status };
    return <span className={`badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Compras</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona tus órdenes de compra de perfumes
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Nueva Orden
        </button>
      </div>

      {/* Orders Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Órdenes de Compra ({orders?.data?.pagination?.total || 0})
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
                  <th className="table-header-cell">Proveedor</th>
                  <th className="table-header-cell">Fecha</th>
                  <th className="table-header-cell">Total</th>
                  <th className="table-header-cell">Estado</th>
                  <th className="table-header-cell">Items</th>
                  <th className="table-header-cell">Acciones</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {orders?.data?.orders?.map((order) => (
                  <tr key={order.id}>
                    <td className="table-cell font-medium">{order.order_number}</td>
                    <td className="table-cell">{order.supplier}</td>
                    <td className="table-cell">
                      {new Date(order.order_date).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      ${parseFloat(order.total_cost_usd).toLocaleString()}
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="table-cell">{order.items_count} items</td>
                    <td className="table-cell">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="text-primary-600 hover:text-primary-900 text-sm"
                        >
                          Ver
                        </button>
                        <select
                          value={order.status}
                          onChange={(e) => updateStatusMutation.mutate({ 
                            id: order.id, 
                            status: e.target.value 
                          })}
                          className="text-xs border rounded px-2 py-1"
                        >
                          <option value="pending">Pendiente</option>
                          <option value="shipped">Enviado</option>
                          <option value="delivered">Entregado</option>
                          <option value="cancelled">Cancelado</option>
                        </select>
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
        <PurchaseForm
          perfumes={perfumes?.data?.perfumes || []}
          onClose={() => setShowForm(false)}
          onSubmit={createMutation.mutate}
          loading={createMutation.isLoading}
        />
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
};

// Purchase Form Component
const PurchaseForm = ({ perfumes, onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    order_number: '',
    supplier: '',
    order_date: new Date().toISOString().split('T')[0],
    shipping_cost_usd: '',
    taxes_usd: '',
    notes: '',
    items: [{ perfume_id: '', quantity: '', unit_price_usd: '' }]
  });

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { perfume_id: '', quantity: '', unit_price_usd: '' }]
    });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validItems = formData.items.filter(item => 
      item.perfume_id && item.quantity && item.unit_price_usd
    );
    
    if (validItems.length === 0) {
      toast.error('Debe agregar al menos un item');
      return;
    }

    onSubmit({
      ...formData,
      items: validItems
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Nueva Orden de Compra</h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Order Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Número de Orden</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.order_number}
                  onChange={(e) => setFormData({...formData, order_number: e.target.value})}
                />
              </div>
              <div>
                <label className="label">Proveedor</label>
                <input
                  type="text"
                  required
                  className="input"
                  value={formData.supplier}
                  onChange={(e) => setFormData({...formData, supplier: e.target.value})}
                />
              </div>
              <div>
                <label className="label">Fecha de Orden</label>
                <input
                  type="date"
                  required
                  className="input"
                  value={formData.order_date}
                  onChange={(e) => setFormData({...formData, order_date: e.target.value})}
                />
              </div>
              <div>
                <label className="label">Costo de Envío (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formData.shipping_cost_usd}
                  onChange={(e) => setFormData({...formData, shipping_cost_usd: e.target.value})}
                />
              </div>
              <div>
                <label className="label">Impuestos (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formData.taxes_usd}
                  onChange={(e) => setFormData({...formData, taxes_usd: e.target.value})}
                />
              </div>
            </div>

            {/* Items */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-md font-medium text-gray-900">Items</h4>
                <button
                  type="button"
                  onClick={addItem}
                  className="btn-outline text-sm"
                >
                  Agregar Item
                </button>
              </div>
              
              <div className="space-y-4">
                {formData.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
                    <div>
                      <label className="label">Perfume</label>
                      <select
                        required
                        className="input"
                        value={item.perfume_id}
                        onChange={(e) => updateItem(index, 'perfume_id', e.target.value)}
                      >
                        <option value="">Seleccionar perfume</option>
                        {perfumes.map((perfume) => (
                          <option key={perfume.id} value={perfume.id}>
                            {perfume.brand} - {perfume.name} ({perfume.size_ml}ml)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Cantidad</label>
                      <input
                        type="number"
                        required
                        min="1"
                        className="input"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label">Precio Unitario (USD)</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        className="input"
                        value={item.unit_price_usd}
                        onChange={(e) => updateItem(index, 'unit_price_usd', e.target.value)}
                      />
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="btn-danger text-sm"
                        disabled={formData.items.length === 1}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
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
                {loading ? 'Creando...' : 'Crear Orden'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Order Detail Modal Component
const OrderDetailModal = ({ order, onClose }) => {
  const { data: orderDetail, isLoading } = useQuery(
    ['order-detail', order.id],
    () => purchasesAPI.getOrder(order.id),
    { enabled: !!order.id }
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
      <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Orden: {orderDetail?.data?.order?.order_number}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Order Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-500">Proveedor</label>
                <p className="text-sm text-gray-900">{orderDetail?.data?.order?.supplier}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Fecha</label>
                <p className="text-sm text-gray-900">
                  {new Date(orderDetail?.data?.order?.order_date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Total</label>
                <p className="text-sm text-gray-900">
                  ${parseFloat(orderDetail?.data?.order?.total_cost_usd).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Estado</label>
                <p className="text-sm text-gray-900">{orderDetail?.data?.order?.status}</p>
              </div>
            </div>

            {/* Items */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Items</h4>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead className="table-header">
                    <tr>
                      <th className="table-header-cell">Perfume</th>
                      <th className="table-header-cell">Cantidad</th>
                      <th className="table-header-cell">Precio Unitario</th>
                      <th className="table-header-cell">Total</th>
                    </tr>
                  </thead>
                  <tbody className="table-body">
                    {orderDetail?.data?.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="table-cell">
                          {item.perfume_name} ({item.brand})
                        </td>
                        <td className="table-cell">{item.quantity}</td>
                        <td className="table-cell">
                          ${parseFloat(item.unit_price_usd).toFixed(2)}
                        </td>
                        <td className="table-cell">
                          ${parseFloat(item.total_price_usd).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Purchases;




