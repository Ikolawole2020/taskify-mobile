import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API = axios.create({
  baseURL: 'https://taskify.pythonanywhere.com/api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Media is served from the same host as the API, just under /media/ instead of /api/.
export const MEDIA_BASE = 'https://taskify.pythonanywhere.com/media/';

// Resolve a (possibly relative) image path returned by the API into an absolute URL.
export function getMediaUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return MEDIA_BASE + String(path).replace(/^\/+/, '');
}

// Token storage helpers (works on both web and native)
export const tokenStorage = {
  async getAccessToken() {
    try {
      if (Platform.OS === 'web') {
        return localStorage.getItem('access_token') || localStorage.getItem('token');
      }
      return await AsyncStorage.getItem('access_token');
    } catch (error) {
      console.warn('Error getting access token:', error);
      return null;
    }
  },

  async getRefreshToken() {
    try {
      if (Platform.OS === 'web') {
        return localStorage.getItem('refresh_token');
      }
      return await AsyncStorage.getItem('refresh_token');
    } catch (error) {
      console.warn('Error getting refresh token:', error);
      return null;
    }
  },

  async setTokens(accessToken, refreshToken = null) {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem('access_token', accessToken);
        if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
      } else {
        await AsyncStorage.setItem('access_token', accessToken);
        if (refreshToken) await AsyncStorage.setItem('refresh_token', refreshToken);
      }
    } catch (error) {
      console.warn('Error saving tokens:', error);
    }
  },

  async clearTokens() {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('token');
      } else {
        await AsyncStorage.removeItem('access_token');
        await AsyncStorage.removeItem('refresh_token');
      }
    } catch (error) {
      console.warn('Error clearing tokens:', error);
    }
  },
};

// Request interceptor to attach JWT token
API.interceptors.request.use(
  async (config) => {
    try {
      const token = await tokenStorage.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      // For file uploads (FormData), drop the JSON content-type so the
      // client sets a proper multipart boundary — otherwise the backend
      // can't parse the file and it silently fails to save.
      if (config.data && typeof FormData !== 'undefined' && config.data instanceof FormData) {
        delete config.headers['Content-Type'];
        delete config.headers['Content-type'];
        delete config.headers['content-type'];
      }
    } catch (error) {
      console.warn('Error attaching auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (refreshToken) {
          const refreshRes = await axios.post(
            'https://taskify.pythonanywhere.com/api/token/refresh/',
            { refresh: refreshToken }
          );
          if (refreshRes.data?.access) {
            await tokenStorage.setTokens(refreshRes.data.access, refreshToken);
            originalRequest.headers.Authorization = `Bearer ${refreshRes.data.access}`;
            return API(originalRequest);
          }
        }
      } catch (refreshError) {
        console.warn('Token refresh failed:', refreshError);
        await tokenStorage.clearTokens();
      }
    }
    return Promise.reject(error);
  }
);

// ---- Shared API error handling -------------------------------------------
// Converts any Axios/network error into a short, user-friendly message.
// Handles every DRF response shape ({detail}, {error}, {field: [msg]}, strings).

function extractMessage(data) {
  if (data == null) return null;
  if (typeof data === 'string') return data.trim() || null;
  if (Array.isArray(data)) {
    for (const item of data) {
      const msg = extractMessage(item);
      if (msg) return msg;
    }
    return null;
  }
  if (typeof data === 'object') {
    // Preferred keys first (DRF convention)
    for (const key of ['detail', 'error', 'message', 'non_field_errors']) {
      if (data[key] != null) {
        const msg = extractMessage(data[key]);
        if (msg) return msg;
      }
    }
    // Fall back to the first field error, e.g. {email: ["Enter a valid email."]}
    for (const [key, value] of Object.entries(data)) {
      const msg = extractMessage(value);
      if (msg) return `${key.replace(/_/g, ' ')}: ${msg}`;
    }
  }
  return null;
}

const STATUS_MESSAGES = {
  400: 'Please check the information you entered and try again.',
  401: 'Your session has expired. Please log in again.',
  403: "You don't have permission to perform this action.",
  404: 'The requested item could not be found.',
  408: 'The request timed out. Please try again.',
  429: 'Too many attempts. Please wait a moment and try again.',
};

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  // Network / server unreachable (no HTTP response at all)
  if (!error.response) {
    return "Can't reach the server. Please check your internet connection and try again.";
  }

  const status = error.response.status;
  let data = error.response.data;

  // Django DEBUG pages / HTML error documents — never show these to users
  if (typeof data === 'string' && /^\s*</.test(data)) {
    data = null;
    if (status === 404) return STATUS_MESSAGES[404];
    if (status >= 500) return 'Server error. Please try again later.';
  }

  const serverMsg = extractMessage(data);

  // Prefer the server's own message unless it looks technical/internal.
  if (serverMsg && !/(proxy|connectionpool|traceback|ssl|html|internal server|<!doctype)/i.test(serverMsg)) {
    return serverMsg;
  }

  return STATUS_MESSAGES[status] || (status >= 500 ? 'Server error. Please try again later.' : fallback);
}

export default API;

