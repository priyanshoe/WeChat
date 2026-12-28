import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

/**
 * Derive Socket.IO server URL from VITE_SOCKET_URL, VITE_API_URL, or current origin.
 */
export function getSocketUrl() {
  const explicitSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
  if (explicitSocketUrl) {
    return explicitSocketUrl.replace(/\/+$/, '');
  }
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/**
 * Centralized Axios instance configured for HTTP-only cookie authentication.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  timeout: 10000,
});

export function getApiErrorMessage(error, fallback = 'Request failed. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.data?.error) {
    return error.response.data.error;
  }
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'Unable to reach the server. Please check that the backend is running.';
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export default api;
