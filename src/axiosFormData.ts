/**
 * Axios defaults send Content-Type: application/json. Multipart uploads must
 * omit that header so the browser sets multipart/form-data with a boundary.
 * Sending JSON Content-Type with FormData bodies causes ASP.NET 415.
 */
export function shouldOmitDefaultJsonContentType(data: unknown): boolean {
  return typeof FormData !== 'undefined' && data instanceof FormData;
}

/** Longer timeout for image / receipt uploads through Vercel → API proxy. */
export const MULTIPART_UPLOAD_TIMEOUT_MS = 90_000;
