import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, MessageSquare, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';
import type { Review } from '@shared/types';
import api from '../../services/api';
import Modal from '../../components/Modal';
import StarRating from '../../components/StarRating';

const AdminReviews = () => {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [viewingReview, setViewingReview] = useState<Review | null>(null);

  const fetchReviews = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      const res = await api.get('/reviews', { signal });
      setReviews(res.data.data || []);
      setError('');
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setError('Failed to load reviews');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchReviews(controller.signal);
    return () => controller.abort();
  }, [fetchReviews]);

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/reviews/admin/${id}`);
      setDeleteConfirmId(null);
      if (viewingReview?._id === id) setViewingReview(null);
      toast.success('Review deleted');
      await fetchReviews();
    } catch {
      toast.error('Failed to delete review');
    }
  };

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter && r.rating !== Number(ratingFilter)) return false;
      if (!q) return true;
      const prodName = typeof r.productId === 'object' && r.productId ? r.productId.productName : '';
      const userName = typeof r.userId === 'object' && r.userId ? r.userId.userName : '';
      return (
        prodName.toLowerCase().includes(q) ||
        userName.toLowerCase().includes(q) ||
        (r.reviewDetail || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, search, ratingFilter]);

  return (
    <div className="admin-reviews">
      <div className="admin-page-header">
        <div className="flex items-center gap-md">
          <button type="button" className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="admin-page-title">Reviews</h1>
            <p className="admin-page-sub">Moderate customer product feedback and star ratings.</p>
          </div>
        </div>

        <div className="admin-toolbar">
          <select
            aria-label="Filter reviews by rating"
            className="input"
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
          >
            <option value="">All Ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Star{n > 1 ? 's' : ''}
              </option>
            ))}
          </select>
          <input
            type="search"
            aria-label="Search reviews"
            className="input"
            placeholder="Search reviews..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="admin-alert-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-card flex flex-col gap-sm" aria-busy="true" aria-label="Loading reviews">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '48px' }} />
          ))}
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Reviewer</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReviews.map((review) => {
                const prodName =
                  typeof review.productId === 'object' && review.productId !== null
                    ? review.productId.productName
                    : String(review.productId || 'N/A');
                const reviewer =
                  typeof review.userId === 'object' && review.userId !== null ? review.userId : null;

                return (
                  <tr key={review._id}>
                    <td>
                      <span style={{ fontWeight: 600, display: 'block', maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {prodName}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{reviewer?.userName || 'Guest'}</div>
                      {reviewer?.userEmail && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)' }}>{reviewer.userEmail}</div>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-xs">
                        <StarRating rating={review.rating} size={14} />
                        <span className="tabular-nums" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                          {review.rating}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {review.reviewDetail || '—'}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', whiteSpace: 'nowrap' }}>
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="flex gap-xs">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          aria-label={`Read full review for ${prodName}`}
                          onClick={() => setViewingReview(review)}
                          title="Read full review"
                        >
                          <Eye size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn danger"
                          aria-label={`Delete review by ${reviewer?.userName || 'Guest'}`}
                          onClick={() => setDeleteConfirmId(review._id)}
                          title="Delete review"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredReviews.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    <MessageSquare size={36} style={{ margin: '0 auto 12px', opacity: 0.4 }} aria-hidden="true" />
                    <p>No reviews match your criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(viewingReview)}
        onClose={() => setViewingReview(null)}
        title="Review Details"
        maxWidth="460px"
      >
        {viewingReview && (
          <div className="flex flex-col gap-md">
            <div className="flex justify-between items-center">
              <StarRating rating={viewingReview.rating} size={18} />
              <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)' }}>
                {new Date(viewingReview.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div>
              <div className="label">Product</div>
              <p style={{ fontWeight: 600 }}>
                {typeof viewingReview.productId === 'object' && viewingReview.productId !== null
                  ? viewingReview.productId.productName
                  : 'N/A'}
              </p>
            </div>
            <div>
              <div className="label">Reviewer</div>
              <p>
                {typeof viewingReview.userId === 'object' && viewingReview.userId !== null
                  ? `${viewingReview.userId.userName}${viewingReview.userId.userEmail ? ` (${viewingReview.userId.userEmail})` : ''}`
                  : 'Guest'}
              </p>
            </div>
            <div>
              <div className="label">Comment</div>
              <p style={{ color: 'var(--color-gray-600)', lineHeight: 1.65 }}>
                {viewingReview.reviewDetail || 'No written comment.'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Review?"
        maxWidth="380px"
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--color-gray-600)', marginBottom: '22px' }}>
          This permanently removes this review and recalculates the product rating.
        </p>
        <div className="flex gap-sm">
          <button
            type="button"
            className="btn btn-danger flex-1"
            onClick={() => deleteConfirmId && void handleDelete(deleteConfirmId)}
          >
            Delete
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => setDeleteConfirmId(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminReviews;
