import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';
import QuestionCard from '../components/QuestionCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { ALLOWED_SUBJECTS } from '../config/constants';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const SORTS = [{ value: 'newest', label: 'Newest' }, { value: 'oldest', label: 'Oldest' },
               { value: 'mostLiked', label: 'Most Liked' }, { value: 'mostAttempted', label: 'Most Attempted' }];
const PAGE_SIZE = 8;

export default function QuestionFeedPage() {
  const [questions, setQuestions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchQuestions = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = { page, limit: PAGE_SIZE, sortBy };
      if (subject) params.subject = subject;
      if (difficulty) params.difficulty = difficulty;
      const { data } = await apiClient.get('/questions', { params });
      setQuestions(data.questions);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load questions.');
    } finally { setLoading(false); }
  }, [page, subject, difficulty, sortBy]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  const resetFilters = () => { setSubject(''); setDifficulty(''); setSortBy('newest'); setPage(1); };
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const SelectFilter = ({ value, onChange, options, placeholder }) => (
    <select value={value} onChange={e => { onChange(e.target.value); setPage(1); }}
      className="text-sm py-1.5 px-2" style={{ minWidth: '120px' }}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  );

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 mb-5 items-center">
        <SelectFilter value={subject} onChange={setSubject} options={ALLOWED_SUBJECTS} placeholder="All subjects" />
        <SelectFilter value={difficulty} onChange={setDifficulty} options={DIFFICULTIES} placeholder="All difficulties" />
        <SelectFilter value={sortBy} onChange={setSortBy} options={SORTS} placeholder="Sort" />
        {(subject || difficulty) && (
          <button onClick={resetFilters} className="text-xs btn-ghost px-3 py-1.5">Clear filters</button>
        )}
        <span className="ml-auto text-xs" style={{ color: 'var(--text-secondary)' }}>
          {total} question{total !== 1 ? 's' : ''}
        </span>
      </div>

      {error && <p className="text-sm mb-4 p-3 rounded-lg" style={{ background: 'color-mix(in srgb, var(--wrong) 10%, transparent)', color: 'var(--wrong)' }}>{error}</p>}

      {loading ? <LoadingSpinner /> : (
        <>
          {questions.length === 0 ? (
            <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>
              <p className="text-4xl mb-3">🩺</p>
              <p className="font-medium">No questions found</p>
              <p className="text-sm mt-1">Try clearing filters or add a new question</p>
            </div>
          ) : (
            questions.map(q => <QuestionCard key={q._id} question={q} />)
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-ghost text-sm px-4">← Prev</button>
              <span className="flex items-center text-sm px-3" style={{ color: 'var(--text-secondary)' }}>
                {page} / {totalPages}
              </span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-ghost text-sm px-4">Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
