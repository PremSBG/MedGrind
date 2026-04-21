import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_SUBJECTS } from '../config/constants';

export default function SetupProfilePage() {
  const { completeProfile, firebaseUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: firebaseUser?.displayName || '', collegeName: '', currentYear: '1' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await completeProfile(form);
      navigate('/questions');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save profile. Try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--bg-secondary)' }}>
      <div className="card w-full max-w-sm">
        <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Complete your profile</h1>
        <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Just a few details to get started</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-secondary)' }}>Full name</label>
            <input placeholder="Dr. / your name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-secondary)' }}>College / University</label>
            <input placeholder="AIIMS Delhi" value={form.collegeName} onChange={e => setForm(f => ({ ...f, collegeName: e.target.value }))} required />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-secondary)' }}>Current year (1–6)</label>
            <select value={form.currentYear} onChange={e => setForm(f => ({ ...f, currentYear: e.target.value }))}>
              {[1,2,3,4,5,6].map(y => <option key={y} value={y}>Year {y}</option>)}
            </select>
          </div>
          {error && <p className="text-sm" style={{ color: 'var(--wrong)' }}>{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-1">
            {loading ? 'Saving…' : 'Go to MedGrind →'}
          </button>
        </form>
      </div>
    </div>
  );
}
