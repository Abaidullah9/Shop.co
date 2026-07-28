import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Trash2, AlertTriangle, MessageSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const AdminReviews = () => {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reviews');
      setReviews(res.data.data || []);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/reviews/admin/${id}`);
      setDeleteConfirmId(null);
      toast.success('Review deleted');
      fetchReviews();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete review');
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={14} fill={i < rating ? '#f59e0b' : '#e5e7eb'} color={i < rating ? '#f59e0b' : '#e5e7eb'} />
    ));
  };

  return (
    <div className="admin-reviews" style={{ position: 'relative' }}>
      <div className="flex justify-between items-center" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex items-center gap-md">
          <button className="btn-back hide-desktop" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Review Moderation</h1>
        </div>
      </div>
      {error && <div style={{ padding: '16px', backgroundColor: '#fee2e2', color: '#ef4444', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" style={{ width: '40px', height: '40px', border: '3px solid #f3f3f3', borderTop: '3px solid var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>User</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {review.productId?.productName || review.productId || 'N/A'}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem' }}>
                      {review.userId?.userName || 'Guest'}
                    </div>
                    {review.userId?.userEmail && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)' }}>{review.userId.userEmail}</div>
                    )}
                  </td>
                  <td>
                    <div className="flex items-center gap-xs">
                      {renderStars(review.rating)}
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, marginLeft: '4px' }}>{review.rating}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.85rem', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {review.reviewDetail || '—'}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', whiteSpace: 'nowrap' }}>
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-outline"
                      style={{ padding: '8px', color: '#ef4444', borderColor: '#ef4444' }}
                      onClick={() => setDeleteConfirmId(review._id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--color-gray-500)' }}>
                    <MessageSquare size={48} style={{ margin: '0 auto 16px', color: '#d1d5db', display: 'block' }} />
                    <p>No reviews found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--color-white)', padding: '24px', borderRadius: '16px',
            width: '100%', maxWidth: '380px', margin: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={20} color="#dc2626" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Delete Review?</h3>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '24px' }}>
              This will permanently remove this review and its rating from the product.
            </p>
            <div className="flex gap-sm">
              <button className="btn btn-primary" style={{ flex: 1, background: '#dc2626' }} onClick={() => handleDelete(deleteConfirmId)}>Delete</button>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeleteConfirmId(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReviews;
