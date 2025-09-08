import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { shipmentsAPI, purchasesAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { PlusIcon } from '@heroicons/react/24/outline';

const Shipments = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState(null);

  const queryClient = useQueryClient();

  const { data: shipments, isLoading } = useQuery(
    'shipments',
    () => shipmentsAPI.getShipments()
  );

  const { data: orders } = useQuery(
    'purchase-orders-for-shipment',
    () => purchasesAPI.getOrders({ status: 'pending' })
  );

  const createMutation = useMutation(shipmentsAPI.createShipment, {
    onSuccess: () => {
      queryClient.invalidateQueries('shipments');
      queryClient.invalidateQueries('inventory');
      toast.success('Envío creado exitosamente');
      setShowForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al crear envío');
    }
  });

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { class: 'badge-warning', text: 'Pendiente' },
      in_transit: { class: 'badge-info', text: 'En Tránsito' },
      delivered: { class: 'badge-success', text: 'Entregado' },
      lost: { class: 'badge-danger', text: 'Perdido' }
    };
    const statusInfo = statusMap[status] || { class: 'badge-gray', text: status };
    return <span className={`badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Envíos</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona los envíos internacionales de tus compras
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Nuevo Envío
        </button>
      </div>

      {/* Shipments Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">
            Envíos ({shipments?.data?.pagination?.total || 0})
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
                  <th className="table-header-cell">Orden</th>
                  <th className="table-header-cell">Proveedor</th>
                  <th className="table-header-cell">Peso (lbs)</th>
                  <th className="table-header-cell">Costo Total</th>
                  <th className="table-header-cell">Estado</th>
                  <th className="table-header-cell">Acciones</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {shipments?.data?.shipments?.map((shipment) => (
                  <tr key={shipment.id}>
                    <td className="table-cell font-medium">{shipment.shipment_number}</td>
                    <td className="table-cell">{shipment.order_number}</td>
                    <td className="table-cell">{shipment.supplier}</td>
                    <td className="table-cell">{shipment.weight_lbs} lbs</td>
                    <td className="table-cell">
                      ${parseFloat(shipment.total_shipping_cost_usd).toFixed(2)}
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(shipment.status)}
                    </td>
                    <td className="table-cell">
                      <button
                        onClick={() => setSelectedShipment(shipment)}
                        className="text-primary-600 hover:text-primary-900 text-sm"
                      >
                        Ver Detalles
                      </button>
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
        <ShipmentForm
          orders={orders?.data?.orders || []}
          onClose={() => setShowForm(false)}
          onSubmit={createMutation.mutate}
          loading={createMutation.isLoading}
        />
      )}

      {/* Detail Modal */}
      {selectedShipment && (
        <ShipmentDetailModal
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
        />
      )}
    </div>
  );
};

// Shipment Form Component
const ShipmentForm = ({ orders, onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    shipment_number: '',
    purchase_order_id: '',
    weight_lbs: '',
    cost_per_lb_usd: '',
    tracking_number: '',
    shipped_date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Nuevo Envío</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Número de Envío</label>
              <input
                type="text"
                required
                className="input"
                value={formData.shipment_number}
                onChange={(e) => setFormData({...formData, shipment_number: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Orden de Compra</label>
              <select
                required
                className="input"
                value={formData.purchase_order_id}
                onChange={(e) => setFormData({...formData, purchase_order_id: e.target.value})}
              >
                <option value="">Seleccionar orden</option>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.order_number} - {order.supplier}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Peso (lbs)</label>
              <input
                type="number"
                step="0.01"
                required
                className="input"
                value={formData.weight_lbs}
                onChange={(e) => setFormData({...formData, weight_lbs: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Costo por Libra (USD)</label>
              <input
                type="number"
                step="0.01"
                required
                className="input"
                value={formData.cost_per_lb_usd}
                onChange={(e) => setFormData({...formData, cost_per_lb_usd: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Número de Tracking</label>
              <input
                type="text"
                className="input"
                value={formData.tracking_number}
                onChange={(e) => setFormData({...formData, tracking_number: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Fecha de Envío</label>
              <input
                type="date"
                required
                className="input"
                value={formData.shipped_date}
                onChange={(e) => setFormData({...formData, shipped_date: e.target.value})}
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
                {loading ? 'Creando...' : 'Crear Envío'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Shipment Detail Modal Component
const ShipmentDetailModal = ({ shipment, onClose }) => {
  const { data: shipmentDetail, isLoading } = useQuery(
    ['shipment-detail', shipment.id],
    () => shipmentsAPI.getShipment(shipment.id),
    { enabled: !!shipment.id }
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
              Envío: {shipmentDetail?.data?.shipment?.shipment_number}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Shipment Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-500">Orden</label>
                <p className="text-sm text-gray-900">{shipmentDetail?.data?.shipment?.order_number}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Proveedor</label>
                <p className="text-sm text-gray-900">{shipmentDetail?.data?.shipment?.supplier}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Peso</label>
                <p className="text-sm text-gray-900">{shipmentDetail?.data?.shipment?.weight_lbs} lbs</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Costo por Libra</label>
                <p className="text-sm text-gray-900">
                  ${parseFloat(shipmentDetail?.data?.shipment?.cost_per_lb_usd).toFixed(2)}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Costo Total</label>
                <p className="text-sm text-gray-900">
                  ${parseFloat(shipmentDetail?.data?.shipment?.total_shipping_cost_usd).toFixed(2)}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Tracking</label>
                <p className="text-sm text-gray-900">
                  {shipmentDetail?.data?.shipment?.tracking_number || 'No disponible'}
                </p>
              </div>
            </div>

            {/* Items */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Items en el Envío</h4>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead className="table-header">
                    <tr>
                      <th className="table-header-cell">Perfume</th>
                      <th className="table-header-cell">Cantidad</th>
                      <th className="table-header-cell">Precio Unitario</th>
                      <th className="table-header-cell">Costo de Envío por Unidad</th>
                    </tr>
                  </thead>
                  <tbody className="table-body">
                    {shipmentDetail?.data?.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="table-cell">
                          {item.perfume_name} ({item.brand})
                        </td>
                        <td className="table-cell">{item.quantity}</td>
                        <td className="table-cell">
                          ${parseFloat(item.unit_price_usd).toFixed(2)}
                        </td>
                        <td className="table-cell">
                          ${parseFloat(item.unit_price_usd).toFixed(2)}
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

export default Shipments;




