import { createContext, useContext, useMemo, useEffect, useState } from "react";

import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "../api/auth.api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadCurrentUser() {
      try {
        const response = await getCurrentUser();

        if (isActive) {
          setUser(response?.data?.user ?? null);
        }
      } catch (_error) {
        if (isActive) {
          setUser(null);
        }
      } finally {
        if (isActive) {
          setAuthLoading(false);
        }
      }
    }

    loadCurrentUser();

    return () => {
      isActive = false;
    };
  }, []);

  async function login(credentials) {
    const response = await loginRequest(credentials);
    setUser(response?.data?.user ?? null);
    return response;
  }

  async function register(details) {
    const response = await registerRequest(details);
    setUser(response?.data?.user ?? null);
    return response;
  }

  async function logout() {
    try {
      await logoutRequest();
      const response = await getCurrentUser();
      setUser(response?.data?.user ?? null);
    } finally {
      setAuthLoading(false);
    }
  }

  const value = useMemo(
    () => ({
      user,
      authLoading,
      login,
      register,
      logout,
    }),
    [user, authLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
