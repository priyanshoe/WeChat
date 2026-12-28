import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService.js';
import { userService } from '../services/userService.js';
import { connectSocket, disconnectSocket } from '../services/socketService.js';
import { getApiErrorMessage } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const currentUser = await authService.getCurrentUser();
        if (isMounted) {
          setUser(currentUser || null);
          if (currentUser) {
            connectSocket();
          }
        }
      } catch {
        if (isMounted) {
          setUser(null);
          disconnectSocket();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const loggedInUser = await authService.login(credentials);
      setUser(loggedInUser);
      connectSocket();
      return loggedInUser;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to log in.'));
    }
  }, []);

  const signup = useCallback(async (userData) => {
    try {
      const createdUser = await authService.signup(userData);
      setUser(createdUser);
      connectSocket();
      return createdUser;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create account.'));
    }
  }, []);

  const updateProfile = useCallback(async (profileData) => {
    try {
      const updatedUser = await userService.updateProfile(profileData);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update profile.'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
      disconnectSocket();
      setUser(null);
    } catch (error) {
      if (error?.response?.status === 401) {
        disconnectSocket();
        setUser(null);
        return;
      }
      throw new Error(getApiErrorMessage(error, 'Failed to log out.'));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
