import { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import apiClient from '../api/apiClient';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);           // our DB user
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profileComplete, setProfileComplete] = useState(true);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  // On Firebase auth state change, sync with our DB
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const { data } = await apiClient.get('/auth/me');
        setUser(data.user);
        setProfileComplete(true);
      } catch (err) {
        if (err.response?.status === 401) {
          // Profile not set up yet
          setUser(null);
          setProfileComplete(false);
        } else {
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  const loginEmail = async (email, password) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const loginGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const registerEmail = async (email, password) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  // Complete profile after Firebase sign-in
  const completeProfile = async ({ name, collegeName, currentYear }) => {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Not authenticated');
    const { data } = await apiClient.post('/auth/register', {
      firebaseUid: fbUser.uid,
      name,
      email: fbUser.email,
      collegeName,
      currentYear,
      avatarUrl: fbUser.photoURL || '',
    });
    setUser(data.user);
    setProfileComplete(true);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setFirebaseUser(null);
  };

  const updateProfile = async (formData) => {
    const { data } = await apiClient.put('/users/profile', formData);
    setUser(data.user);
  };

  const refreshUser = async () => {
    try {
      const { data } = await apiClient.get('/auth/me');
      setUser(data.user);
    } catch {}
  };

  return (
    <AuthContext.Provider value={{
      user, firebaseUser, isAuthenticated, isAdmin, loading,
      profileComplete, loginEmail, loginGoogle, registerEmail,
      completeProfile, logout, updateProfile, refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
