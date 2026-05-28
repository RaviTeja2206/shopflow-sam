import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getProducts, getCategories } from '../services/productService';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import './Store.css';

const PAGE_SIZE = 12;

/* ── Stock tag ────────────────────────────────────────────── */
const StockTag = ({ qty }) => {
  if (qty === 0) return <span className="product-stock-tag out-stock">Out of Stock</span>;
  if (qty < 5)  return <span className="product-stock-tag low-stock">Only {qty} left</span>;
  return <span className="product-stock-tag in-stock">In Stock</span>;
};

/* ── Product card ─────────────────────────────────────────── */
const ProductCard = ({ product }) => {
  const { addItem, items } = useCart();
  const toast = useToast();
  const inCart    = items.find(i => i.product.id === product.id);
  const outOfStock = product.stock_quantity === 0;

  const handleAdd = () => {
    if (inCart && inCart.quantity >= product.stock_quantity) {
      toast.warning('Maximum stock reached for this item.');
      return;
    }
    addItem(product, 1);
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div className="product-card">
      <div className="product-img-wrap">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="product-img" loading="lazy" />
        ) : (
          <div className="product-img-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </div>
        )}
        <StockTag qty={product.stock_quantity} />
      </div>
      <div className="product-body">
        {product.category && (
          <span className="product-category-tag">{product.category.name}</span>
        )}
        <h3 className="product-name">{product.name}</h3>
        {product.description && (
          <p className="product-desc">{product.description}</p>
        )}
        <div className="product-footer">
          <span className="product-price">₹{parseFloat(product.price).toFixed(2)}</span>
          <button
            className="product-add-btn"
            onClick={handleAdd}
            disabled={outOfStock}
            aria-label={`Add ${product.name} to cart`}
          >
            {outOfStock ? 'Unavailable' : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                {inCart ? 'Add More' : 'Add to Cart'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Store page ───────────────────────────────────────────── */
const Store = () => {
  const [products, setProducts]       = useState([]);
  const [categories, setCategories]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [categoryId, setCategoryId]   = useState('');
  const [page, setPage]               = useState(1);
  const [pagination, setPagination]   = useState({
    total: 0, total_pages: 1, has_next: false, has_prev: false,
  });

  const debounceRef   = useRef(null);
  const mountedRef    = useRef(false);
  const abortControllerRef = useRef(null);

  // Load categories once
  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  // Core fetch function with abort controller to prevent race conditions
  const doFetch = useCallback(async (pg, search, catId) => {
    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();
    
    setLoading(true);
    setError(null);
    
    try {
      const params = { page: pg, page_size: PAGE_SIZE };
      if (search && search.length >= 2) params.search = search;
      if (catId) params.category_id = catId;
      
      const data = await getProducts(params);
      
      setProducts(data.items || []);
      setPagination({
        total:       data.total,
        total_pages: data.total_pages,
        has_next:    data.has_next,
        has_prev:    data.has_prev,
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        return; // Don't show error for aborted requests
      }
      setError('Failed to load products. Please check your connection and try again.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load — runs once on mount
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    doFetch(1, '', '');
  }, [doFetch]);

  // Search input with 400ms debounce
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      // Use 'val' directly, not 'searchInput' (which is stale)
      doFetch(1, val, categoryId);
    }, 400);
  };

  // Category filter
  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setCategoryId(val);
    setPage(1);
    // Use 'val' directly, not 'categoryId' (which is stale)
    doFetch(1, searchInput, val);
  };

  // Pagination
  const handlePageChange = (newPage) => {
    setPage(newPage);
    // Use current state values - these are stable during pagination
    doFetch(newPage, searchInput, categoryId);
  };

  return (
    <Layout title="Store">
      <div className="store-page">
        {/* Toolbar */}
        <div className="store-toolbar">
          <div className="store-search-wrapper">
            <span className="store-search-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="store-search"
              placeholder="Search products..."
              value={searchInput}
              onChange={handleSearchChange}
              aria-label="Search products"
            />
          </div>

          <select
            className="store-filter-select"
            value={categoryId}
            onChange={handleCategoryChange}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {!loading && (
            <span className="store-results-info">
              {pagination.total} product{pagination.total !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Products */}
        {loading ? (
          <div className="store-loading">
            <div className="store-loading-spinner" />
            <span>Loading products...</span>
          </div>
        ) : error ? (
          <div className="store-error">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button className="store-retry-btn" onClick={() => doFetch(page, searchInput, categoryId)}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {products.length === 0 ? (
                <div className="store-empty">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                    strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <h3>No products found</h3>
                  <p>Try adjusting your search or filter.</p>
                </div>
              ) : (
                products.map(p => <ProductCard key={p.id} product={p} />)
              )}
            </div>

            <Pagination
              page={page}
              totalPages={pagination.total_pages}
              hasNext={pagination.has_next}
              hasPrev={pagination.has_prev}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </Layout>
  );
};

export default Store;
