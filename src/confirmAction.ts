type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

/**
 * Lightweight confirm using the existing modal design system.
 * Resolves true on confirm, false on cancel/backdrop.
 */
export function confirmAction(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop confirm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'modal-card modal-card-sm confirm-card';
    card.innerHTML = `
      <div class="modal-head">
        <div class="modal-head-row">
          <h3>${escapeHtml(opts.title)}</h3>
          <button type="button" class="modal-close-btn" data-act="cancel" aria-label="إغلاق">×</button>
        </div>
      </div>
      <div class="modal-body">
        <p class="confirm-message">${escapeHtml(opts.message)}</p>
      </div>
      <div class="modal-actions modal-actions-split">
        <button type="button" class="btn secondary" data-act="cancel">${escapeHtml(opts.cancelLabel || 'إلغاء')}</button>
        <button type="button" class="btn ${opts.danger ? 'danger' : ''}" data-act="ok">${escapeHtml(opts.confirmLabel || 'تأكيد')}</button>
      </div>
    `;

    const finish = (ok: boolean) => {
      backdrop.remove();
      resolve(ok);
    };

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(false);
    });
    card.querySelectorAll('[data-act="cancel"]').forEach((el) => {
      el.addEventListener('click', () => finish(false));
    });
    card.querySelector('[data-act="ok"]')?.addEventListener('click', () => finish(true));

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    (card.querySelector('[data-act="ok"]') as HTMLButtonElement | null)?.focus();
  });
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
