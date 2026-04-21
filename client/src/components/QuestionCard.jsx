import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import CommentSection from './CommentSection';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export default function QuestionCard({ question: initial }) {
  const { user } = useAuth();
  const [q, setQ] = useState(initial);
  const [selected, setSelected] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [showComments, setShowComments] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [error, setError] = useState('');

  const alreadyAnswered = q.userAnswered;
  const isMultiple = q.questionType === 'multiple';

  const toggleOption = (key) => {
    if (submitted || alreadyAnswered) return;
    if (isMultiple) {
      setSelected(s => s.includes(key) ? s.filter(k => k !== key) : [...s, key]);
    } else {
      setSelected([key]);
    }
  };

  const handleSubmit = async () => {
    if (!selected.length) return;
    try {
      const { data } = await apiClient.post(`/questions/${q._id}/answer`, { selectedOptions: selected });
      setResult(data);
      setSubmitted(true);
      setQ(prev => ({ ...prev, totalAttempts: prev.totalAttempts + 1, correctAttempts: data.isCorrect ? prev.correctAttempts + 1 : prev.correctAttempts }));
    } catch (err) {
      setError(err.response?.data?.error || 'Submission failed');
    }
  };

  const handleVote = async (type) => {
    try {
      const { data } = await apiClient.post(`/questions/${q._id}/${type}`);
      setQ(prev => ({ ...prev, ...data.question }));
    } catch {}
  };

  const getOptionClass = (key) => {
    if (!submitted && !alreadyAnswered) return selected.includes(key) ? 'option-btn selected' : 'option-btn';
    const isCorrect = q.correctOptions.includes(key);
    const wasSelected = selected.includes(key);
    if (isCorrect) return 'option-btn correct';
    if (wasSelected && !isCorrect) return 'option-btn wrong';
    return 'option-btn';
  };

  const accuracy = q.totalAttempts > 0 ? Math.round((q.correctAttempts / q.totalAttempts) * 100) : null;

  return (
    <div className="card mb-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex flex-wrap gap-2">
          <span className={`badge badge-${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
          <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{q.subject}</span>
          {q.questionType === 'multiple' && (
            <span className="badge" style={{ background: '#dbeafe', color: '#1e40af' }}>Multi-select</span>
          )}
        </div>
        {accuracy !== null && (
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {accuracy}% accuracy ({q.totalAttempts} attempts)
          </span>
        )}
      </div>

      {/* Question Text */}
      <p className="font-medium mb-4 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
        {q.questionText}
      </p>

      {/* Options */}
      <div className="flex flex-col gap-2 mb-4">
        {OPTION_KEYS.map(key => (
          <button key={key} className={getOptionClass(key)}
            onClick={() => toggleOption(key)}
            disabled={submitted || alreadyAnswered}>
            <span className="font-semibold mr-2">{key}.</span>{q.options[key]}
          </button>
        ))}
      </div>

      {/* Result message */}
      {(submitted || alreadyAnswered) && result && (
        <div className="rounded-lg p-3 mb-3 text-sm font-medium"
          style={{ background: result.isCorrect ? 'color-mix(in srgb, var(--correct) 12%, transparent)' : 'color-mix(in srgb, var(--wrong) 12%, transparent)',
                   color: result.isCorrect ? 'var(--correct)' : 'var(--wrong)' }}>
          {result.isCorrect ? '✓ Correct! +10 points' : `✗ Incorrect. Correct: ${q.correctOptions.join(', ')}`}
        </div>
      )}
      {alreadyAnswered && !result && (
        <div className="text-xs mb-3 p-2 rounded" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
          Already answered · Correct answer: {q.correctOptions.join(', ')}
        </div>
      )}

      {/* Explanation */}
      {(submitted || alreadyAnswered) && q.explanation && (
        <div className="mb-3">
          <button onClick={() => setShowExplanation(v => !v)}
            className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            {showExplanation ? '▲ Hide' : '▼ Show'} explanation
          </button>
          {showExplanation && (
            <p className="mt-2 text-sm leading-relaxed p-3 rounded-lg"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
              {q.explanation}
            </p>
          )}
        </div>
      )}

      {/* Submit */}
      {!submitted && !alreadyAnswered && (
        <button onClick={handleSubmit} disabled={!selected.length} className="btn-primary text-sm mb-3">
          Submit Answer
        </button>
      )}
      {error && <p className="text-xs mb-2" style={{ color: 'var(--wrong)' }}>{error}</p>}

      {/* Footer actions */}
      <div className="flex items-center gap-3 pt-3 flex-wrap" style={{ borderTop: '1px solid var(--border)' }}>
        <VoteBtn icon="👍" count={q.likeCount} onClick={() => handleVote('like')} />
        <VoteBtn icon="👎" count={q.downvoteCount} onClick={() => handleVote('downvote')} />
        <VoteBtn icon="✓" count={q.approvalCount} onClick={() => handleVote('approve')} label="Approve" />

        <button onClick={() => setShowComments(v => !v)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded"
          style={{ color: 'var(--text-secondary)', background: showComments ? 'var(--bg-secondary)' : 'transparent' }}>
          💬 Discussion
        </button>

        <span className="ml-auto text-xs" style={{ color: 'var(--text-secondary)' }}>
          by {q.author?.name || 'Unknown'}
        </span>
      </div>

      {/* Comment Section */}
      {showComments && <CommentSection questionId={q._id} />}
    </div>
  );
}

function VoteBtn({ icon, count, onClick, label }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors"
      style={{ color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      {icon} {count} {label}
    </button>
  );
}
