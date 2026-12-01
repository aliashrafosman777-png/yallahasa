import type { ReactNode } from 'react';
import { buildWaMeUrl } from './supportWhatsApp';

/** Clickable phone → opens WhatsApp chat when number is plausible. */
export function WhatsAppPhoneLink({
  phone,
  empty = '—',
}: {
  phone?: string | null;
  empty?: ReactNode;
}) {
  const display = (phone || '').trim();
  if (!display) return <>{empty}</>;

  const url = buildWaMeUrl(display);
  if (!url) {
    return (
      <span dir="ltr" title="رقم غير صالح لواتساب">
        {display}
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      dir="ltr"
      title="فتح واتساب"
      style={{ color: '#128C7E', fontWeight: 600, textDecoration: 'underline' }}
    >
      {display}
    </a>
  );
}
