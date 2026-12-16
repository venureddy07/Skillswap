import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { IS_DEMO_MODE } from '../config/demo';
import { resetDemoData } from '../demo/demoStore';
import { AuthUser, LoginPayload, RegisterPayload } from '../types';
import { clearStoredToken, setStoredToken, setUnauthorizedHandler } from '../services/api';
import {
  fetchCurrentUser,
  hasStoredSession,
  loginDemoPersona,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/auth.service';

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  wasLoggedOut: boolean;
  sessionRevision: number;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  loginDemo: (userId: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  rotateSessionToken: (token: string) => void;
  resetDemo: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [wasLoggedOut, setWasLoggedOut] = useState<boolean>(false);
  const [sessionRevision, setSessionRevision] = useState<number>(0);

  const handleUnauthorized = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [handleUnauthorized]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    if (!hasStoredSession()) {
      setUser(null);
      return null;
    }

    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch {
      clearStoredToken();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!hasStoredSession()) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        clearStoredToken();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const loggedInUser = await loginUser(payload);
    setWasLoggedOut(false);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const loginDemo = useCallback(async (userId: string): Promise<AuthUser> => {
    const demoUser = await loginDemoPersona(userId);
    setWasLoggedOut(false);
    setUser(demoUser);
    setSessionRevision((prev) => prev + 1);
    return demoUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const registeredUser = await registerUser(payload);
    setWasLoggedOut(false);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutUser();
    } finally {
      setWasLoggedOut(true);
      setUser(null);
    }
  }, []);

  const rotateSessionToken = useCallback((token: string): void => {
    setStoredToken(token);
    setSessionRevision((prev) => prev + 1);
  }, []);

  const resetDemo = useCallback(async (): Promise<void> => {
    if (!IS_DEMO_MODE) return;
    resetDemoData();
    const currentUser = await fetchCurrentUser();
    setWasLoggedOut(false);
    setUser(currentUser);
    setSessionRevision((prev) => prev + 1);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      wasLoggedOut,
      sessionRevision,
      login,
      loginDemo,
      register,
      logout,
      refreshUser,
      rotateSessionToken,
      resetDemo,
    }),
    [
      user,
      isLoading,
      wasLoggedOut,
      sessionRevision,
      login,
      loginDemo,
      register,
      logout,
      refreshUser,
      rotateSessionToken,
      resetDemo,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
