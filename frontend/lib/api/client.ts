import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// Get CSRF token from cookies
function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;

  const name = 'XSRF-TOKEN=';
  const decodedCookie = decodeURIComponent(document.cookie);
  const cookieArray = decodedCookie.split(';');

  for (let i = 0; i < cookieArray.length; i++) {
    let cookie = cookieArray[i].trim();
    if (cookie.indexOf(name) === 0) {
      return cookie.substring(name.length, cookie.length);
    }
  }
  return null;
}

// Create Axios instance with base configuration
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // Include cookies for authentication
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Request interceptor - Add CSRF token to requests
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add CSRF token for state-changing requests
    if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase() || '')) {
      const csrfToken = getCsrfToken();
      if (csrfToken && config.headers) {
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
apiClient.interceptors.response.use(
  (response) => {
    // Return successful responses as-is
    return response;
  },
  (error: AxiosError) => {
    // Handle different error scenarios
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data as { error?: string; message?: string };

      switch (status) {
        case 401:
          // Unauthorized
          // If the request was to check auth state (/auth/me), don't redirect globally
          // Otherwise, redirect to login for protected API calls
          if (
            typeof window !== 'undefined' &&
            error.config &&
            !error.config.url?.includes('/auth/me')
          ) {
            const currentPath = window.location.pathname;
            // Don't redirect if we are already on login or register pages
            if (!currentPath.startsWith('/auth/')) {
              sessionStorage.setItem('redirectAfterLogin', currentPath);
              window.location.href = '/auth/login';
            }
          }
          break;

        case 403:
          // Forbidden - show error message
          if (typeof window !== 'undefined') {
            const event = new CustomEvent('toast:error', {
              detail: { message: data.error || data.message || 'Access denied. You do not have permission to perform this action.' }
            });
            window.dispatchEvent(event);
          }
          break;

        case 404:
          // Not found
          if (typeof window !== 'undefined') {
            const event = new CustomEvent('toast:error', {
              detail: { message: data.error || data.message || 'The requested resource was not found.' }
            });
            window.dispatchEvent(event);
          }
          break;

        case 429:
          // Too many requests - rate limited
          if (typeof window !== 'undefined') {
            const event = new CustomEvent('toast:error', {
              detail: { message: 'Too many requests. Please try again later.' }
            });
            window.dispatchEvent(event);
          }
          break;

        case 500:
        case 502:
        case 503:
        case 504:
          // Server errors
          if (typeof window !== 'undefined') {
            const event = new CustomEvent('toast:error', {
              detail: { message: 'A server error occurred. Please try again later.' }
            });
            window.dispatchEvent(event);
          }
          break;

        default:
          // Other errors - show the error message from the server
          if (typeof window !== 'undefined') {
            const event = new CustomEvent('toast:error', {
              detail: { message: data.error || data.message || 'An unexpected error occurred.' }
            });
            window.dispatchEvent(event);
          }
      }
    } else if (error.request) {
      // Network error - no response received
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('toast:error', {
          detail: { message: 'Network error. Please check your internet connection.' }
        });
        window.dispatchEvent(event);
      }
    } else {
      // Other errors
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('toast:error', {
          detail: { message: error.message || 'An unexpected error occurred.' }
        });
        window.dispatchEvent(event);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
