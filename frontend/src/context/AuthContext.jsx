import React, { useState, useEffect, useCallback } from 'react';
import {
  api,
  clearAuthSession,
  getStoredAccessToken,
  getStoredAuthUser,
  getStoredRefreshToken,
  normalizeAuthUser,
  saveAuthSession,
  subscribeAuthChange,
  updateStoredAuthUser,
} from '../lib/api';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredAuthUser());
  const [loading, setLoading] = useState(() =>
    Boolean(getStoredAccessToken() || getStoredRefreshToken()),
  );

  useEffect(() => {
    const unsubscribe = subscribeAuthChange((nextUser) => {
      setUser(nextUser);
    });

    if (!getStoredAccessToken() && !getStoredRefreshToken()) {
      setLoading(false);
      return unsubscribe;
    }

    let isMounted = true;
    api
      .getMe()
      .then((me) => {
        if (!isMounted) return;
        const normalized = updateStoredAuthUser(me);
        setUser(normalized);
      })
      .catch(() => {
        if (!isMounted) return;
        clearAuthSession();
        setUser(null);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email, password, { rememberMe = true } = {}) => {
    const data = await api.login({
      email: String(email || '').trim().toLowerCase(),
      password,
    });

    const normalizedUser = saveAuthSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: data.user,
      rememberMe,
    });
    setUser(normalizedUser);
    return { user: normalizedUser };
  }, []);

  const register = useCallback(
    async ({ email, password, fullName, campus = '', phoneNumber = '' }) => {
      const data = await api.register({
        email: String(email || '').trim().toLowerCase(),
        password,
        fullName: String(fullName || '').trim(),
        campus: String(campus || '').trim() || undefined,
        phoneNumber: String(phoneNumber || '').trim() || undefined,
      });

      const normalizedUser = saveAuthSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
        rememberMe: true,
      });
      setUser(normalizedUser);
      return { user: normalizedUser };
    },
    [],
  );

  const logout = useCallback(async () => {
    if (getStoredAccessToken()) {
      await api.logout().catch(() => {});
    }
    clearAuthSession();
    setUser(null);
  }, []);

  const updateUserData = useCallback((partialData) => {
    setUser((prev) => {
      if (!prev) return null;
      const merged = normalizeAuthUser({ ...prev, ...partialData });
      updateStoredAuthUser(merged);
      return merged;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
