import { useState, useEffect } from 'react';
import apiClient from '../api/apiClient';
import LoadingSpinner from '../components/LoadingSpinner';
import { ALLOWED_SUBJECTS } from '../config/constants';

const TABS = ['Questions', 'Users', 'Scoring'];

export default function AdminPage() {
  const [tab, setTab] = useState('Questions');

  return (
    <div>
      <h1 className="text-xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Admin Panel</h1>
      <div className="flex gap-1 mb-6 p-1 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="flex-1 py-1.5 rounded-md text-sm font-medium transition-colors"
            style={{ background: tab === t ? 'var(--bg-card)' : 'transparent',
                     color: tab === t ? 'var(--accent)' : 'var(--text-secondary)',
                     border: tab === t ? '1px solid var(--border)' : 'none' }}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Questions' && <AdminQuestions />}
      {tab === 'Users' && <AdminUsers />}
      {tab === 'Scoring' && <AdminScoring />}
    </div>
  );
}

function AdminQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState({ subject: '', difficulty: '', hidden: '' });
  const [total, setTotal] = useState(0);

  const fetch = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.subject) params.subject = filter.subject;
      if (filter.difficulty) params.difficulty = filter.difficulty;
      if (filter.hidden) params.hidden = filter.hidden;
      const { data } = await apiClient.get('/admin/questions', { params });
      setQuestions(data.questions); setTotal(data.total);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [filter]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this question permanently?')) return;
    try { await apiClient.delete(`/admin/questions/${id}`); setQuestions(q => q.filter(x => x._id !== id)); } catch {}
  };

  const handleToggleHidden = async (id) => {
    try {
      const { data } = await apiClient.post(`/admin/questions/${id}/toggle-hidden`);
      setQuestions(qs => qs.map(q => q._id === id ? { ...q, isHidden: data.question.isHidden } : q));
    } catch {}
  };

  const handleSave = async (id, updates) => {
    try {
      const { data } = await apiClient.put(`/admin/questions/${id}`, updates);
      setQuestions(qs => qs.map(q => q._id === id ? data.question : q));
      setEditing(null);
    } catch (err) { alert(err.response?.data?.error || 'Save failed'); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        <select value={filter.subject} onChange={e => setFilter(f => ({...f, subject: e.target.value}))} className="text-sm py-1.5 px-2">
          <option value="">All subjects</option>
          {ALLOWED_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filter.difficulty} onChange={e => setFilter(f => ({...f, difficulty: e.target.value}))} className="text-sm py-1.5 px-2">
          <option value="">All difficulties</option>
          {['Easy','Medium','Hard'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={filter.hidden} onChange={e => setFilter(f => ({...f, hidden: e.target.value}))} className="text-sm py-1.5 px-2">
          <option value="">All visibility</option>
          <option value="false">Visible</option>
          <option value="true">Hidden</option>
        </select>
        <span className="ml-auto text-xs self-center" style={{ color: 'var(--text-secondary)' }}>{total} total</span>
      </div>

      <div className="flex flex-col gap-3">
        {questions.map(q => (
          <div key={q._id} className="card">
            {editing === q._id
              ? <EditForm question={q} onSave={u => handleSave(q._id, u)} onCancel={() => setEditing(null)} />
              : <>
                  <div className="flex gap-2 mb-2 flex-wrap">
                    <span className={`badge badge-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
                    <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{q.subject}</span>
                    {q.isHidden && <span className="badge" style={{ background: '#fee2e2', color: '#991b1b' }}>Hidden</span>}
                  </div>
                  <p className="text-sm mb-2 font-medium" style={{ color: 'var(--text-primary)' }}>{q.questionText}</p>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>
                    by {q.author?.name} · {q.totalAttempts} attempts · ✓{q.correctAttempts}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setEditing(q._id)} className="btn-ghost text-xs px-3 py-1">Edit</button>
                    <button onClick={() => handleToggleHidden(q._id)} className="btn-ghost text-xs px-3 py-1">
                      {q.isHidden ? 'Unhide' : 'Hide'}
                    </button>
                    <button onClick={() => handleDelete(q._id)}
                      className="text-xs px-3 py-1 rounded" style={{ color: 'var(--wrong)', border: '1px solid var(--wrong)' }}>
                      Delete
                    </button>
                  </div>
                </>
            }
          </div>
        ))}
      </div>
    </div>
  );
}

function EditForm({ question, onSave, onCancel }) {
  const [form, setForm] = useState({
    questionText: question.questionText,
    subject: question.subject,
    difficulty: question.difficulty,
    explanation: question.explanation || '',
    correctOptions: question.correctOptions.join(','),
  });
  return (
    <div className="flex flex-col gap-2">
      <textarea value={form.questionText} onChange={e => setForm(f => ({...f, questionText: e.target.value}))}
        className="text-sm" rows={3} />
      <div className="flex gap-2">
        <select value={form.subject} onChange={e => setForm(f => ({...f, subject: e.target.value}))} className="text-sm flex-1">
          {ALLOWED_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={form.difficulty} onChange={e => setForm(f => ({...f, difficulty: e.target.value}))} className="text-sm">
          {['Easy','Medium','Hard'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      <input value={form.correctOptions} onChange={e => setForm(f => ({...f, correctOptions: e.target.value}))}
        placeholder="Correct options (e.g. A,B)" className="text-sm" />
      <textarea value={form.explanation} onChange={e => setForm(f => ({...f, explanation: e.target.value}))}
        placeholder="Explanation (optional)" className="text-sm" rows={2} />
      <div className="flex gap-2">
        <button onClick={() => onSave({ ...form, correctOptions: form.correctOptions.split(',').map(s => s.trim().toUpperCase()) })}
          className="btn-primary text-sm px-4 py-1.5">Save</button>
        <button onClick={onCancel} className="btn-ghost text-sm px-4 py-1.5">Cancel</button>
      </div>
    </div>
  );
}

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    apiClient.get('/admin/users').then(({ data }) => { setUsers(data.users); setTotal(data.total); })
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleBlock = async (userId, reason, block) => {
    try {
      const endpoint = block ? `/admin/users/${userId}/block` : `/admin/users/${userId}/unblock`;
      const { data } = await apiClient.post(endpoint, { reason });
      setUsers(us => us.map(u => u._id === userId ? data.user : u));
    } catch (err) { alert(err.response?.data?.error || 'Action failed'); }
  };

  const handleRole = async (userId, role) => {
    try {
      const { data } = await apiClient.put(`/admin/users/${userId}/role`, { role });
      setUsers(us => us.map(u => u._id === userId ? data.user : u));
    } catch (err) { alert(err.response?.data?.error || 'Role change failed'); }
  };

  if (loading) return <LoadingSpinner />;
  return (
    <div>
      <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>{total} registered users</p>
      <div className="flex flex-col gap-3">
        {users.map(u => (
          <div key={u._id} className="card flex items-center gap-3 flex-wrap">
            <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm"
              style={{ background: 'var(--accent)', color: '#fff' }}>
              {u.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{u.email} · {u.collegeName} · Year {u.currentYear}</p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {u.points} pts · {u.questionsAdded} Q · {u.correctAnswers} correct
                {u.isBlocked && <span className="ml-2 text-red-500 font-medium">BLOCKED</span>}
              </p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <select value={u.role} onChange={e => handleRole(u._id, e.target.value)}
                className="text-xs py-1 px-2" style={{ width: '80px' }}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
              {u.isBlocked
                ? <button onClick={() => handleBlock(u._id, '', false)}
                    className="text-xs px-3 py-1 rounded" style={{ border: '1px solid var(--correct)', color: 'var(--correct)' }}>
                    Unblock
                  </button>
                : <button onClick={() => { const r = prompt('Block reason (optional):'); handleBlock(u._id, r || '', true); }}
                    className="text-xs px-3 py-1 rounded" style={{ border: '1px solid var(--wrong)', color: 'var(--wrong)' }}>
                    Block
                  </button>
              }
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminScoring() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiClient.get('/admin/score-config').then(({ data }) => setConfig(data.config))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await apiClient.put('/admin/score-config', { points: config.points, descriptions: config.descriptions });
      setConfig(data.config); setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) { alert(err.response?.data?.error || 'Save failed'); }
    finally { setSaving(false); }
  };

  if (loading || !config) return <LoadingSpinner />;

  return (
    <div>
      <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
        Adjust how many points each action is worth. Changes apply immediately to new actions.
      </p>
      <div className="flex flex-col gap-3">
        {Object.entries(config.points).map(([key, val]) => (
          <div key={key} className="card flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {key.replace(/_/g, ' ')}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {config.descriptions?.[key]}
              </p>
            </div>
            <input type="number" value={val}
              onChange={e => setConfig(c => ({ ...c, points: { ...c.points, [key]: parseInt(e.target.value) || 0 } }))}
              className="text-sm text-right font-mono"
              style={{ width: '70px', borderColor: val < 0 ? 'var(--wrong)' : val > 0 ? 'var(--correct)' : 'var(--border)' }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3 mt-5">
        <button onClick={handleSave} disabled={saving} className="btn-primary px-6">
          {saving ? 'Saving…' : saved ? '✓ Saved!' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
