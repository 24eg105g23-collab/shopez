import React, { useState } from 'react';

export default function CartCheckout({ cart, isOpen, onClose, onUpdateQty, onRemoveItem, onOrderPlaced }) {
  const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart', 'checkout'
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Shipping form fields
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  // Calculators
  const subtotal = cart.reduce((acc, item) => {
    const finalPrice = item.product.price * (1 - item.product.discount / 100);
    return acc + (finalPrice * item.quantity);
  }, 0);

  const discountApplied = subtotal * (discountPercent / 100);
  const total = subtotal - discountApplied;

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (couponCode.toUpperCase() === 'WELCOME10') {
      setDiscountPercent(10);
      setCouponSuccess('Coupon WELCOME10 applied! 10% discount added.');
      setCouponError('');
    } else {
      setDiscountPercent(0);
      setCouponError('Invalid coupon code. Try "WELCOME10"');
      setCouponSuccess('');
    }
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!custName || !custEmail || !custAddress) return;
    setIsSubmitting(true);

    const orderData = {
      items: cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: parseFloat((item.product.price * (1 - item.product.discount / 100)).toFixed(2))
      })),
      subtotal: parseFloat(subtotal.toFixed(2)),
      discountApplied: parseFloat(discountApplied.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      couponUsed: discountPercent > 0 ? 'WELCOME10' : '',
      customerName: custName,
      customerEmail: custEmail,
      shippingAddress: custAddress
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderData)
      });

      if (!response.ok) {
        throw new Error('Order submission failed');
      }

      const createdOrder = await response.json();
      
      // Clean form fields
      setCustName('');
      setCustEmail('');
      setCustAddress('');
      setCheckoutStep('cart');
      setDiscountPercent(0);
      setCouponCode('');
      setCouponSuccess('');
      
      // Trigger completion callback
      onOrderPlaced(createdOrder);
    } catch (err) {
      alert(err.message || 'Error processing your checkout order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryEmoji = (cat) => {
    switch (cat.toLowerCase()) {
      case 'electronics': return '🎧';
      case 'fashion': return '🎒';
      case 'home': return '💡';
      case 'books': return '📚';
      default: return '📦';
    }
  };

  const getArtClass = (cat) => {
    switch (cat.toLowerCase()) {
      case 'electronics': return 'art-electronics';
      case 'fashion': return 'art-fashion';
      case 'home': return 'art-home';
      case 'books': return 'art-books';
      default: return 'art-default';
    }
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        
        {/* Drawer Header */}
        <div className="drawer-header">
          <h2 className="drawer-title">
            {checkoutStep === 'cart' ? 'Your Shopping Bag' : 'Secure Checkout'}
          </h2>
          <button className="drawer-close" onClick={onClose}>&times;</button>
        </div>

        {/* CART STEP */}
        {checkoutStep === 'cart' && (
          <>
            {cart.length === 0 ? (
              <div className="empty-cart-state">
                <span className="empty-cart-icon">🛒</span>
                <p style={{ fontSize: '1.1rem' }}>Your shopping cart is empty.</p>
                <button className="btn btn-primary" onClick={onClose}>Continue Shopping</button>
              </div>
            ) : (
              <>
                {/* List items */}
                <div className="cart-items-list">
                  {cart.map(item => {
                    const finalPrice = (item.product.price * (1 - item.product.discount / 100)).toFixed(2);
                    return (
                      <div className="cart-item" key={item.product.id}>
                        <div className={`cart-item-art ${getArtClass(item.product.category)}`}>
                          {getCategoryEmoji(item.product.category)}
                        </div>
                        <div className="cart-item-info">
                          <h4 className="cart-item-name">{item.product.name}</h4>
                          <span className="cart-item-price">₹{finalPrice}</span>
                        </div>
                        
                        <div className="quantity-controls">
                          <button 
                            className="qty-btn" 
                            onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            -
                          </button>
                          <span className="qty-val">{item.quantity}</span>
                          <button 
                            className="qty-btn" 
                            onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock}
                          >
                            +
                          </button>
                        </div>

                        <button className="cart-remove-btn" onClick={() => onRemoveItem(item.product.id)}>
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                            <path d="M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z" />
                          </svg>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Footer calculation */}
                <div className="cart-footer-summary">
                  {/* Coupon form */}
                  <form className="coupon-section" onSubmit={handleApplyCoupon}>
                    <input
                      type="text"
                      className="coupon-input"
                      placeholder="Have a coupon? Try WELCOME10"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                    />
                    <button type="submit" className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>
                      Apply
                    </button>
                  </form>
                  {couponError && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '-1rem', marginBottom: '1rem' }}>{couponError}</p>}
                  {couponSuccess && <p style={{ color: 'var(--success)', fontSize: '0.8rem', marginTop: '-1rem', marginBottom: '1rem' }}>{couponSuccess}</p>}

                  <div className="summary-row">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div className="summary-row discount-row">
                      <span>Discount (10%)</span>
                      <span>-₹{discountApplied.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="summary-row total-row">
                    <span>Estimated Total</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>

                  <button 
                    className="btn btn-primary" 
                    style={{ width: '100%', padding: '1rem' }}
                    onClick={() => setCheckoutStep('checkout')}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* CHECKOUT STEP */}
        {checkoutStep === 'checkout' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 70px)' }}>
            <div className="checkout-scroll-container">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                  onClick={() => setCheckoutStep('cart')}
                >
                  &larr; Back to Cart
                </button>
              </div>

              <div className="summary-row" style={{ background: 'var(--bg-card)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                <span style={{ fontWeight: '600' }}>Order Summary:</span>
                <span style={{ fontWeight: '700', color: 'var(--primary)' }}>₹{total.toFixed(2)} ({cart.reduce((s,i)=>s+i.quantity,0)} items)</span>
              </div>

              <form id="checkout-form" onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                
                <div>
                  <h3 className="checkout-title-step" style={{ margin: '0 0 1rem 0' }}>
                    <span className="step-num">1</span> Shipping Address
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        required 
                        placeholder="John Doe"
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input 
                        type="email" 
                        className="form-input" 
                        required 
                        placeholder="john@example.com"
                        value={custEmail}
                        onChange={(e) => setCustEmail(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Delivery Address</label>
                      <textarea 
                        className="form-input" 
                        rows="3" 
                        required 
                        placeholder="Street, City, Zip, Country"
                        value={custAddress}
                        onChange={(e) => setCustAddress(e.target.value)}
                      ></textarea>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="checkout-title-step">
                    <span className="step-num">2</span> Mock Payment Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-card)', padding: '1.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                    <div className="form-group">
                      <label className="form-label">Card Number</label>
                      <input type="text" className="form-input" required placeholder="4242 4242 4242 4242" defaultValue="4242 4242 4242 4242" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label className="form-label">Expiry Date</label>
                        <input type="text" className="form-input" required placeholder="MM/YY" defaultValue="12/28" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">CVC Security Code</label>
                        <input type="text" className="form-input" required placeholder="123" defaultValue="123" />
                      </div>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      🔒 This is a secure checkout simulation. No real money or card details will be charged.
                    </p>
                  </div>
                </div>

              </form>
            </div>

            <div className="cart-footer-summary" style={{ position: 'sticky', bottom: 0 }}>
              <button 
                type="submit" 
                form="checkout-form"
                className="btn btn-primary" 
                style={{ width: '100%', padding: '1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing Payment...' : `Authorize & Pay ₹${total.toFixed(2)}`}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
