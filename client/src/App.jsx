import React, { useState, useEffect } from 'react';
import ProductCatalog from './components/ProductCatalog';
import ProductDetail from './components/ProductDetail';
import CartCheckout from './components/CartCheckout';
import SellerDashboard from './components/SellerDashboard';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [role, setRole] = useState('buyer'); // 'buyer' or 'seller'
  const [currentView, setCurrentView] = useState('catalog'); // 'catalog', 'detail', 'confirmation'
  
  // Products & Filtering state
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(null);
  
  // Cart & Orders State
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync theme with HTML data-theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Load products from API
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/products');
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error("Error loading products catalog:", error);
    } finally {
      setLoading(false);
    }
  };

  // Cart operations
  const handleAddToCart = (product) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.product.id === product.id);
      
      // Check stock limit
      if (existing) {
        if (existing.quantity >= product.stock) {
          alert(`Sorry, only ${product.stock} units are currently available.`);
          return prevCart;
        }
        return prevCart.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      } else {
        if (product.stock <= 0) {
          alert(`Sorry, this item is sold out.`);
          return prevCart;
        }
        return [...prevCart, { product, quantity: 1 }];
      }
    });
    
    // Auto slide cart open for feedback
    setIsCartOpen(true);
  };

  const handleUpdateQty = (prodId, newQty) => {
    setCart(prevCart => 
      prevCart.map(item => 
        item.product.id === prodId 
          ? { ...item, quantity: newQty } 
          : item
      )
    );
  };

  const handleRemoveCartItem = (prodId) => {
    setCart(prevCart => prevCart.filter(item => item.product.id !== prodId));
  };

  const handleOrderPlaced = (order) => {
    setLastOrder(order);
    setCart([]);
    setIsCartOpen(false);
    setCurrentView('confirmation');
    fetchProducts(); // Refresh products to reflect new stock counts
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Shared Header Navigation */}
      <header className="main-header">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <a href="#" className="logo-container" onClick={(e) => {
            e.preventDefault();
            setRole('buyer');
            setCurrentView('catalog');
            setCategory('All');
            setSearchQuery('');
          }}>
            <span className="logo-icon">🛍️</span>
            <span className="logo-text">ShopEZ</span>
          </a>
          
          {/* Buyer Search Input - only visible when viewing Catalog */}
          {role === 'buyer' && currentView === 'catalog' && (
            <div className="search-bar-container">
              <svg className="search-icon-svg" viewBox="0 0 24 24">
                <path d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" />
              </svg>
              <input
                type="text"
                className="search-input"
                placeholder="Search products, brands, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="nav-actions">
          {/* Buyer View - Cart Trigger */}
          {role === 'buyer' && (
            <div className="cart-btn-wrapper">
              <button className="btn btn-secondary btn-icon" onClick={() => setIsCartOpen(true)}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                  <path d="M17,18A2,2 0 0,0 19,20A2,2 0 0,0 17,22A2,2 0 0,0 15,20A2,2 0 0,0 17,18M7,18A2,2 0 0,0 9,20A2,2 0 0,0 7,22A2,2 0 0,0 5,20A2,2 0 0,0 7,18M7.2,14.63L7.17,14.75A0.25,0.25 0 0,0 7.42,15H19V17H7A2,2 0 0,1 5,15C5,14.65 5.07,14.31 5.24,14L6.6,11.59L3,4H1V2H4.27L5.21,4H20A1,1 0 0,1 21,5C21,5.17 20.95,5.34 20.88,5.5L17.64,11.36C17.29,12 16.58,12.5 15.77,12.5H8.1L7.2,14.63Z" />
                </svg>
              </button>
              {totalCartItems > 0 && (
                <span className="cart-badge">{totalCartItems}</span>
              )}
            </div>
          )}

          {/* Role Switcher */}
          <div className="mode-toggle">
            <button
              className={`mode-tab ${role === 'buyer' ? 'active' : ''}`}
              onClick={() => {
                setRole('buyer');
                setCurrentView('catalog');
              }}
            >
              Buyer Portal
            </button>
            <button
              className={`mode-tab ${role === 'seller' ? 'active' : ''}`}
              onClick={() => setRole('seller')}
            >
              Seller Dashboard
            </button>
          </div>

          {/* Dark / Light Theme Toggle */}
          <div className="mode-toggle">
            <button
              className={`mode-tab ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => setTheme('dark')}
            >
              🌙
            </button>
            <button
              className={`mode-tab ${theme === 'light' ? 'active' : ''}`}
              onClick={() => setTheme('light')}
            >
              ☀️
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="main-container">
        {loading && products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '6rem' }}>
            <span style={{ fontSize: '3rem' }}>🛍️</span>
            <p style={{ marginTop: '1.5rem', color: 'var(--text-muted)' }}>Initialising ShopEZ store engine...</p>
          </div>
        ) : (
          <>
            {/* Seller Portal */}
            {role === 'seller' && (
              <SellerDashboard 
                products={products} 
                onRefreshProducts={fetchProducts} 
              />
            )}

            {/* Buyer Portal */}
            {role === 'buyer' && (
              <>
                {currentView === 'catalog' && (
                  <ProductCatalog
                    products={products}
                    category={category}
                    setCategory={setCategory}
                    searchQuery={searchQuery}
                    onProductClick={(id) => {
                      setSelectedProductId(id);
                      setCurrentView('detail');
                    }}
                    onAddToCart={handleAddToCart}
                  />
                )}

                {currentView === 'detail' && (
                  <ProductDetail
                    productId={selectedProductId}
                    onBack={() => setCurrentView('catalog')}
                    onAddToCart={handleAddToCart}
                    products={products}
                    onRefreshProducts={fetchProducts}
                  />
                )}

                {currentView === 'confirmation' && lastOrder && (
                  <div className="confirmation-card">
                    <div className="check-animation">✓</div>
                    <h2 className="confirmation-title">Purchase Confirmed!</h2>
                    <p style={{ color: 'var(--text-muted)' }}>
                      Thank you for choosing ShopEZ. Your order is processed immediately.
                    </p>
                    
                    <div className="confirmation-details">
                      <div className="detail-line">
                        <span>Order Reference:</span>
                        <span style={{ fontFamily: 'monospace' }}>{lastOrder.id}</span>
                      </div>
                      <div className="detail-line">
                        <span>Recipient:</span>
                        <span>{lastOrder.customerName}</span>
                      </div>
                      <div className="detail-line">
                        <span>Paid Amount:</span>
                        <span style={{ color: 'var(--success)' }}>₹{lastOrder.total.toFixed(2)}</span>
                      </div>
                      <div className="detail-line">
                        <span>Delivery Destination:</span>
                        <span>{lastOrder.shippingAddress}</span>
                      </div>
                      <div className="detail-line" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
                        <span>Estimated Arrival:</span>
                        <span>3-5 Business Days</span>
                      </div>
                    </div>

                    <button 
                      className="btn btn-primary"
                      onClick={() => {
                        setCurrentView('catalog');
                        setLastOrder(null);
                      }}
                      style={{ padding: '0.75rem 2rem' }}
                    >
                      Continue Shopping
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Cart & Checkout Drawer Component */}
      <CartCheckout
        cart={cart}
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderPlaced={handleOrderPlaced}
      />

    </div>
  );
}
