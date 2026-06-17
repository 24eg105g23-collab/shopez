import React, { useState } from 'react';

export default function ProductDetail({ productId, onBack, onAddToCart, products, onRefreshProducts }) {
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const product = products.find(p => p.id === productId);

  if (!product) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <h2>Product not found</h2>
        <button className="btn btn-secondary" onClick={onBack}>Back to catalog</button>
      </div>
    );
  }

  const finalPrice = (product.price * (1 - product.discount / 100)).toFixed(2);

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

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewName || !reviewComment) {
      setSubmitError('Name and Comment are required fields.');
      return;
    }
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user: reviewName,
          rating: reviewRating,
          comment: reviewComment
        })
      });

      if (!response.ok) {
        throw new Error('Failed to submit review');
      }

      // Success! Clear input fields
      setReviewName('');
      setReviewRating(5);
      setReviewComment('');
      
      // Callback to app to refetch products
      if (onRefreshProducts) {
        await onRefreshProducts();
      }
    } catch (err) {
      setSubmitError(err.message || 'Error submitting review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <button className="back-link" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          <path d="M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z" />
        </svg>
        Back to catalog
      </button>

      <div className="detail-grid">
        {/* Showcase Image */}
        <div className="detail-img-showcase">
          <div className={`detail-img-art ${getArtClass(product.category)}`}>
            {getCategoryEmoji(product.category)}
          </div>
        </div>

        {/* Detailed Info */}
        <div className="detail-info">
          <span className="detail-category">{product.category}</span>
          <h1 className="detail-title">{product.name}</h1>
          
          <div className="rating-container" style={{ fontSize: '1.05rem', marginBottom: '1.5rem' }}>
            <span className="stars" style={{ fontSize: '1.3rem' }}>{renderStars(product.rating)}</span>
            <span>{product.rating} ({product.reviews ? product.reviews.length : 0} verified customer reviews)</span>
          </div>

          <div className="detail-pricing">
            <span className="detail-price">₹{finalPrice}</span>
            {product.discount > 0 && (
              <>
                <span className="detail-orig-price">₹{product.price.toFixed(2)}</span>
                <span className="discount-badge" style={{ position: 'static', margin: '0' }}>
                  -{product.discount}% OFF
                </span>
              </>
            )}
          </div>

          <p className="detail-desc">{product.description}</p>

          <div className="detail-meta-list">
            <div className="meta-item">
              <span className="meta-label">Stock Status</span>
              <span className={`meta-value ${
                product.stock === 0 ? 'stock-out' : product.stock <= 5 ? 'stock-low' : 'stock-ok'
              }`}>
                {product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} items left!` : 'In Stock'}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Shipping Info</span>
              <span className="meta-value" style={{ color: 'var(--success)' }}>Free standard delivery</span>
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => onAddToCart(product)}
            disabled={product.stock === 0}
            style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
          >
            {product.stock === 0 ? 'Currently Out of Stock' : 'Add to Shopping Cart'}
          </button>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="reviews-section">
        <h2 className="catalog-title" style={{ marginBottom: '2rem' }}>Customer Feedback</h2>
        
        <div className="reviews-grid">
          {/* Review form */}
          <div className="review-composer">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600' }}>Share Your Experience</h3>
            
            <form className="review-form" onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label className="form-label">Your Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter your name"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Rating</label>
                <div className="rating-select">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`star-input ${star <= reviewRating ? 'active' : ''}`}
                      onClick={() => setReviewRating(star)}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Review Comment</label>
                <textarea
                  className="form-textarea"
                  rows="4"
                  placeholder="What did you think of the product?"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                ></textarea>
              </div>

              {submitError && (
                <p style={{ color: 'var(--danger)', fontSize: '0.9rem' }}>{submitError}</p>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          {/* Reviews list */}
          <div className="reviews-list-container">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontWeight: '600' }}>
              Reviews ({product.reviews ? product.reviews.length : 0})
            </h3>

            {(!product.reviews || product.reviews.length === 0) ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No reviews yet. Be the first to share your thoughts!
              </div>
            ) : (
              product.reviews.map((rev) => (
                <div className="review-card" key={rev.id || Math.random()}>
                  <div className="review-header">
                    <div className="review-user-info">
                      <div className="user-avatar-initial">
                        {rev.user ? rev.user.charAt(0).toUpperCase() : 'A'}
                      </div>
                      <div>
                        <div className="review-author">{rev.user}</div>
                        <div className="review-date">{rev.date}</div>
                      </div>
                    </div>
                    <div className="stars" style={{ fontSize: '1.1rem' }}>
                      {renderStars(rev.rating)}
                    </div>
                  </div>
                  <p className="review-comment">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
