import { API_BASE_URL } from './api';

/**
 * Resolve marketplace media URLs for the web landing (mirrors mobile `resolveMediaUrl`).
 * Never attaches admin auth — callers must use token-free fetch.
 */
export function resolvePublicMediaUrl(url?: string | null, apiBase = API_BASE_URL): string | null {
  if (!url || !String(url).trim()) return null;
  const trimmed = String(url).trim();

  const base = String(apiBase || '').replace(/\/+$/, '');
  const uploadsPath = extractUploadsPath(trimmed);

  if (uploadsPath) {
    return base ? `${base}/${uploadsPath}` : `/${uploadsPath}`;
  }

  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const path = trimmed.replace(/^\/+/, '');
  return base ? `${base}/${path}` : `/${path}`;
}

export function extractUploadsPath(urlOrPath: string): string | null {
  const raw = urlOrPath.trim();
  if (!raw) return null;

  const withoutHash = raw.split('#')[0] ?? raw;
  const withoutQuery = withoutHash.split('?')[0] ?? withoutHash;
  const normalized = withoutQuery.replace(/\\/g, '/');

  const idx = normalized.toLowerCase().indexOf('/uploads/');
  if (idx >= 0) {
    return normalized.slice(idx + 1).replace(/^\/+/, '');
  }
  if (/^uploads\//i.test(normalized)) {
    return normalized.replace(/^\/+/, '');
  }
  return null;
}
