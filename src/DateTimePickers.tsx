import { useEffect, useId, useMemo, useRef, useState } from 'react';

const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

const AR_WEEKDAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'] as const;

/** Normalize API/date strings to `YYYY-MM-DD`. */
export function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return toYmd(d);
}

/** Display: يوم 15 يوليو 2026 */
export function formatArabicDate(value?: string | null): string {
  const ymd = toDateInputValue(value);
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return '';
  return `يوم ${d} ${AR_MONTHS[m - 1]} ${y}`;
}

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYmd(ymd: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Normalize times to `HH:mm`. */
export function toTimeInputValue(value?: string | null): string {
  if (!value) return '';
  const s = String(value).trim();
  const match = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?/);
  if (!match) return '';
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Display time in Arabic locale, e.g. 05:00 م */
export function formatArabicTime(value?: string | null): string {
  const t = toTimeInputValue(value);
  if (!t) return '';
  const [hh, mm] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  try {
    return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return t;
  }
}

function useOutsideClose(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  return ref;
}

type DatePickerProps = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  placeholder?: string;
  'aria-label'?: string;
};

export function DatePicker({
  value,
  onChange,
  disabled,
  min,
  max,
  className,
  placeholder = 'اختر التاريخ',
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const normalized = toDateInputValue(value);
  const minYmd = toDateInputValue(min);
  const maxYmd = toDateInputValue(max);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useOutsideClose(open, () => setOpen(false));

  const selected = useMemo(() => parseYmd(normalized), [normalized]);
  const initial = selected || new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  useEffect(() => {
    if (!open) return;
    const base = selected || new Date();
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
  }, [open, selected]);

  const cells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
    const total = daysInMonth(viewYear, viewMonth);
    const out: Array<{ ymd: string; day: number; inMonth: boolean } | null> = [];
    for (let i = 0; i < firstDow; i++) out.push(null);
    for (let day = 1; day <= total; day++) {
      out.push({
        day,
        inMonth: true,
        ymd: toYmd(new Date(viewYear, viewMonth, day)),
      });
    }
    return out;
  }, [viewYear, viewMonth]);

  const isDisabledDay = (ymd: string) => {
    if (minYmd && ymd < minYmd) return true;
    if (maxYmd && ymd > maxYmd) return true;
    return false;
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const label = formatArabicDate(normalized) || placeholder;

  return (
    <div className={`picker-field ${open ? 'open' : ''} ${className || ''}`.trim()} ref={ref}>
      <button
        type="button"
        className={`picker-trigger ${normalized ? 'has-value' : ''} ${disabled ? 'is-disabled' : ''}`}
        disabled={disabled}
        aria-label={ariaLabel || 'التاريخ'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className="picker-trigger-text">{label}</span>
        <span className="picker-trigger-actions">
          {normalized && !disabled ? (
            <span
              className="picker-clear"
              role="button"
              tabIndex={-1}
              aria-label="مسح التاريخ"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
            >
              ×
            </span>
          ) : null}
          <span className="picker-icon" aria-hidden>
            ▾
          </span>
        </span>
      </button>

      {open ? (
        <div className="date-panel" id={panelId} role="dialog" aria-label="اختيار التاريخ">
          <div className="date-panel-head">
            <button type="button" className="date-nav" onClick={() => shiftMonth(1)} aria-label="الشهر التالي">
              ‹
            </button>
            <div className="date-panel-title">
              {AR_MONTHS[viewMonth]} {viewYear}
            </div>
            <button type="button" className="date-nav" onClick={() => shiftMonth(-1)} aria-label="الشهر السابق">
              ›
            </button>
          </div>
          <div className="date-weekdays">
            {AR_WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="date-grid">
            {cells.map((cell, idx) =>
              cell ? (
                <button
                  key={cell.ymd}
                  type="button"
                  className={`date-day ${normalized === cell.ymd ? 'selected' : ''} ${
                    isDisabledDay(cell.ymd) ? 'disabled' : ''
                  }`}
                  disabled={isDisabledDay(cell.ymd)}
                  onClick={() => {
                    onChange(cell.ymd);
                    setOpen(false);
                  }}
                >
                  {cell.day}
                </button>
              ) : (
                <span key={`e-${idx}`} className="date-day empty" />
              )
            )}
          </div>
          <div className="date-panel-foot">
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                const today = toYmd(new Date());
                if (!isDisabledDay(today)) {
                  onChange(today);
                  setOpen(false);
                }
              }}
            >
              اليوم
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type TimePickerProps = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  className?: string;
  step?: number;
  placeholder?: string;
  'aria-label'?: string;
};

export function TimePicker({
  value,
  onChange,
  disabled,
  className,
  step = 60,
  placeholder = 'اختر الوقت',
  'aria-label': ariaLabel,
}: TimePickerProps) {
  const normalized = toTimeInputValue(value);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useOutsideClose(open, () => setOpen(false));
  const nativeRef = useRef<HTMLInputElement>(null);

  const label = formatArabicTime(normalized) || placeholder;

  return (
    <div className={`picker-field ${open ? 'open' : ''} ${className || ''}`.trim()} ref={ref}>
      <button
        type="button"
        className={`picker-trigger ${normalized ? 'has-value' : ''} ${disabled ? 'is-disabled' : ''}`}
        disabled={disabled}
        aria-label={ariaLabel || 'الوقت'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (disabled) return;
          setOpen(true);
          // Prefer native clock UI when available
          const el = nativeRef.current;
          if (el) {
            try {
              el.showPicker?.();
            } catch {
              el.focus();
              el.click();
            }
          }
        }}
      >
        <span className="picker-trigger-text">{label}</span>
        <span className="picker-trigger-actions">
          {normalized && !disabled ? (
            <span
              className="picker-clear"
              role="button"
              tabIndex={-1}
              aria-label="مسح الوقت"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
            >
              ×
            </span>
          ) : null}
          <span className="picker-icon" aria-hidden>
            ▾
          </span>
        </span>
      </button>
      <input
        ref={nativeRef}
        className="picker-native-hidden"
        type="time"
        dir="ltr"
        value={normalized}
        step={step}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        id={panelId}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(false);
        }}
        onBlur={() => setOpen(false)}
      />
    </div>
  );
}
