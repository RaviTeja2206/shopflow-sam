import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getOrders } from '../services/orderService';
import Layout from '../components/Layout';
import './Home.css';

const StatusBadge = ({ status }) => (
  <span className={`status-badge status-${status}`}>{status}</span>
);

const formatDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const Home = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    getOrders({ page: 1, page_size: 5 })
      .then(data => setOrders(data.items || []))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, []);

  const totalSpent = orders.reduce((s, o) => s + parseFloat(o.total_amount), 0);
  const activeOrders = orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length;

  const firstName = user?.full_name?.split(' ')[0] || 'there';

  return (
    <Layout title="Dashboard">
      <div className="dashboard">
        {/* Welcome banner */}
        <div className="welcome-banner">
          <div className="welcome-text">
            <h2>Welcome back, {firstName}! 👋</h2>
            <p>Here's what's happening with your account today.</p>
          </div>
          <Link to="/store" className="welcome-cta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
              <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            Browse Store
          </Link>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">{loadingOrders ? '—' : orders.length}</div>
              <div className="stat-label">Total Orders</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">{loadingOrders ? '—' : `₹${totalSpent.toFixed(0)}`}</div>
              <div className="stat-label">Recent Spending</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">{loadingOrders ? '—' : activeOrders}</div>
              <div className="stat-label">Active Orders</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div className="stat-info">
              <div className="stat-value">
                {user?.is_verified ? (
                  <span className="stat-badge verified">Verified</span>
                ) : (
                  <span className="stat-badge unverified">Unverified</span>
                )}
              </div>
              <div className="stat-label">Account Status</div>
            </div>
          </div>
        </div>

        {/* Content grid */}
        <div className="dashboard-grid">
          {/* Recent orders */}
          <div className="dash-card">
            <div className="dash-card-header">
              <span className="dash-card-title">Recent Orders</span>
              <Link to="/orders" className="dash-card-link">View all →</Link>
            </div>
            <div className="dash-card-body">
              {loadingOrders ? (
                <div className="order-mini-list">
                  {[1,2,3].map(i => (
                    <div key={i} style={{ height: 60, borderRadius: 10 }} className="skeleton" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p>No orders yet. <Link to="/store" style={{ color: 'var(--brand-600)', fontWeight: 600 }}>Start shopping!</Link></p>
                </div>
              ) : (
                <div className="order-mini-list">
                  {orders.slice(0, 5).map(order => (
                    <div key={order.id} className="order-mini-item">
                      <div className="order-mini-left">
                        <span className="order-mini-id">#{order.id.slice(0, 8).toUpperCase()}</span>
                        <span className="order-mini-date">{formatDate(order.created_at)}</span>
                      </div>
                      <div className="order-mini-right">
                        <span className="order-mini-amount">₹{parseFloat(order.total_amount).toFixed(2)}</span>
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Profile quick view */}
          <div className="dash-card">
            <div className="dash-card-header">
              <span className="dash-card-title">Account Details</span>
              <Link to="/profile" className="dash-card-link">Edit →</Link>
            </div>
            <div className="dash-card-body">
              <div className="profile-quick">
                <div className="profile-quick-row">
                  <span className="profile-quick-label">Full Name</span>
                  <span className="profile-quick-value">{user?.full_name}</span>
                </div>
                <div className="profile-quick-row">
                  <span className="profile-quick-label">Email</span>
                  <span className="profile-quick-value" style={{ fontSize: '0.875rem' }}>{user?.email}</span>
                </div>
                <div className="profile-quick-row">
                  <span className="profile-quick-label">Status</span>
                  <span className="profile-quick-value">
                    {user?.is_active ? (
                      <span className="profile-verified-badge">
                        <svg viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Active
                      </span>
                    ) : 'Inactive'}
                  </span>
                </div>
                <div className="profile-quick-row">
                  <span className="profile-quick-label">Member since</span>
                  <span className="profile-quick-value">
                    {user?.created_at ? formatDate(user.created_at) : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Home;
