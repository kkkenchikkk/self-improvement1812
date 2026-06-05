import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { getSessionUser, loginUser, logoutUser, registerUser } from '../database/db';

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<string | null>;
  register: (
    login: string,
    password: string,
    name: string,
    email: string
  ) => Promise<string | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSessionUser()
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  const login = async (loginName: string, password: string) => {
    const result = await loginUser(loginName, password);
    if (result.success && result.user) {
      setUser(result.user);
      return null;
    }
    return result.error ?? 'Ошибка входа';
  };

  const register = async (
    loginName: string,
    password: string,
    name: string,
    email: string
  ) => {
    if (!loginName.trim() || !password.trim() || !name.trim() || !email.trim()) {
      return 'Заполните все поля';
    }
    const result = await registerUser(loginName, password, name, email);
    if (result.success && result.user) {
      setUser(result.user);
      return null;
    }
    return result.error ?? 'Ошибка регистрации';
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
