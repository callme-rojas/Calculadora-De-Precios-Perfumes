import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://calculadora-de-precios-perfumes.onrender.com/api';


// Crear instancia de axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar user-id a las peticiones
// Request interceptor for local development
api.interceptors.request.use(
  (config) => {
    // Add a default user ID for local development
    config.headers['user-id'] = 'demo-user-123';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// API de autenticación
export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  register: (username, email, password) => api.post('/auth/register', { username, email, password }),
  verifyToken: () => api.get('/auth/verify'),
};

// API de exchange
export const exchangeAPI = {
  getOperations: (params) => api.get('/exchange/operations', { params }),
  buyUSDT: (data) => api.post('/exchange/buy-usdt', data),
  sellUSDT: (data) => api.post('/exchange/sell-usdt', data),
  getBalance: () => api.get('/exchange/balance'),
  getRates: () => api.get('/exchange/rates'),
  updateRates: (rates) => api.post('/exchange/rates', { rates }),
};

// API de perfumes
export const perfumesAPI = {
  getPerfumes: (params) => api.get('/perfumes', { params }),
  getPerfume: (id) => api.get(`/perfumes/${id}`),
  createPerfume: (data) => api.post('/perfumes', data),
  updatePerfume: (id, data) => api.put(`/perfumes/${id}`, data),
  deletePerfume: (id) => api.delete(`/perfumes/${id}`),
  sellPerfume: (id, sale_price_bs) => api.post(`/perfumes/${id}/sell`, { sale_price_bs }),
  getBrands: () => api.get('/perfumes/brands/list'),
};

// API de compras
export const purchasesAPI = {
  getOrders: (params) => api.get('/purchases', { params }),
  getOrder: (id) => api.get(`/purchases/${id}`),
  createOrder: (data) => api.post('/purchases', data),
  updateOrderStatus: (id, status) => api.patch(`/purchases/${id}/status`, { status }),
  addOrderItem: (id, data) => api.post(`/purchases/${id}/items`, data),
  deleteOrderItem: (orderId, itemId) => api.delete(`/purchases/${orderId}/items/${itemId}`),
};

// API de envíos
export const shipmentsAPI = {
  getShipments: (params) => api.get('/shipments', { params }),
  getShipment: (id) => api.get(`/shipments/${id}`),
  createShipment: (data) => api.post('/shipments', data),
  updateShipmentStatus: (id, data) => api.patch(`/shipments/${id}/status`, data),
  updateTracking: (id, trackingNumber) => api.patch(`/shipments/${id}/tracking`, { tracking_number: trackingNumber }),
  getStats: () => api.get('/shipments/stats/summary'),
};

// API de inventario
export const inventoryAPI = {
  getInventory: (params) => api.get('/inventory', { params }),
  getInventorySummary: () => api.get('/inventory/summary'),
  getLot: (id) => api.get(`/inventory/lot/${id}`),
  adjustInventory: (id, data) => api.patch(`/inventory/lot/${id}/adjust`, data),
  getHistory: (perfumeId, params) => api.get(`/inventory/history/${perfumeId}`, { params }),
  getStats: () => api.get('/inventory/stats/overview'),
  getLowStock: (threshold) => api.get('/inventory/low-stock', { params: { threshold } }),
};

// API de ventas
export const salesAPI = {
  getSales: (params) => api.get('/sales', { params }),
  getSale: (id) => api.get(`/sales/${id}`),
  createSale: (data) => api.post('/sales', data),
  deleteSale: (id) => api.delete(`/sales/${id}`),
  getStats: (params) => api.get('/sales/stats/summary', { params }),
  getProfitReport: (params) => api.get('/sales/report/profit-by-product', { params }),
};

// API del dashboard
export const dashboardAPI = {
  getKPIs: (period) => api.get('/dashboard/kpis', { params: { period } }),
  getCharts: (period) => api.get('/dashboard/charts', { params: { period } }),
  getAlerts: () => api.get('/dashboard/alerts'),
  getFinancialSummary: (params) => api.get('/dashboard/financial-summary', { params }),
};

export default api;

