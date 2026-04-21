import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const themeIcon = { light: '☀️', dark: '🌙', sepia: '📜' };

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, cycleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}
      className="sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link to="/questions" className="font-bold text-lg" style={{ color: 'var(--accent)' }}>
          MedGrind
        </Link>

        <div className="flex items-center gap-1 flex-1 justify-center">
          <NavLink to="/questions">Feed</NavLink>
          <NavLink to="/questions/new">+ Add</NavLink>
          <NavLink to="/leaderboard">Ranks</NavLink>
          <NavLink to="/scores">Scoring</NavLink>
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={cycleTheme} title={`Theme: ${theme}`}
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            {themeIcon[theme]}
          </button>
          {user && (
            <Link to={`/profile/${user._id}`}
              className="flex items-center gap-2 text-sm font-medium"
              style={{ color: 'var(--text-secondary)' }}>
              {user.avatarUrl
                ? <img src={user.avatarUrl} className="w-7 h-7 rounded-full object-cover" alt="" />
                : <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'var(--accent)', color: '#fff' }}>
                    {user.name?.[0]?.toUpperCase()}
                  </span>}
              <span className="hidden sm:inline">{user.name}</span>
            </Link>
          )}
          <button onClick={handleLogout} className="btn-ghost text-sm px-3 py-1">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, children }) {
  return (
    <Link to={to} className="px-3 py-1 rounded-lg text-sm font-medium transition-colors"
      style={{ color: 'var(--text-secondary)' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      {children}
    </Link>
  );
}
