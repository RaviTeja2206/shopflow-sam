import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { createOrder } from '../services/orderService';
import './CartDrawer.css';

const CartDrawer = () => {
  const { items, isOpen, setIsOpen, removeItem, updateQuantity, clearCart, totalPrice } = useCart();
  const toast = useToast();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!address.trim() || address.trim().length < 10) {
      toast.error('Please enter a valid shipping address (min 10 characters).');
      return;
    }
    setPlacing(true);
    try {
      await createOrder({
        items: items.map(i => ({ product_id: i.product.id, quantity: i.quantity })),
        shipping_address: address.trim(),
        notes: notes.trim() || undefined,
      });
      toast.success('Order placed successfully!');
      clearCart();
      setIsOpen(false);
      setCheckoutOpen(false);
      setAddress('');
      setNotes('');
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to place order. Please try again.';
      toast.error(msg);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div className="cart-backdrop" onClick={() => setIsOpen(false)} />
      )}

      {/* Drawer */}
      <div className={`cart-drawer ${isOpen ? 'open' : ''}`}>
        <div className="cart-header">
          <div>
            <h2 className="cart-title">Shopping Cart</h2>
            {items.length > 0 && (
              <p className="cart-count">{items.length} item{items.length !== 1 ? 's' : ''}</p>
            )}
          </div>
          <button className="cart-close" onClick={() => setIsOpen(false)} aria-label="Close cart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round" width="48" height="48">
                <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <p className="cart-empty-title">Your cart is empty</p>
            <p className="cart-empty-sub">Add some products to get started</p>
            <button className="cart-browse-btn" onClick={() => setIsOpen(false)}>
              Browse Store
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="cart-item">
                  <div className="cart-item-img">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} />
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                        strokeLinecap="round" strokeLinejoin="round" width="24" height="24">
                        <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </div>
                  <div className="cart-item-info">
                    <p className="cart-item-name">{product.name}</p>
                    <p className="cart-item-price">${parseFloat(product.price).toFixed(2)}</p>
                    <div className="cart-item-qty">
                      <button
                        className="qty-btn"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        aria-label="Decrease quantity"
                      >−</button>
                      <span className="qty-value">{quantity}</span>
                      <button
                        className="qty-btn"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        disabled={quantity >= product.stock_quantity}
                        aria-label="Increase quantity"
                      >+</button>
                    </div>
                  </div>
                  <div className="cart-item-right">
                    <p className="cart-item-subtotal">
                      ${(parseFloat(product.price) * quantity).toFixed(2)}
                    </p>
                    <button
                      className="cart-item-remove"
                      onClick={() => removeItem(product.id)}
                      aria-label="Remove item"
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-footer">
              <div className="cart-total">
                <span>Total</span>
                <span className="cart-total-price">${totalPrice.toFixed(2)}</span>
              </div>

              {!checkoutOpen ? (
                <button className="cart-checkout-btn" onClick={() => setCheckoutOpen(true)}>
                  Proceed to Checkout
                </button>
              ) : (
                <form className="checkout-form" onSubmit={handleCheckout}>
                  <div className="checkout-field">
                    <label className="checkout-label">Shipping Address *</label>
                    <textarea
                      className="checkout-input checkout-textarea"
                      placeholder="Enter your full shipping address..."
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      rows={3}
                      required
                    />
                  </div>
                  <div className="checkout-field">
                    <label className="checkout-label">Order Notes (optional)</label>
                    <input
                      className="checkout-input"
                      placeholder="Any special instructions..."
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                    />
                  </div>
                  <div className="checkout-actions">
                    <button
                      type="button"
                      className="checkout-back-btn"
                      onClick={() => setCheckoutOpen(false)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="cart-checkout-btn"
                      disabled={placing}
                      style={{ flex: 1 }}
                    >
                      {placing ? (
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                          <span className="spinner" />
                          Placing...
                        </span>
                      ) : 'Place Order'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default CartDrawer;
