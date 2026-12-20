/**
 * Authentication API Service
 * Handles user registration, login, logout, and password reset operations
 */

import apiClient from './client';

// Types
export interface RegisterData {
  email: string;
  password: string;
  phone: string;
  fullName: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ResetPasswordData {
  token: string;
  newPassword: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
  };
}

/**
 * Register a new user account
 */
export async function register(data: RegisterData): Promise<AuthResponse> {
  const response = await apiClient.post('/auth/register', data);
  return response.data;
}

/**
 * Login with email and password
 */
export async function login(data: LoginData): Promise<AuthResponse> {
  const response = await apiClient.post('/auth/login', data);
  return response.data;
}

/**
 * Logout current user
 */
export async function logout(): Promise<{ success: boolean }> {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

/**
 * Request password reset email
 */
export async function requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
  const response = await apiClient.post('/auth/request-reset', { email });
  return response.data;
}

/**
 * Reset password with token
 */
export async function resetPassword(data: ResetPasswordData): Promise<{ success: boolean }> {
  const response = await apiClient.post('/auth/reset-password', data);
  return response.data;
}

/**
 * Get current authenticated user
 */
export async function getCurrentUser(): Promise<AuthResponse> {
  const response = await apiClient.get('/auth/me');
  return response.data;
}
