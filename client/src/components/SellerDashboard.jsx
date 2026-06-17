import React, { useState, useEffect } from 'react';

export default function SellerDashboard({ products, onRefreshProducts }) {
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals / forms state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Product Form State
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Electronics');
  const [formPrice, setFormPrice] = useState('');
  const [formDiscount, setFormDiscount] = useState('0');
  const [formStock, setFormStock] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImage, setFormImage] = useState('default');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [products]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, ordersRes] = await Promise.all([
        fetch('/api/analytics'),
        fetch('/api/orders')
      ]);

      if (analyticsRes.ok && ordersRes.ok) {
        const analyticsData = await analyticsRes.json();
        const ordersData = await ordersRes.json();
        setAnalytics(analyticsData);
        setOrders(ordersData);
      }
    } catch (error) {
      console.error("Error fetching dashboard details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        // Refetch analytics & orders
        await fetchDashboardData();
      }
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  const handleDeleteProduct = async (prodId) => {
    if (!window.confirm("Are you sure you want to delete this product from the inventory?")) return;
    try {
      const response = await fetch(`/api/products/${prodId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        await onRefreshProducts();
      }
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  };

  const handleOpenEditModal = (prod) => {
    setFormId(prod.id);
    setFormName(prod.name);
    setFormCategory(prod.category);
    setFormPrice(prod.price);
    setFormDiscount(prod.discount);
    setFormStock(prod.stock);
    setFormDescription(prod.description || '');
    setFormImage(prod.image || 'default');
    setFormError('');
    setIsEditModalOpen(true);
  };

  const handleOpenAddModal = () => {
    setFormId('');
    setFormName('');
    setFormCategory('Electronics');
    setFormPrice('');
    setFormDiscount('0');
    setFormStock('');
    setFormDescription('');
    setFormImage('default');
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!formName || !formPrice || formStock === '') {
      setFormError('Name, price and stock are required fields.');
      return;
    }
    setFormError('');
    setSubmitting(true);

    const payload = {
      name: formName,
      category: formCategory,
      price: parseFloat(formPrice),
      discount: parseInt(formDiscount) || 0,
      stock: parseInt(formStock) || 0,
      description: formDescription,
      image: formImage
    };

    try {
      let url = '/api/products';
      let method = 'POST';

      if (formId) {
        url = `/api/products/${formId}`;
        method = 'PUT';
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Failed to save product');
      }

      // Close modal & reload
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      await onRefreshProducts();
    } catch (error) {
      setFormError(error.message || 'An error occurred while saving.');
    } finally {
      setSubmitting(false);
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

  if (loading && !analytics) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem' }}>
        <span style={{ fontSize: '2rem' }}>📊</span>
        <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Loading analytics engine...</p>
      </div>
    );
  }

  // Set up SVG dimensions for Line Chart
  const svgWidth = 500;
  const svgHeight = 150;
  const padding = 20;
  const chartWidth = svgWidth - padding * 2;
  const chartHeight = svgHeight - padding * 2;

  let pointsPath = "";
  let areaPath = "";
  let chartDates = [];
  
  if (analytics && analytics.salesByDay && analytics.salesByDay.length > 0) {
    const sales = analytics.salesByDay;
    const maxVal = Math.max(...sales.map(s => s.amount), 50); // Min max value to scale nicely
    
    // Generate coordinate pairs
    const coordinates = sales.map((s, idx) => {
      const x = padding + (idx / Math.max(1, sales.length - 1)) * chartWidth;
      const y = padding + chartHeight - (s.amount / maxVal) * chartHeight;
      return { x, y, amount: s.amount, date: s.date };
    });

    chartDates = coordinates;
    pointsPath = coordinates.map(c => `${c.x},${c.y}`).join(" ");
    
    if (coordinates.length > 0) {
      const firstX = coordinates[0].x;
      const lastX = coordinates[coordinates.length - 1].x;
      const bottomY = padding + chartHeight;
      areaPath = `${firstX},${bottomY} ${pointsPath} ${lastX},${bottomY}`;
    }
  }

  // Calculate top category sales percentages
  const maxCategorySales = analytics ? Math.max(...analytics.categorySales.map(c => c.amount), 1) : 1;

  return (
    <div className="seller-grid">
      
      {/* Top Cards Row */}
      <div className="analytics-cards-row">
        <div className="analytics-card">
          <div className="analytics-info">
            <span className="analytics-label">Gross Revenue</span>
            <span className="analytics-val">₹{analytics?.totalSales.toFixed(2) || "0.00"}</span>
          </div>
          <div className="analytics-icon-box analytics-blue">💰</div>
        </div>

        <div className="analytics-card">
          <div className="analytics-info">
            <span className="analytics-label">Total Orders</span>
            <span className="analytics-val">{analytics?.totalOrders || 0}</span>
          </div>
          <div className="analytics-icon-box analytics-green">📦</div>
        </div>

        <div className="analytics-card">
          <div className="analytics-info">
            <span className="analytics-label">Avg. Order Value</span>
            <span className="analytics-val">₹{analytics?.averageOrderValue.toFixed(2) || "0.00"}</span>
          </div>
          <div className="analytics-icon-box analytics-cyan">📈</div>
        </div>

        <div className="analytics-card">
          <div className="analytics-info">
            <span className="analytics-label">Restock Flags</span>
            <span className="analytics-val" style={{ color: analytics?.lowStockCount > 0 ? 'var(--warning)' : 'inherit' }}>
              {analytics?.lowStockCount || 0}
            </span>
          </div>
          <div className="analytics-icon-box analytics-yellow">⚠️</div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="charts-grid-row">
        {/* Line Chart */}
        <div className="chart-card">
          <h3 className="chart-title">Revenue Flow (Daily Sales)</h3>
          {(!analytics || !analytics.salesByDay || analytics.salesByDay.length === 0) ? (
            <div style={{ height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No sales recorded yet. Data will populate after checkout orders.
            </div>
          ) : (
            <div>
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', overflow: 'visible' }}>
                <defs>
                  <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                
                {/* Horizontal Grid lines */}
                <line x1={padding} y1={padding} x2={svgWidth - padding} y2={padding} stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4 4" />
                <line x1={padding} y1={padding + chartHeight / 2} x2={svgWidth - padding} y2={padding + chartHeight / 2} stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4 4" />
                <line x1={padding} y1={padding + chartHeight} x2={svgWidth - padding} y2={padding + chartHeight} stroke="var(--border-color)" strokeWidth="1" />
                
                {/* Gradient area */}
                {areaPath && <polygon points={areaPath} fill="url(#chart-area-grad)" />}
                
                {/* Path line */}
                {pointsPath && <polyline points={pointsPath} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                
                {/* Hotspot Dots */}
                {chartDates.map((dot, index) => (
                  <g key={index}>
                    <circle cx={dot.x} cy={dot.y} r="5" fill="var(--bg-card)" stroke="var(--primary)" strokeWidth="2" style={{ cursor: 'pointer' }} />
                    <title>{`${dot.date}: ₹${dot.amount.toFixed(2)}`}</title>
                  </g>
                ))}
              </svg>
              
              <div className="chart-x-labels">
                <span>{analytics.salesByDay[0]?.date}</span>
                <span>{analytics.salesByDay[analytics.salesByDay.length - 1]?.date}</span>
              </div>
            </div>
          )}
        </div>

        {/* Category Sales distribution */}
        <div className="chart-card">
          <h3 className="chart-title">Revenue by Department</h3>
          {(!analytics || !analytics.categorySales || analytics.categorySales.length === 0) ? (
            <div style={{ height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No category metrics. Purchase records empty.
            </div>
          ) : (
            <div className="category-bars-list">
              {analytics.categorySales.map((c) => {
                const percent = (c.amount / maxCategorySales) * 100;
                return (
                  <div className="category-bar-item" key={c.category}>
                    <div className="category-label-row">
                      <span>{c.category}</span>
                      <span style={{ fontWeight: '600' }}>₹{c.amount.toFixed(2)}</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Inventory Control Table */}
      <div className="dashboard-table-card">
        <div className="table-header-action">
          <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600', fontSize: '1.25rem' }}>Product Catalog Inventory</h3>
          <button className="btn btn-primary" onClick={handleOpenAddModal}>
            <span>+</span> Add New Product
          </button>
        </div>

        <div className="table-scroll">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Product Name</th>
                <th>Department</th>
                <th>Price</th>
                <th>Discount</th>
                <th>In-Stock</th>
                <th>Rating</th>
                <th>Controls</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className={`table-img ${getArtClass(p.category)}`}>
                      {getCategoryEmoji(p.category)}
                    </div>
                  </td>
                  <td style={{ fontWeight: '600' }}>{p.name}</td>
                  <td><span className="category-pill" style={{ padding: '4px 10px', fontSize: '0.8rem', cursor: 'default' }}>{p.category}</span></td>
                  <td>₹{p.price.toFixed(2)}</td>
                  <td>{p.discount > 0 ? `${p.discount}%` : '-'}</td>
                  <td>
                    <span style={{ 
                      fontWeight: '600', 
                      color: p.stock === 0 ? 'var(--danger)' : p.stock <= 5 ? 'var(--warning)' : 'var(--success)' 
                    }}>
                      {p.stock} units
                    </span>
                  </td>
                  <td>★ {p.rating}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleOpenEditModal(p)}>
                        Edit
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--danger)' }} onClick={() => handleDeleteProduct(p.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Orders Management Table */}
      <div className="dashboard-table-card">
        <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600', fontSize: '1.25rem', marginBottom: '1.5rem' }}>
          Customer Purchase Orders
        </h3>

        {orders.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No purchase records found.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Delivery Address</th>
                  <th>Amount</th>
                  <th>Items Purchased</th>
                  <th>Status</th>
                  <th>Change Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{order.id}</td>
                    <td>{order.date}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '600' }}>{order.customerName}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{order.customerEmail}</span>
                      </div>
                    </td>
                    <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={order.shippingAddress}>
                      {order.shippingAddress}
                    </td>
                    <td style={{ fontWeight: '600', color: 'var(--success)' }}>₹{order.total.toFixed(2)}</td>
                    <td>{order.items.reduce((s,i)=>s+i.quantity,0)} items</td>
                    <td>
                      <span className={`badge-status status-${order.status.toLowerCase()}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <select
                        className="catalog-sort"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', background: 'var(--bg-surface)' }}
                        value={order.status}
                        onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="modal-overlay" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600', marginBottom: '1.5rem' }}>
              {formId ? 'Update Inventory Item' : 'Add New Inventory Item'}
            </h3>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. EZ-Fit Smart Watch"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-input"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Home">Home</option>
                    <option value="Books">Books</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Graphic Icon</label>
                  <select 
                    className="form-input"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                  >
                    <option value="default">Default Box (📦)</option>
                    <option value="headphones">Headphones (🎧)</option>
                    <option value="projector">Projector (📹)</option>
                    <option value="backpack">Backpack (🎒)</option>
                    <option value="windbreaker">Windbreaker (🧥)</option>
                    <option value="pillow">Pillow (🛋️)</option>
                    <option value="lamp">Lamp (💡)</option>
                    <option value="book">Book (📚)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Price (₹ INR)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    className="form-input" 
                    required 
                    placeholder="99.99"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount (%)</label>
                  <input 
                    type="number" 
                    min="0"
                    max="99"
                    className="form-input" 
                    placeholder="10"
                    value={formDiscount}
                    onChange={(e) => setFormDiscount(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Initial Stock Count</label>
                <input 
                  type="number" 
                  min="0"
                  className="form-input" 
                  required 
                  placeholder="20"
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Item Description</label>
                <textarea 
                  className="form-input" 
                  rows="3" 
                  placeholder="Describe your product's key features"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                ></textarea>
              </div>

              {formError && (
                <p style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{formError}</p>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ flex: 1 }}
                  onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ flex: 1 }}
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
