import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';

export default function CommentSection({ questionId }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [total, setTotal] = useState(0);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchComments = async () => {
    try {
      const { data } = await apiClient.get(`/questions/${questionId}/comments`);
      setComments(data.comments);
      setTotal(data.total);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchComments(); }, [questionId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true); setError('');
    try {
      const { data } = await apiClient.post(`/questions/${questionId}/comments`, { text });
      setComments(prev => [...prev, data.comment]);
      setTotal(t => t + 1);
      setText('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post comment');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (commentId) => {
    try {
      await apiClient.delete(`/questions/${questionId}/comments/${commentId}`);
      setComments(prev => prev.filter(c => c._id !== commentId));
      setTotal(t => t - 1);
    } catch {}
  };

  return (
    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
      <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-secondary)' }}>
        Discussion ({total})
      </p>

      {loading ? (
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Loading…</p>
      ) : (
        <div className="flex flex-col gap-3 mb-4">
          {comments.length === 0 && (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No comments yet. Start the discussion!</p>
          )}
          {comments.map(c => (
            <div key={c._id} className="flex gap-2">
              <div className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent)', color: '#fff' }}>
                {c.author?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{c.author?.name}</span>
                  {c.author?.role === 'admin' && <span className="badge badge-admin text-xs">Admin</span>}
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm mt-0.5 leading-relaxed" style={{ color: 'var(--text-primary)' }}>{c.text}</p>
              </div>
              {(user?._id === c.author?._id || user?.role === 'admin') && (
                <button onClick={() => handleDelete(c._id)}
                  className="text-xs flex-shrink-0 opacity-50 hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--wrong)' }}>✕</button>
              )}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Add to the discussion…"
          maxLength={1000}
          className="flex-1 text-sm py-1.5"
          style={{ fontSize: '0.85rem' }}
        />
        <button type="submit" disabled={submitting || !text.trim()} className="btn-primary text-sm px-3 py-1.5">
          {submitting ? '…' : 'Post'}
        </button>
      </form>
      {error && <p className="text-xs mt-1" style={{ color: 'var(--wrong)' }}>{error}</p>}
    </div>
  );
}
