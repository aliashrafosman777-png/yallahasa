import { useEffect, useId, useRef, useState } from 'react';

export type SelectOption = {
  value: string;
  label: string;
};

type MultiProps = {
  options: SelectOption[];
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  emptyHint?: string;
  disabled?: boolean;
};

type SingleProps = {
  options: SelectOption[];
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  emptyHint?: string;
  disabled?: boolean;
};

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

function summaryLabel(options: SelectOption[], values: string[], placeholder: string) {
  if (!values.length) return placeholder;
  const labels = values
    .map((v) => options.find((o) => o.value === v)?.label || v)
    .filter(Boolean);
  if (labels.length <= 2) return labels.join(' · ');
  return `${labels.slice(0, 2).join(' · ')} +${labels.length - 2}`;
}

export function MultiSelectDropdown({
  options,
  values,
  onChange,
  placeholder = 'اختر…',
  emptyHint = 'لا توجد خيارات',
  disabled,
}: MultiProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const ref = useOutsideClose(open, () => setOpen(false));

  const toggle = (value: string) => {
    if (values.includes(value)) onChange(values.filter((v) => v !== value));
    else onChange([...values, value]);
  };

  return (
    <div className={`dd ${open ? 'open' : ''}`} ref={ref}>
      <button
        type="button"
        className="dd-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={values.length ? 'dd-value' : 'dd-placeholder'}>
          {summaryLabel(options, values, placeholder)}
        </span>
        <span className="dd-caret" aria-hidden>
          ▾
        </span>
      </button>
      {open && (
        <div className="dd-panel" id={listId} role="listbox" aria-multiselectable>
          {options.length === 0 ? (
            <div className="dd-empty">{emptyHint}</div>
          ) : (
            options.map((o) => {
              const checked = values.includes(o.value);
              return (
                <label key={o.value} className={`dd-option ${checked ? 'on' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggle(o.value)} />
                  <span>{o.label}</span>
                </label>
              );
            })
          )}
        </div>
      )}
      {values.length > 0 && (
        <div className="dd-tags">
          {values.map((v) => {
            const label = options.find((o) => o.value === v)?.label || v;
            return (
              <button
                key={v}
                type="button"
                className="dd-tag"
                onClick={() => onChange(values.filter((x) => x !== v))}
                title="إزالة"
              >
                {label} ×
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SingleSelectDropdown({
  options,
  value,
  onChange,
  placeholder = 'اختر…',
  emptyHint = 'لا توجد خيارات',
  disabled,
}: SingleProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const ref = useOutsideClose(open, () => setOpen(false));
  const selected = options.find((o) => o.value === value);

  return (
    <div className={`dd ${open ? 'open' : ''}`} ref={ref}>
      <button
        type="button"
        className="dd-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={selected ? 'dd-value' : 'dd-placeholder'}>
          {selected?.label || placeholder}
        </span>
        <span className="dd-caret" aria-hidden>
          ▾
        </span>
      </button>
      {open && (
        <div className="dd-panel" id={listId} role="listbox">
          {options.length === 0 ? (
            <div className="dd-empty">{emptyHint}</div>
          ) : (
            options.map((o) => {
              const on = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={`dd-option dd-option-btn ${on ? 'on' : ''}`}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  {o.label}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
