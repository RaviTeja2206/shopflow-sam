import api, { AUTH_API, PRODUCT_API } from '../utils/api';

// ── Categories ────────────────────────────────────────────────

export const createCategory = async ({ name, description }) => {
  const response = await api.post(`${PRODUCT_API}/categories/`, { name, description });
  return response.data;
};

// ── Products ──────────────────────────────────────────────────

export const createProduct = async (data) => {
  const response = await api.post(`${PRODUCT_API}/products/`, data);
  return response.data;
};

export const updateProduct = async (productId, data) => {
  const response = await api.put(`${PRODUCT_API}/products/${productId}`, data);
  return response.data;
};

export const deleteProduct = async (productId) => {
  await api.delete(`${PRODUCT_API}/products/${productId}`);
};

// ── Users (admin) ─────────────────────────────────────────────

export const listUsers = async ({ page = 1, page_size = 20, search } = {}) => {
  const params = { page, page_size };
  if (search && search.length >= 2) params.search = search;
  const response = await api.get(`${AUTH_API}/admin/users`, { params });
  return response.data;
};

export const updateUserRole = async (userId, role) => {
  const response = await api.patch(`${AUTH_API}/admin/users/${userId}/role`, { role });
  return response.data;
};
