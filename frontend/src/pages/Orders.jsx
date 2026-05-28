import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getOrders, cancelOrder } from '../services/orderService';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import './Orders.css';

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
];

const PAGE_SIZE = 10;

const formatDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const StatusBadge = ({ status }) => (
  <span className={`status-badge status-${status}`}>{status}</span>
);

const OrderCard = ({ order, onCancel }) => {
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();
  const canCancel = ['pending', 'confirmed'].includes(order.status);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await cancelOrder(order.id);
      toast.success('Order cancelled successfully.');
      onCancel(order.id);
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to cancel order.';
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="order-card">
      <div className="order-card-header">
        <span className="order-card-id">#{order.id.slice(0, 8).toUpperCase()}</span>
        <div className="order-card-meta">
          <span className="order-card-date">{formatDate(order.created_at)}</span>
          <StatusBadge status={order.status} />
          <span className="order-card-amount">${parseFloat(order.total_amount).toFixed(2)}</span>
        </div>
      </div>

      <div className="order-card-body">
        <div className="order-items-list">
          {order.items.map(item => (
            <div key={item.id} className="order-item-row">
              <span className="order-item-name">{item.product_name}</span>
              <span className="order-item-qty">× {item.quantity}</span>
              <span className="order-item-subtotal">${parseFloat(item.subtotal).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="order-divider" />

        <div className="order-shipping">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {order.shipping_address}
        </div>

        {order.notes && (
          <div className="order-shipping" style={{ marginTop: '0.5rem' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            {order.notes}
          </div>
        )}
      </div>

      {canCancel && (
        <div className="order-card-actions">
          <button
            className="btn-cancel-order"
            onClick={handleCancel}
            disabled={cancelling}
          >
            {cancelling ? 'Cancelling...' : 'Cancel Order'}
          </button>
        </div>
      )}
    </div>
  );
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total_pages: 1, has_next: false, has_prev: false });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, page_size: PAGE_SIZE };
      if (statusFilter) params.status_filter = statusFilter;
      const data = await getOrders(params);
      setOrders(data.items || []);
      setPagination({ total_pages: data.total_pages, has_next: data.has_next, has_prev: data.has_prev });
    } catch {
      setError('Failed to load orders. Please try again.');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleCancelled = (orderId) => {
    setOrders(prev => prev.map(o =>
      o.id === orderId ? { ...o, status: 'cancelled' } : o
    ));
  };

  return (
    <Layout title="My Orders">
      <div className="orders-page">
        {/* Status filter chips */}
        <div className="orders-filter-bar">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              className={`filter-chip ${statusFilter === f.value ? 'active' : ''}`}
              onClick={() => handleFilterChange(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="orders-loading">
            <div className="orders-loading-spinner" />
            <span>Loading orders...</span>
          </div>
        ) : error ? (
          <div className="orders-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h3>Something went wrong</h3>
            <p>{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3>{statusFilter ? `No ${statusFilter} orders` : 'No orders yet'}</h3>
            <p>{statusFilter ? 'Try a different filter.' : 'Start shopping to see your orders here.'}</p>
            {!statusFilter && (
              <Link to="/store" className="btn-shop-now">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                  <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                Browse Store
              </Link>
            )}
          </div>
        ) : (
          <>
            {orders.map(order => (
              <OrderCard key={order.id} order={order} onCancel={handleCancelled} />
            ))}

            <Pagination
              page={page}
              totalPages={pagination.total_pages}
              hasNext={pagination.has_next}
              hasPrev={pagination.has_prev}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </div>
    </Layout>
  );
};

export default Orders;
