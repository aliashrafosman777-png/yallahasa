import axios from 'axios';
import type { DashboardStats } from './types';
import {
  MULTIPART_UPLOAD_TIMEOUT_MS,
  shouldOmitDefaultJsonContentType,
} from './axiosFormData';

export type { DashboardStats };

/**
 * Single API base URL — all admin HTTP/SignalR calls must inherit from this.
 * - Local: set VITE_API_URL (e.g. https://api-server.alifi-eg.com or http://localhost:5200)
 * - Production on Vercel: leave unset → same-origin '' so vercel.json proxies to the API (avoids CORS)
 */
function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim().replace(/\/+$/, '');
  }
  if (import.meta.env.PROD) {
    return '';
  }
  return 'https://api-server.alifi-eg.com';
}

export const API_BASE_URL = resolveApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 20000,
});

function clearAdminSession() {
  localStorage.removeItem('yallahesa_admin_token');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('yallahesa:admin-auth-lost'));
  }
}

/**
 * Prefer ASP.NET `{ message }`, then ProblemDetails `errors`, then `title`.
 * Use at every catch site instead of raw `response?.data?.message`.
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data == null) return fallback;
  if (typeof data === 'string' && data.trim()) return data.trim();
  if (typeof data !== 'object') return fallback;

  const obj = data as Record<string, unknown>;
  if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();

  const errors = obj.errors;
  if (errors && typeof errors === 'object') {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      if (Array.isArray(value) && value.length > 0 && value[0] != null) return String(value[0]);
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }

  if (typeof obj.title === 'string' && obj.title.trim()) return obj.title.trim();
  return fallback;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('yallahesa_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // FormData must not keep default application/json → ASP.NET returns 415.
  if (shouldOmitDefaultJsonContentType(config.data)) {
    const headers = config.headers;
    if (headers && typeof headers.delete === 'function') {
      headers.delete('Content-Type');
    } else if (headers) {
      delete (headers as Record<string, unknown>)['Content-Type'];
    }
    if (config.timeout == null || config.timeout < MULTIPART_UPLOAD_TIMEOUT_MS) {
      config.timeout = MULTIPART_UPLOAD_TIMEOUT_MS;
    }
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Only 401 clears session. 403 is a permission/business deny — toast at call site.
    // Skip logout for change-password wrong-current-password (backend may return 401).
    const url = String(err?.config?.url || '');
    if (err?.response?.status === 401 && !url.includes('/change-password')) {
      clearAdminSession();
    }
    return Promise.reject(err);
  }
);
