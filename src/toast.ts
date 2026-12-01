import toast from 'react-hot-toast';

const TOAST_MS = 3000;

/** Shared admin toast — success/error, auto-dismiss after 3 seconds. */
export function showToast(text: string, kind: 'ok' | 'err' = 'ok') {
  const message = String(text || '').trim();
  if (!message) return;
  if (kind === 'err') {
    toast.error(message, { duration: TOAST_MS });
    return;
  }
  toast.success(message, { duration: TOAST_MS });
}
