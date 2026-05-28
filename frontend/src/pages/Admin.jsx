import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { getCategories, getProducts } from '../services/productService';
import { createCategory, createProduct, updateProduct, deleteProduct, listUsers, updateUserRole } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import './Admin.css';

/* ── Shared Modal ─────────────────────────────────────────── */
const Modal = ({ title, onClose, children, footer }) => (
  <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal">
      <div className="modal-header">
        <span className="modal-title">{title}</span>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-footer">{footer}</div>}
    </div>
  </div>
);

/* ── Category Modal ───────────────────────────────────────── */
const CategoryModal = ({ onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cat = await createCategory({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
      });
      toast.success(`Category "${cat.name}" created!`);
      onSaved(cat);
      onClose();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Failed to create category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="New Category"
      onClose={onClose}
      footer={
        <>
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving || !form.name.trim()}>
            {saving ? <><span className="spinner" /> Saving...</> : 'Create Category'}
          </button>
        </>
      }
    >
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="modal-field">
          <label className="modal-label">Name <span>*</span></label>
          <input className="modal-input" placeholder="e.g. Electronics"
            value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required minLength={2} maxLength={100} autoFocus />
        </div>
        <div className="modal-field">
          <label className="modal-label">Description</label>
          <textarea className="modal-textarea" placeholder="Optional description..."
            value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            rows={3} />
        </div>
      </form>
    </Modal>
  );
};

/* ── Product Modal ────────────────────────────────────────── */
const EMPTY = { name: '', description: '', price: '', stock_quantity: '0', category_id: '', image_url: '', is_active: true };

const ProductModal = ({ product, categories, onClose, onSaved }) => {
  const toast  = useToast();
  const isEdit = !!product;
  const [form, setForm] = useState(isEdit ? {
    name: product.name, description: product.description || '',
    price: String(product.price), stock_quantity: String(product.stock_quantity),
    category_id: product.category_id || '', image_url: product.image_url || '',
    is_active: product.is_active,
  } : { ...EMPTY });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const price = parseFloat(form.price);
    const stock = parseInt(form.stock_quantity, 10);
    if (isNaN(price) || price <= 0) { toast.error('Price must be a positive number.'); return; }
    if (isNaN(stock) || stock < 0)  { toast.error('Stock must be 0 or more.'); return; }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price, stock_quantity: stock,
      category_id: form.category_id || undefined,
      image_url: form.image_url.trim() || undefined,
      is_active: form.is_active,
    };
    setSaving(true);
    try {
      const saved = isEdit ? await updateProduct(product.id, payload) : await createProduct(payload);
      toast.success(`"${saved.name}" ${isEdit ? 'updated' : 'created'}!`);
      onSaved(saved);
      onClose();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(Array.isArray(detail) ? detail.map(d => d.msg).join('. ') : (typeof detail === 'string' ? detail : 'Failed to save product.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? `Edit — ${product.name}` : 'New Product'}
      onClose={onClose}
      footer={
        <>
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving || !form.name.trim() || !form.price}>
            {saving ? <><span className="spinner" /> Saving...</> : isEdit ? 'Save Changes' : 'Create Product'}
          </button>
        </>
      }
    >
      <form className="modal-form" onSubmit={handleSubmit}>
        <div className="modal-field">
          <label className="modal-label">Product Name <span>*</span></label>
          <input className="modal-input" placeholder="e.g. Wireless Headphones"
            value={form.name} onChange={e => set('name', e.target.value)}
            required minLength={2} maxLength={255} autoFocus />
        </div>
        <div className="modal-field">
          <label className="modal-label">Description</label>
          <textarea className="modal-textarea" placeholder="Product description..."
            value={form.description} onChange={e => set('description', e.target.value)} rows={3} />
        </div>
        <div className="modal-row">
          <div className="modal-field">
            <label className="modal-label">Price (USD) <span>*</span></label>
            <input className="modal-input" type="number" placeholder="0.00" min="0.01" step="0.01"
              value={form.price} onChange={e => set('price', e.target.value)} required />
          </div>
          <div className="modal-field">
            <label className="modal-label">Stock Quantity <span>*</span></label>
            <input className="modal-input" type="number" placeholder="0" min="0" step="1"
              value={form.stock_quantity} onChange={e => set('stock_quantity', e.target.value)} required />
          </div>
        </div>
        <div className="modal-field">
          <label className="modal-label">Category</label>
          <select className="modal-select" value={form.category_id} onChange={e => set('category_id', e.target.value)}>
            <option value="">— No category —</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="modal-field">
          <label className="modal-label">Image URL</label>
          <input className="modal-input" type="url" placeholder="https://example.com/image.jpg"
            value={form.image_url} onChange={e => set('image_url', e.target.value)} />
          <span className="modal-hint">Paste a direct image URL (optional)</span>
        </div>
        {isEdit && (
          <div className="modal-field">
            <label className="modal-label">Status</label>
            <select className="modal-select" value={form.is_active ? 'true' : 'false'}
              onChange={e => set('is_active', e.target.value === 'true')}>
              <option value="true">Active (visible in store)</option>
              <option value="false">Inactive (hidden from store)</option>
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
};

/* ── Delete Modal ─────────────────────────────────────────── */
const DeleteModal = ({ product, onClose, onDeleted }) => {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      toast.success(`"${product.name}" deleted.`);
      onDeleted(product.id);
      onClose();
    } catch {
      toast.error('Failed to delete product.');
      setDeleting(false);
    }
  };
  return (
    <Modal title="Delete Product" onClose={onClose}
      footer={
        <>
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Yes, Delete'}
          </button>
        </>
      }
    >
      <p className="confirm-text">
        Are you sure you want to delete <strong>"{product.name}"</strong>? This cannot be undone.
      </p>
    </Modal>
  );
};

/* ── Categories Tab ───────────────────────────────────────── */
const CategoriesTab = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="admin-section-header">
        <div>
          <div className="admin-section-title">Categories</div>
          <div className="admin-section-sub">{categories.length} total</div>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Category
        </button>
      </div>

      {loading ? (
        <div className="admin-loading"><div className="admin-spinner" /> Loading categories...</div>
      ) : categories.length === 0 ? (
        <div className="admin-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
          </svg>
          <p>No categories yet. Create your first one!</p>
        </div>
      ) : (
        <div className="category-grid">
          {categories.map(cat => (
            <div key={cat.id} className="category-card">
              <div className="category-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <div className="category-info">
                <div className="category-name">{cat.name}</div>
                <div className="category-slug">/{cat.slug}</div>
                {cat.description && <div className="category-desc">{cat.description}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <CategoryModal
          onClose={() => setShowModal(false)}
          onSaved={cat => setCategories(prev => [cat, ...prev])}
        />
      )}
    </>
  );
};

/* ── Products Tab ─────────────────────────────────────────── */
const PAGE_SIZE = 15;

const ProductsTab = () => {
  const [products, setProducts]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage]             = useState(1);
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1, has_next: false, has_prev: false });
  const [showCreate, setShowCreate] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const searchRef   = useRef('');
  const debounceRef = useRef(null);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  // Stable fetch — useCallback with empty deps so the reference never changes
  const doFetch = useCallback(async (pg, search) => {
    setLoading(true);
    try {
      const params = { page: pg, page_size: PAGE_SIZE };
      if (search && search.length >= 2) params.search = search;
      const data = await getProducts(params);
      setProducts(data.items || []);
      setPagination({
        total: data.total, total_pages: data.total_pages,
        has_next: data.has_next, has_prev: data.has_prev,
      });
    } catch (err) {
      console.error('Admin fetch error', err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []); // stable — never recreated

  // Run once on mount
  useEffect(() => {
    doFetch(1, '');
  }, [doFetch]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchRef.current = val;
      setPage(1);
      doFetch(1, val);
    }, 400);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    doFetch(newPage, searchRef.current);
  };

  const handleCreated = (p) => {
    setProducts(prev => [p, ...prev]);
    setPagination(pg => ({ ...pg, total: pg.total + 1 }));
  };
  const handleUpdated = (p) => setProducts(prev => prev.map(x => x.id === p.id ? p : x));
  const handleDeleted = (id) => {
    setProducts(prev => prev.filter(x => x.id !== id));
    setPagination(pg => ({ ...pg, total: pg.total - 1 }));
  };

  return (
    <>
      <div className="admin-section-header">
        <div>
          <div className="admin-section-title">Products</div>
          <div className="admin-section-sub">{pagination.total} total</div>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Product
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-wrap">
          <span className="admin-search-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input className="admin-search" placeholder="Search products..."
            value={searchInput} onChange={handleSearchChange} />
        </div>
      </div>

      {loading ? (
        <div className="admin-loading"><div className="admin-spinner" /> Loading products...</div>
      ) : products.length === 0 ? (
        <div className="admin-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <p>{searchInput ? 'No products match your search.' : 'No products yet. Add your first one!'}</p>
        </div>
      ) : (
        <div className="product-table-wrap">
          <table className="product-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}></th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th style={{ width: 90 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="product-table-img">
                      {p.image_url
                        ? <img src={p.image_url} alt={p.name} />
                        : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                            strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                      }
                    </div>
                  </td>
                  <td><div className="product-table-name" title={p.name}>{p.name}</div></td>
                  <td style={{ color: 'var(--gray-500)' }}>
                    {p.category?.name || <span style={{ color: 'var(--gray-300)' }}>—</span>}
                  </td>
                  <td className="product-table-price">${parseFloat(p.price).toFixed(2)}</td>
                  <td>
                    <span style={{
                      fontWeight: 600,
                      color: p.stock_quantity === 0 ? 'var(--danger)' : p.stock_quantity < 5 ? '#d97706' : 'var(--gray-700)'
                    }}>
                      {p.stock_quantity}
                    </span>
                  </td>
                  <td>
                    <span className={`active-badge ${p.is_active ? 'yes' : 'no'}`}>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn-icon edit" onClick={() => setEditProduct(p)} title="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                          strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button className="btn-icon delete" onClick={() => setDeleteTarget(p)} title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                          strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                          <path d="M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={pagination.total_pages}
        hasNext={pagination.has_next}
        hasPrev={pagination.has_prev}
        onPageChange={handlePageChange}
      />

      {showCreate && (
        <ProductModal categories={categories} onClose={() => setShowCreate(false)} onSaved={handleCreated} />
      )}
      {editProduct && (
        <ProductModal product={editProduct} categories={categories}
          onClose={() => setEditProduct(null)} onSaved={handleUpdated} />
      )}
      {deleteTarget && (
        <DeleteModal product={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={handleDeleted} />
      )}
    </>
  );
};

/* ── Role-change Confirm Modal ────────────────────────────── */
const RoleConfirmModal = ({ target, onClose, onConfirmed }) => {
  const toast    = useToast();
  const promote  = target.role !== 'admin';
  const [saving, setSaving] = useState(false);

  const handleConfirm = async () => {
    setSaving(true);
    try {
      const updated = await updateUserRole(target.id, promote ? 'admin' : 'user');
      toast.success(
        promote
          ? `${target.full_name} is now an Admin.`
          : `Admin rights removed from ${target.full_name}.`
      );
      onConfirmed(updated);
      onClose();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Failed to update role.');
      setSaving(false);
    }
  };

  return (
    <Modal
      title={promote ? 'Promote to Admin' : 'Remove Admin Rights'}
      onClose={onClose}
      footer={
        <>
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button
            className={promote ? 'btn-primary' : 'btn-danger'}
            onClick={handleConfirm}
            disabled={saving}
          >
            {saving ? 'Saving…' : promote ? 'Yes, Make Admin' : 'Yes, Remove Admin'}
          </button>
        </>
      }
    >
      <p className="confirm-text">
        {promote ? (
          <>Promote <strong>{target.full_name}</strong> to <strong>Admin</strong>? They will gain full management access.</>
        ) : (
          <>Remove admin rights from <strong>{target.full_name}</strong>? They will lose management access.</>
        )}
      </p>
    </Modal>
  );
};

/* ── Users Tab ────────────────────────────────────────────── */
const USER_PAGE_SIZE = 15;

const UsersTab = () => {
  const { user: me }         = useAuth();
  const [users, setUsers]    = useState([]);
  const [pagination, setPagination] = useState({ total: 0, total_pages: 1, has_next: false, has_prev: false });
  const [loading, setLoading]       = useState(true);
  const [page, setPage]             = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [roleTarget, setRoleTarget]   = useState(null); // user to change role

  const searchRef   = useRef('');
  const debounceRef = useRef(null);

  const doFetch = useCallback(async (pg, search) => {
    setLoading(true);
    try {
      const data = await listUsers({ page: pg, page_size: USER_PAGE_SIZE, search: search || undefined });
      setUsers(data.items || []);
      setPagination({
        total: data.total, total_pages: data.total_pages,
        has_next: data.has_next, has_prev: data.has_prev,
      });
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { doFetch(1, ''); }, [doFetch]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchRef.current = val;
      setPage(1);
      doFetch(1, val);
    }, 400);
  };

  const handlePageChange = (pg) => {
    setPage(pg);
    doFetch(pg, searchRef.current);
  };

  const handleRoleConfirmed = (updated) => {
    setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
  };

  const initials = (name) =>
    name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '?';

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <>
      <div className="admin-section-header">
        <div>
          <div className="admin-section-title">Users</div>
          <div className="admin-section-sub">{pagination.total} registered</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-wrap">
          <span className="admin-search-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            className="admin-search"
            placeholder="Search by name or email…"
            value={searchInput}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {loading ? (
        <div className="admin-loading"><div className="admin-spinner" /> Loading users…</div>
      ) : users.length === 0 ? (
        <div className="admin-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
          <p>{searchInput ? 'No users match your search.' : 'No users found.'}</p>
        </div>
      ) : (
        <div className="user-table-wrap">
          <table className="user-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}></th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th style={{ width: 140 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const isSelf    = u.id === me?.id;
                const isAdmin_u = u.role === 'admin';
                return (
                  <tr key={u.id}>
                    {/* Avatar */}
                    <td>
                      <div className={`user-avatar-cell ${isAdmin_u ? 'admin' : ''}`}>
                        {initials(u.full_name)}
                      </div>
                    </td>
                    {/* Name */}
                    <td>
                      <div className="user-table-name">
                        {u.full_name}
                        {isSelf && <span className="user-you-tag">you</span>}
                      </div>
                    </td>
                    {/* Email */}
                    <td className="user-table-email">{u.email}</td>
                    {/* Role */}
                    <td>
                      <span className={`user-role-badge ${isAdmin_u ? 'admin' : 'user'}`}>
                        {isAdmin_u ? 'Admin' : 'User'}
                      </span>
                    </td>
                    {/* Status */}
                    <td>
                      <span className={`active-badge ${u.is_active ? 'yes' : 'no'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {/* Joined */}
                    <td className="user-table-date">{formatDate(u.created_at)}</td>
                    {/* Actions */}
                    <td>
                      <button
                        className={`btn-role-toggle ${isAdmin_u ? 'demote' : 'promote'}`}
                        onClick={() => setRoleTarget(u)}
                        disabled={isSelf}
                        title={isSelf ? "You can't change your own role" : isAdmin_u ? 'Remove admin rights' : 'Promote to admin'}
                      >
                        {isAdmin_u ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={pagination.total_pages}
        hasNext={pagination.has_next}
        hasPrev={pagination.has_prev}
        onPageChange={handlePageChange}
      />

      {roleTarget && (
        <RoleConfirmModal
          target={roleTarget}
          onClose={() => setRoleTarget(null)}
          onConfirmed={handleRoleConfirmed}
        />
      )}
    </>
  );
};

/* ── Admin Page ───────────────────────────────────────────── */
const Admin = () => {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState('products');

  // Redirect non-admin users
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  return (
    <Layout title="Admin">
      <div className="admin-page">
        <div className="admin-tabs">
          <button className={`admin-tab ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            Products
          </button>
          <button className={`admin-tab ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
            </svg>
            Categories
          </button>
          <button className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
            Users
          </button>
        </div>
        {tab === 'products'   && <ProductsTab />}
        {tab === 'categories' && <CategoriesTab />}
        {tab === 'users'      && <UsersTab />}
      </div>
    </Layout>
  );
};

export default Admin;
