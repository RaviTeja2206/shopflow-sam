import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';

// Pages
import Login    from './pages/Login';
import Register from './pages/Register';
import Home     from './pages/Home';
import Store    from './pages/Store';
import Orders   from './pages/Orders';
import Profile  from './pages/Profile';
import Admin    from './pages/Admin';

// Redirect logged-in users away from auth pages
const PublicRoute = ({ children }) => {
  const { token, loading } = useAuth();
  if (loading) return <PageLoader />;
  return token ? <Navigate to="/" replace /> : children;
};

// Require authentication
const ProtectedRoute = () => {
  const { token, loading } = useAuth();
  if (loading) return <PageLoader />;
  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

const PageLoader = () => (
  <div style={{
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f8fafc',
  }}>
    <div style={{
      width: 40,
      height: 40,
      border: '3px solid #e2e8f0',
      borderTopColor: '#6366f1',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  </div>
);

const App = () => (
  <AuthProvider>
    <ToastProvider>
      <CartProvider>
        <Router>
          <Routes>
            {/* Public */}
            <Route path="/login" element={
              <PublicRoute><Login /></PublicRoute>
            } />
            <Route path="/register" element={
              <PublicRoute><Register /></PublicRoute>
            } />

            {/* Protected */}
            <Route element={<ProtectedRoute />}>
              <Route path="/"        element={<Home />} />
              <Route path="/store"   element={<Store />} />
              <Route path="/orders"  element={<Orders />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin"   element={<Admin />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </CartProvider>
    </ToastProvider>
  </AuthProvider>
);

export default App;
