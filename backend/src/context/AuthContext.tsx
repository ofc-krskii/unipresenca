import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../services/api';
import { clearActiveDocumentTheme, setActiveDocumentTheme } from '../services/documentTheme';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, pass: string, rememberMe?: boolean) => Promise<User>;
  registerCoordinator: (data: {
    name: string;
    email: string;
    password: string;
    departmentName: string;
    departmentCode: string;
    institution?: string;
    phone?: string;
    verificationToken: string;
  }) => Promise<{ user: any; accessToken: string }>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<{
    message: string;
    email?: string;
    expiresInSeconds?: number;
    mailConfigured?: boolean;
    devOtp?: string;
  }>;
  switchRole: (role: Role) => Promise<User>;
  refreshProfile: () => Promise<void>;
  changeEmail: (newEmail: string, currentPassword: string) => Promise<User>;
  completeFirstLogin: (data: {
    newPassword: string;
    email?: string;
    phone?: string;
    verificationToken: string;
  }) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('unipresenca_token') || sessionStorage.getItem('unipresenca_token'),
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const syncDocumentTheme = async () => {
    try {
      const theme = await api.getDocumentTheme();
      if (theme) {
        setActiveDocumentTheme(theme);
      }
    } catch {
      // Fall back to default/cached theme if offline or unauthenticated
    }
  };

  // Initialize auth state by verifying stored token
  useEffect(() => {
    const initAuth = async () => {
      const storedToken =
        localStorage.getItem('unipresenca_token') || sessionStorage.getItem('unipresenca_token');

      if (storedToken) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          setToken(storedToken);
          void syncDocumentTheme();
        } catch (e) {
          console.warn('Sessão expirada ou inválida. Limpando credenciais locais.');
          localStorage.removeItem('unipresenca_token');
          sessionStorage.removeItem('unipresenca_token');
          clearActiveDocumentTheme();
          setUser(null);
          setToken(null);
        }
      } else {
        clearActiveDocumentTheme();
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };

    initAuth();

    const handleAuthExpired = () => {
      console.warn('Sessão expirada. Redirecionando para login.');
      clearActiveDocumentTheme();
      setUser(null);
      setToken(null);
    };

    window.addEventListener('unipresenca:auth_expired', handleAuthExpired);
    return () => {
      window.removeEventListener('unipresenca:auth_expired', handleAuthExpired);
    };
  }, []);

  const login = async (email: string, pass: string, rememberMe = true): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.login(email, pass);
      if (rememberMe) {
        localStorage.setItem('unipresenca_token', res.accessToken);
        sessionStorage.removeItem('unipresenca_token');
      } else {
        sessionStorage.setItem('unipresenca_token', res.accessToken);
        localStorage.removeItem('unipresenca_token');
      }
      setToken(res.accessToken);
      setUser(res.user);
      void syncDocumentTheme();
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const registerCoordinator = async (data: {
    name: string;
    email: string;
    password: string;
    departmentName: string;
    departmentCode: string;
    institution?: string;
    phone?: string;
    verificationToken: string;
  }): Promise<{ user: any; accessToken: string }> => {
    // DO NOT touch global setIsLoading so public pages (RegisterPage) are not unmounted
    // DO NOT auto-login: user must explicitly log in after registration
    return api.registerCoordinator(data);
  };

  const forgotPassword = async (email: string) => {
    return api.forgotPassword(email);
  };

  const logout = () => {
    localStorage.removeItem('unipresenca_token');
    sessionStorage.removeItem('unipresenca_token');
    clearActiveDocumentTheme();
    setToken(null);
    setUser(null);
  };

  const switchRole = async (targetRole: Role): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.switchDemo(targetRole);
      localStorage.setItem('unipresenca_token', res.accessToken);
      setToken(res.accessToken);
      setUser(res.user);
      void syncDocumentTheme();
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const completeFirstLogin = async (data: {
    newPassword: string;
    email?: string;
    phone?: string;
    verificationToken: string;
  }): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await api.completeFirstLogin(data);
      if (localStorage.getItem('unipresenca_token')) {
        localStorage.setItem('unipresenca_token', res.accessToken);
      } else {
        sessionStorage.setItem('unipresenca_token', res.accessToken);
      }
      setToken(res.accessToken);
      setUser(res.user);
      void syncDocumentTheme();
      return res.user;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    try {
      const profile = await api.getMe();
      setUser(profile);
      void syncDocumentTheme();
    } catch {
      logout();
    }
  };

  const changeEmail = async (newEmail: string, currentPassword: string): Promise<User> => {
    const res = await api.changeEmail(newEmail, currentPassword);
    if (localStorage.getItem('unipresenca_token')) {
      localStorage.setItem('unipresenca_token', res.accessToken);
    } else {
      sessionStorage.setItem('unipresenca_token', res.accessToken);
    }
    setToken(res.accessToken);
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login,
        registerCoordinator,
        logout,
        forgotPassword,
        switchRole,
        refreshProfile,
        changeEmail,
        completeFirstLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
