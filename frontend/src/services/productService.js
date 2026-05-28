import api, { PRODUCT_API } from '../utils/api';

/**
 * Fetch paginated products with optional filters.
 * @param {Object} params - { page, page_size, category_id, search, min_price, max_price }
 */
export const getProducts = async (params = {}) => {
  const { page = 1, page_size = 20, category_id, search, min_price, max_price } = params;
  const query = new URLSearchParams({ page, page_size });
  if (category_id) query.set('category_id', category_id);
  if (search && search.length >= 2) query.set('search', search);
  if (min_price) query.set('min_price', min_price);
  if (max_price) query.set('max_price', max_price);
  const response = await api.get(`${PRODUCT_API}/products/?${query}`);
  return response.data;
};

/**
 * Fetch a single product by ID.
 */
export const getProduct = async (productId) => {
  const response = await api.get(`${PRODUCT_API}/products/${productId}`);
  return response.data;
};

/**
 * Fetch all categories.
 */
export const getCategories = async () => {
  const response = await api.get(`${PRODUCT_API}/categories/`);
  return response.data;
};
