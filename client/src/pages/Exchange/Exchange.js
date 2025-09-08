import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { exchangeAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { 
  PlusIcon, 
  MinusIcon,
  CurrencyDollarIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@heroicons/react/24/outline';

const Exchange = () => {
  const [activeTab, setActiveTab] = useState('operations');
  const [showBuyForm, setShowBuyForm] = useState(false);
  const [showSellForm, setShowSellForm] = useState(false);
  const [showRatesForm, setShowRatesForm] = useState(false);

  const queryClient = useQueryClient();

  // Queries
  const { data: operations, isLoading: operationsLoading } = useQuery(
    'exchange-operations',
    () => exchangeAPI.getOperations()
  );

  const { data: balance, isLoading: balanceLoading } = useQuery(
    'exchange-balance',
    () => exchangeAPI.getBalance()
  );

  const { data: rates, isLoading: ratesLoading } = useQuery(
    'exchange-rates',
    () => exchangeAPI.getRates()
  );

  // Mutations
  const buyUSDTMutation = useMutation(exchangeAPI.buyUSDT, {
    onSuccess: () => {
      queryClient.invalidateQueries('exchange-operations');
      queryClient.invalidateQueries('exchange-balance');
      toast.success('Compra de USDT registrada exitosamente');
      setShowBuyForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al registrar compra');
    }
  });

  const sellUSDTMutation = useMutation(exchangeAPI.sellUSDT, {
    onSuccess: () => {
      queryClient.invalidateQueries('exchange-operations');
      queryClient.invalidateQueries('exchange-balance');
      toast.success('Venta de USDT registrada exitosamente');
      setShowSellForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al registrar venta');
    }
  });

  const updateRatesMutation = useMutation(exchangeAPI.updateRates, {
    onSuccess: () => {
      queryClient.invalidateQueries('exchange-rates');
      toast.success('Tipos de cambio actualizados');
      setShowRatesForm(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Error al actualizar tipos de cambio');
    }
  });

  const tabs = [
    { id: 'operations', name: 'Operaciones', icon: CurrencyDollarIcon },
    { id: 'balance', name: 'Balance', icon: ArrowUpIcon },
    { id: 'rates', name: 'Tipos de Cambio', icon: ArrowDownIcon },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exchange</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gestiona tus operaciones de compra y venta de USDT
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowBuyForm(true)}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Comprar USDT
          </button>
          <button
            onClick={() => setShowSellForm(true)}
            className="btn-success flex items-center"
          >
            <MinusIcon className="h-4 w-4 mr-2" />
            Vender USDT
          </button>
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
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
            >
              <tab.icon className="h-4 w-4 mr-2" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'operations' && (
        <OperationsTab 
          operations={operations?.data?.operations || []} 
          loading={operationsLoading}
        />
      )}

      {activeTab === 'balance' && (
        <BalanceTab 
          balance={balance?.data?.balances} 
          loading={balanceLoading}
        />
      )}

      {activeTab === 'rates' && (
        <RatesTab 
          rates={rates?.data?.rates || []} 
          loading={ratesLoading}
          onUpdateRates={updateRatesMutation.mutate}
          showForm={showRatesForm}
          onShowForm={setShowRatesForm}
        />
      )}

      {/* Forms */}
      {showBuyForm && (
        <BuyUSDTForm 
          onClose={() => setShowBuyForm(false)}
          onSubmit={buyUSDTMutation.mutate}
          loading={buyUSDTMutation.isLoading}
        />
      )}

      {showSellForm && (
        <SellUSDTForm 
          onClose={() => setShowSellForm(false)}
          onSubmit={sellUSDTMutation.mutate}
          loading={sellUSDTMutation.isLoading}
        />
      )}
    </div>
  );
};

// Operations Tab Component
const OperationsTab = ({ operations, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-lg font-medium text-gray-900">Historial de Operaciones</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">Tipo</th>
              <th className="table-header-cell">Fecha</th>
              <th className="table-header-cell">Bs</th>
              <th className="table-header-cell">USDT</th>
              <th className="table-header-cell">USD</th>
              <th className="table-header-cell">Tipo de Cambio</th>
              <th className="table-header-cell">Comisión</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {operations.map((operation) => (
              <tr key={operation.id}>
                <td className="table-cell">
                  <span className={`badge ${
                    operation.type === 'buy_usdt' ? 'badge-success' : 'badge-warning'
                  }`}>
                    {operation.type === 'buy_usdt' ? 'Compra' : 'Venta'}
                  </span>
                </td>
                <td className="table-cell">
                  {new Date(operation.created_at).toLocaleDateString()}
                </td>
                <td className="table-cell">
                  {operation.amount_bs ? `Bs ${parseFloat(operation.amount_bs).toLocaleString()}` : '-'}
                </td>
                <td className="table-cell">
                  {operation.amount_usdt ? `${parseFloat(operation.amount_usdt).toFixed(8)} USDT` : '-'}
                </td>
                <td className="table-cell">
                  {operation.amount_usd ? `$${parseFloat(operation.amount_usd).toLocaleString()}` : '-'}
                </td>
                <td className="table-cell">
                  {parseFloat(operation.exchange_rate).toFixed(8)}
                </td>
                <td className="table-cell">
                  {operation.commission ? `Bs ${parseFloat(operation.commission).toLocaleString()}` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Balance Tab Component
const BalanceTab = ({ balance, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
      <div className="card">
        <div className="card-body text-center">
          <h3 className="text-lg font-medium text-gray-900">Balance USDT</h3>
          <p className="text-3xl font-bold text-primary-600 mt-2">
            {balance?.usdt?.toFixed(8) || '0.00000000'} USDT
          </p>
        </div>
      </div>
      
      <div className="card">
        <div className="card-body text-center">
          <h3 className="text-lg font-medium text-gray-900">Balance USD</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            ${balance?.usd?.toLocaleString() || '0'}
          </p>
        </div>
      </div>
      
      <div className="card">
        <div className="card-body text-center">
          <h3 className="text-lg font-medium text-gray-900">Total Invertido</h3>
          <p className="text-3xl font-bold text-orange-600 mt-2">
            Bs {balance?.bs_invested?.toLocaleString() || '0'}
          </p>
        </div>
      </div>
    </div>
  );
};

// Rates Tab Component
const RatesTab = ({ rates, loading, onUpdateRates, showForm, onShowForm }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Tipos de Cambio Actuales</h3>
        <button
          onClick={() => onShowForm(true)}
          className="btn-primary"
        >
          Actualizar Tipos de Cambio
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rates.map((rate) => (
          <div key={`${rate.from_currency}-${rate.to_currency}`} className="card">
            <div className="card-body text-center">
              <h4 className="text-lg font-medium text-gray-900">
                {rate.from_currency} → {rate.to_currency}
              </h4>
              <p className="text-2xl font-bold text-primary-600 mt-2">
                {parseFloat(rate.rate).toFixed(8)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {new Date(rate.date).toLocaleDateString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <UpdateRatesForm 
          onClose={() => onShowForm(false)}
          onSubmit={onUpdateRates}
        />
      )}
    </div>
  );
};

// Buy USDT Form Component
const BuyUSDTForm = ({ onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    amount_bs: '',
    exchange_rate: '',
    commission: '',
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
          <h3 className="text-lg font-medium text-gray-900 mb-4">Comprar USDT</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Monto en Bs</label>
              <input
                type="number"
                step="0.01"
                required
                className="input"
                value={formData.amount_bs}
                onChange={(e) => setFormData({...formData, amount_bs: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Tipo de Cambio (Bs/USDT)</label>
              <input
                type="number"
                step="0.00000001"
                required
                className="input"
                value={formData.exchange_rate}
                onChange={(e) => setFormData({...formData, exchange_rate: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Comisión (Bs)</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={formData.commission}
                onChange={(e) => setFormData({...formData, commission: e.target.value})}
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
                {loading ? 'Registrando...' : 'Registrar Compra'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Sell USDT Form Component
const SellUSDTForm = ({ onClose, onSubmit, loading }) => {
  const [formData, setFormData] = useState({
    amount_usdt: '',
    exchange_rate: '',
    commission: '',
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
          <h3 className="text-lg font-medium text-gray-900 mb-4">Vender USDT</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Monto en USDT</label>
              <input
                type="number"
                step="0.00000001"
                required
                className="input"
                value={formData.amount_usdt}
                onChange={(e) => setFormData({...formData, amount_usdt: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Tipo de Cambio (USDT/USD)</label>
              <input
                type="number"
                step="0.00000001"
                required
                className="input"
                value={formData.exchange_rate}
                onChange={(e) => setFormData({...formData, exchange_rate: e.target.value})}
              />
            </div>
            <div>
              <label className="label">Comisión (USDT)</label>
              <input
                type="number"
                step="0.00000001"
                className="input"
                value={formData.commission}
                onChange={(e) => setFormData({...formData, commission: e.target.value})}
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
                className="btn-success"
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

// Update Rates Form Component
const UpdateRatesForm = ({ onClose, onSubmit }) => {
  const [rates, setRates] = useState([
    { from_currency: 'BS', to_currency: 'USD', rate: '' },
    { from_currency: 'USD', to_currency: 'BS', rate: '' },
    { from_currency: 'USDT', to_currency: 'USD', rate: '' }
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const validRates = rates.filter(rate => rate.rate && parseFloat(rate.rate) > 0);
    onSubmit(validRates);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Actualizar Tipos de Cambio</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {rates.map((rate, index) => (
              <div key={index}>
                <label className="label">
                  {rate.from_currency} → {rate.to_currency}
                </label>
                <input
                  type="number"
                  step="0.00000001"
                  className="input"
                  value={rate.rate}
                  onChange={(e) => {
                    const newRates = [...rates];
                    newRates[index].rate = e.target.value;
                    setRates(newRates);
                  }}
                />
              </div>
            ))}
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
                className="btn-primary"
              >
                Actualizar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Exchange;




