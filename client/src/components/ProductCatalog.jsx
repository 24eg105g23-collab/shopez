import React, { useState } from 'react';

export default function ProductCatalog({ products, category, setCategory, searchQuery, onProductClick, onAddToCart }) {
  const [sortBy, setSortBy] = useState('featured');

  const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Books'];

  // Category & Search filter
  const filteredProducts = products.filter(p => {
    const matchesCategory = category === 'All' || p.category.toLowerCase() === category.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Sorting logic
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low') {
      return (a.price * (1 - a.discount / 100)) - (b.price * (1 - b.discount / 100));
    }
    if (sortBy === 'price-high') {
      return (b.price * (1 - b.discount / 100)) - (a.price * (1 - a.discount / 100));
    }
    if (sortBy === 'rating') {
      return b.rating - a.rating;
    }
    return 0; // featured/default
  });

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

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? '★' : '';
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    return '★'.repeat(fullStars) + halfStar + '☆'.repeat(emptyStars);
  };

  return (
    <div>
      {/* Category Navigation */}
      <div className="categories-container">
        {categories.map(cat => (
          <button
            key={cat}
            className={`category-pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog Header & Filters */}
      <div className="catalog-header">
        <h2 className="catalog-title">
          {category === 'All' ? 'Discover Products' : category} 
          <span style={{ fontSize: '1rem', color: 'var(--text-muted)', marginLeft: '10px', fontWeight: '500' }}>
            ({sortedProducts.length} items found)
          </span>
        </h2>
        <select 
          className="catalog-sort" 
          value={sortBy} 
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="featured">Sort by: Featured</option>
          <option value="price-low">Price: Low to High</option>
          <option value="price-high">Price: High to Low</option>
          <option value="rating">Customer Rating</option>
        </select>
      </div>

      {/* Products Grid */}
      {sortedProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <span style={{ fontSize: '3rem' }}>🔍</span>
          <p style={{ marginTop: '1rem', fontSize: '1.1rem' }}>No products match your search or filters.</p>
        </div>
      ) : (
        <div className="products-grid">
          {sortedProducts.map(p => {
            const finalPrice = (p.price * (1 - p.discount / 100)).toFixed(2);
            return (
              <article className="product-card" key={p.id}>
                {p.discount > 0 && (
                  <div className="discount-badge">-{p.discount}% OFF</div>
                )}
                {p.stock === 0 && (
                  <div className="stock-out-badge">Out of Stock</div>
                )}
                
                <div className="product-image-container" onClick={() => onProductClick(p.id)} style={{ cursor: 'pointer' }}>
                  <div className={`product-placeholder-art ${getArtClass(p.category)}`}>
                    {getCategoryEmoji(p.category)}
                  </div>
                </div>

                <div className="product-content">
                  <span className="product-category">{p.category}</span>
                  <h3 className="product-name" onClick={() => onProductClick(p.id)}>
                    {p.name}
                  </h3>
                  
                  <div className="rating-container">
                    <span className="stars">{renderStars(p.rating)}</span>
                    <span>{p.rating} ({p.reviews ? p.reviews.length : 0} reviews)</span>
                  </div>

                  <div className="product-footer">
                    <div className="price-box">
                      {p.discount > 0 && (
                        <span className="original-price">₹{p.price.toFixed(2)}</span>
                      )}
                      <span className="current-price">₹{finalPrice}</span>
                    </div>

                    <button 
                      className="btn btn-primary"
                      onClick={() => onAddToCart(p)}
                      disabled={p.stock === 0}
                      style={{ padding: '0.6rem 1rem', fontSize: '0.85rem' }}
                    >
                      {p.stock === 0 ? 'Sold Out' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
