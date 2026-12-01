/**
 * Shared phone / WhatsApp / transfer number normalize + validate
 * (mirrors backend PhoneNumbers / SupportContact).
 */
export function normalizePhoneDigits(raw: string | null | undefined): string {
  if (!raw || !String(raw).trim()) return '';
  let d = String(raw).replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('01')) return `20${d.slice(1)}`;
  if (d.startsWith('20') && d.length >= 11) return d;
  return d;
}

export function isPlausiblePhoneDigits(digits: string): boolean {
  return digits.length >= 10 && digits.length <= 15;
}

/** Alias — existing admin WhatsApp call sites. */
export const normalizeWhatsAppDigits = normalizePhoneDigits;
/** Alias — existing admin WhatsApp call sites. */
export const isPlausibleWhatsAppDigits = isPlausiblePhoneDigits;

/** Build https://wa.me/{digits} or null when phone cannot be used for WhatsApp. */
export function buildWaMeUrl(raw: string | null | undefined): string | null {
  const digits = normalizePhoneDigits(raw);
  if (!digits || !isPlausiblePhoneDigits(digits)) return null;
  return `https://wa.me/${digits}`;
}

export function phoneValidationError(
  raw: string | null | undefined,
  opts?: { requiredMessage?: string; invalidMessage?: string }
): string | null {
  const requiredMessage = opts?.requiredMessage ?? 'رقم الهاتف مطلوب';
  const invalidMessage =
    opts?.invalidMessage ?? 'رقم الهاتف غير صالح — استخدم صيغة صحيحة مثل 01XXXXXXXXX أو +20…';
  if (!raw || !String(raw).trim()) return requiredMessage;
  if (String(raw).trim().length > 50) return 'رقم الهاتف طويل جداً';
  const digits = normalizePhoneDigits(raw);
  if (!digits || !isPlausiblePhoneDigits(digits)) return invalidMessage;
  return null;
}
