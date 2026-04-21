import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SetupProfilePage from './pages/SetupProfilePage';
import QuestionFeedPage from './pages/QuestionFeedPage';
import CreateQuestionPage from './pages/CreateQuestionPage';
import ChallengedQuestionsPage from './pages/ChallengedQuestionsPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import LeaderboardPage from './pages/LeaderboardPage';
import ScorePage from './pages/ScorePage';
import AdminPage from './pages/AdminPage';

function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-6">{children}</main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/setup-profile" element={<SetupProfilePage />} />

            {/* Protected */}
            <Route path="/questions" element={<ProtectedRoute><AppLayout><QuestionFeedPage /></AppLayout></ProtectedRoute>} />
            <Route path="/questions/new" element={<ProtectedRoute><AppLayout><CreateQuestionPage /></AppLayout></ProtectedRoute>} />
            <Route path="/questions/challenged" element={<ProtectedRoute><AppLayout><ChallengedQuestionsPage /></AppLayout></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute><AppLayout><ProfilePage /></AppLayout></ProtectedRoute>} />
            <Route path="/profile/edit" element={<ProtectedRoute><AppLayout><EditProfilePage /></AppLayout></ProtectedRoute>} />
            <Route path="/leaderboard" element={<ProtectedRoute><AppLayout><LeaderboardPage /></AppLayout></ProtectedRoute>} />
            <Route path="/scores" element={<ProtectedRoute><AppLayout><ScorePage /></AppLayout></ProtectedRoute>} />

            {/* Admin only */}
            <Route path="/admin" element={<ProtectedRoute adminOnly><AppLayout><AdminPage /></AppLayout></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
