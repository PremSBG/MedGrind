import { useState, useEffect } from 'react';
import apiClient from '../api/apiClient';
import LoadingSpinner from '../components/LoadingSpinner';

const ICONS = {
  CORRECT_ANSWER: '✓', ADD_QUESTION: '📝', QUESTION_LIKED: '👍', LIKE_REMOVED: '👍',
  QUESTION_APPROVED: '✓✓', APPROVAL_REMOVED: '✓✓', QUESTION_DOWNVOTED: '👎',
  DOWNVOTE_REMOVED: '👎', QUESTION_AUTO_HIDDEN: '🚫', CHALLENGE_ACCEPTED: '⚡', DAILY_STREAK: '🔥',
};

export default function ScorePage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/scores').then(({ data }) => setConfig(data.config)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!config) return <p className="text-center py-10" style={{ color: 'var(--text-secondary)' }}>Could not load scoring info.</p>;

  const grouped = {
    Earning: Object.entries(config.points).filter(([, v]) => v > 0),
    Deductions: Object.entries(config.points).filter(([, v]) => v < 0),
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>How scoring works</h1>
      <p className="mb-6 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        MedGrind uses a point system to reward quality contributions and consistent study habits.
        Points are updated live and affect your leaderboard ranking.
      </p>

      {Object.entries(grouped).map(([groupName, entries]) => (
        <div key={groupName} className="mb-6">
          <h2 className="font-semibold mb-3 text-sm uppercase tracking-wide"
            style={{ color: groupName === 'Earning' ? 'var(--correct)' : 'var(--wrong)' }}>
            {groupName}
          </h2>
          <div className="flex flex-col gap-2">
            {entries.map(([key, pts]) => (
              <div key={key} className="card flex items-center gap-3">
                <span className="text-lg w-7 text-center flex-shrink-0">{ICONS[key] || '•'}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {key.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase())}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {config.descriptions?.[key]}
                  </p>
                </div>
                <span className="font-bold text-sm flex-shrink-0"
                  style={{ color: pts > 0 ? 'var(--correct)' : 'var(--wrong)' }}>
                  {pts > 0 ? '+' : ''}{pts}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="card mt-4" style={{ background: 'var(--bg-secondary)' }}>
        <h3 className="font-semibold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>Notes</h3>
        <ul className="text-xs space-y-1.5 list-disc list-inside" style={{ color: 'var(--text-secondary)' }}>
          <li>Points never go below 0</li>
          <li>Daily streak resets if you miss a day</li>
          <li>Self-voting is not allowed</li>
          <li>Admins may adjust point values at any time</li>
          <li>Blocked users cannot earn points</li>
        </ul>
      </div>
    </div>
  );
}
