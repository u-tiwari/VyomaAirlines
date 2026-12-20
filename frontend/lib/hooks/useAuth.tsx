'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import * as authApi from '@/lib/api/auth';

// User type
export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
}

// Auth context type
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: authApi.RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Auth Provider Component
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // Check authentication status
  const checkAuth = async () => {
    try {
      // Try to fetch current user data from /auth/me endpoint
      // The JWT cookie will be sent automatically with the request
      const response = await authApi.getCurrentUser();
      if (response.success && response.user) {
        setUser(response.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      // If /auth/me fails (e.g., token expired, not authenticated), clear user
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Login function
  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password });
      
      if (response.user) {
        setUser(response.user);
        
        // Dispatch success event for toast
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('toast:success', {
            detail: { message: 'Login successful!' }
          }));
        }
      }
    } catch (error) {
      // Error handling is done in the API client
      throw error;
    }
  };

  // Register function
  const register = async (data: authApi.RegisterData) => {
    try {
      await authApi.register(data);
      
      // Dispatch success event for toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:success', {
          detail: { message: 'Registration successful!' }
        }));
      }
    } catch (error) {
      // Error handling is done in the API client
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await authApi.logout();
      setUser(null);
      
      // Dispatch success event for toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('toast:success', {
          detail: { message: 'Logged out successfully' }
        }));
      }
      
      // Redirect to home
      router.push('/');
    } catch (error) {
      // Even if logout fails on server, clear local state
      setUser(null);
      router.push('/');
    }
  };

  // Refresh user data
  const refreshUser = async () => {
    try {
      // In a real implementation, fetch fresh user data from /auth/me
      await checkAuth();
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

// Hook to require authentication
export function useRequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      // Store current path for redirect after login
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('redirectAfterLogin', window.location.pathname);
      }
      router.push('/auth/login');
    }
  }, [isAuthenticated, isLoading, router]);

  return { isAuthenticated, isLoading };
}
