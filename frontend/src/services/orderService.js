import api, { ORDER_API } from '../utils/api';

/**
 * Create a new order.
 * @param {Object} orderData - { items: [{ product_id, quantity }], shipping_address, notes? }
 */
export const createOrder = async (orderData) => {
  const response = await api.post(`${ORDER_API}/orders/`, orderData);
  return response.data;
};

/**
 * Fetch paginated orders for the current user.
 * @param {Object} params - { page, page_size, status_filter? }
 */
export const getOrders = async (params = {}) => {
  const { page = 1, page_size = 20, status_filter } = params;
  const query = new URLSearchParams({ page, page_size });
  if (status_filter) query.set('status_filter', status_filter);
  const response = await api.get(`${ORDER_API}/orders/?${query}`);
  return response.data;
};

/**
 * Fetch a single order by ID.
 */
export const getOrder = async (orderId) => {
  const response = await api.get(`${ORDER_API}/orders/${orderId}`);
  return response.data;
};

/**
 * Cancel an order (DELETE endpoint).
 */
export const cancelOrder = async (orderId) => {
  const response = await api.delete(`${ORDER_API}/orders/${orderId}`);
  return response.data;
};

/**
 * Update order status (admin/internal use).
 */
export const updateOrderStatus = async (orderId, status, notes) => {
  const response = await api.patch(`${ORDER_API}/orders/${orderId}/status`, { status, notes });
  return response.data;
};
