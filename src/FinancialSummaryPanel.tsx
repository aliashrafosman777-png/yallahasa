import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchFinanceSummary, fetchFinanceTransactions } from './adminApi';
import { getApiErrorMessage } from './api';
import { formatDateCairo, formatDateTimeCairo } from './formatDateTime';
import { showToast } from './toast';
import { paymentMethodLabel, paymentStatusLabel } from './statusLabels';
import type { FinanceSummary, FinanceTransaction } from './types';

type Props = {
  onReviewPackPayment?: (id: string, approve: boolean) => Promise<void> | void;
  onReviewBookOrder?: (id: string, approve: boolean) => Promise<void> | void;
};

const MONTHS_AR = [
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
];

function money(n: number) {
  return `${Number(n || 0).toLocaleString('ar-EG')} ج`;
}

function toDateInputValue(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function FinancialSummaryPanel({ onReviewPackPayment, onReviewBookOrder }: Props) {
  const now = useMemo(() => new Date(), []);
  const [mode, setMode] = useState<'month' | 'year' | 'range'>('month');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [from, setFrom] = useState(() => toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(() => toDateInputValue(now));
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const [q, setQ] = useState('');
  const [qDebounced, setQDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [rows, setRows] = useState<FinanceTransaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 40;

  const yearOptions = useMemo(() => {
    const y = now.getFullYear();
    return Array.from({ length: 8 }, (_, i) => y - i);
  }, [now]);

  useEffect(() => {
    const t = window.setTimeout(() => setQDebounced(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const queryBase = useMemo(() => {
    const base: {
      year?: number;
      month?: number;
      from?: string;
      to?: string;
      status: string;
      source: string;
      q?: string;
    } = {
      status,
      source,
      q: qDebounced || undefined,
    };
    if (mode === 'month') {
      base.year = year;
      base.month = month;
    } else if (mode === 'year') {
      base.year = year;
    } else {
      base.from = from;
      base.to = to;
    }
    return base;
  }, [mode, year, month, from, to, status, source, qDebounced]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, tx] = await Promise.all([
        fetchFinanceSummary(queryBase),
        fetchFinanceTransactions({ ...queryBase, page, pageSize }),
      ]);
      setSummary(s);
      setRows(tx.items || []);
      setTotalCount(tx.totalCount || 0);
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'تعذر تحميل الملخص المالي'), 'err');
    } finally {
      setLoading(false);
    }
  }, [queryBase, page]);

  useEffect(() => {
    setPage(1);
  }, [queryBase]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const periodLabel = summary
    ? `${formatDateCairo(summary.fromUtc)} → ${formatDateCairo(
        new Date(new Date(summary.toUtcExclusive).getTime() - 1).toISOString()
      )}`
    : '—';

  return (
    <div className="card panel-card">
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>الفترة</div>
          <div className="chip-row">
            {(
              [
                ['month', 'شهر'],
                ['year', 'سنة'],
                ['range', 'نطاق مخصص'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${mode === id ? 'active' : ''}`}
                onClick={() => setMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {(mode === 'month' || mode === 'year') && (
          <div className="field" style={{ margin: 0, minWidth: 110 }}>
            <label>السنة</label>
            <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'month' && (
          <div className="field" style={{ margin: 0, minWidth: 140 }}>
            <label>الشهر</label>
            <select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS_AR.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'range' && (
          <>
            <div className="field" style={{ margin: 0 }}>
              <label>من</label>
              <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label>إلى</label>
              <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </>
        )}

        <div className="field" style={{ margin: 0, minWidth: 140 }}>
          <label>الحالة</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">الكل</option>
            <option value="Pending">قيد المراجعة</option>
            <option value="Confirmed">مؤكد</option>
            <option value="Rejected">مرفوض</option>
          </select>
        </div>

        <div className="field" style={{ margin: 0, minWidth: 140 }}>
          <label>المصدر</label>
          <select className="input" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="all">باقات + ملازم</option>
            <option value="pack">باقات فقط</option>
            <option value="book">ملازم فقط</option>
          </select>
        </div>

        <div className="field" style={{ margin: 0, flex: 1, minWidth: 200 }}>
          <label>بحث</label>
          <input
            className="input"
            placeholder="طالب / معلم / رقم محوّل / ملزمة"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <button type="button" className="btn ghost" disabled={loading} onClick={() => void load()}>
          تحديث
        </button>
      </div>

      <p style={{ margin: '8px 0 14px', fontSize: 12, color: '#64748b' }}>
        الفترة المحسوبة: <strong>{periodLabel}</strong>
        {summary ? ` · عمولة المنصة الحالية ${summary.commissionPercent}%` : ''}
        {loading ? ' · جاري التحميل…' : ''}
      </p>

      {summary && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: 10,
              marginBottom: 16,
            }}
          >
            {[
              { label: 'إجمالي محصّل (مؤكد)', value: money(summary.grossConfirmed), color: '#0f172a' },
              { label: 'إيراد المنصة', value: money(summary.platformRevenue), color: 'var(--emerald)' },
              { label: 'صافي المعلمين', value: money(summary.teacherNetCredited), color: 'var(--brand)' },
              { label: 'معلّق (إجمالي)', value: money(summary.pendingGross), color: '#d97706' },
              { label: 'تحويلات للمعلمين', value: money(summary.payoutsTotal), color: '#64748b' },
              { label: 'خصومات', value: money(summary.deductionsTotal), color: '#e11d48' },
            ].map((c) => (
              <div
                key={c.label}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '12px 14px',
                  background: '#fff',
                }}
              >
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>{c.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: c.color }}>{c.value}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <div className="card" style={{ margin: 0, padding: 12 }}>
              <strong>الباقات</strong>
              <div style={{ fontSize: 13, marginTop: 6, color: '#475569' }}>
                مؤكد: {summary.confirmedPackCount} · معلّق: {summary.pendingPackCount} · مرفوض:{' '}
                {summary.rejectedPackCount}
              </div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                إجمالي {money(summary.packGrossConfirmed)} · عمولة {money(summary.packPlatformRevenue)}
              </div>
            </div>
            <div className="card" style={{ margin: 0, padding: 12 }}>
              <strong>الملازم</strong>
              <div style={{ fontSize: 13, marginTop: 6, color: '#475569' }}>
                مؤكد: {summary.confirmedBookCount} · معلّق: {summary.pendingBookCount} · مرفوض:{' '}
                {summary.rejectedBookCount}
              </div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                إجمالي {money(summary.bookGrossConfirmed)} · عمولة {money(summary.bookPlatformRevenue)}
              </div>
            </div>
          </div>

          {summary.monthlyBreakdown?.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>التفصيل الشهري</h3>
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>الشهر</th>
                      <th>الإجمالي</th>
                      <th>عمولة المنصة</th>
                      <th>صافي المعلمين</th>
                      <th>باقات</th>
                      <th>ملازم</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.monthlyBreakdown.map((b) => (
                      <tr key={`${b.year}-${b.month}`}>
                        <td>
                          {MONTHS_AR[b.month - 1] || b.month} {b.year}
                        </td>
                        <td>{money(b.gross)}</td>
                        <td style={{ color: 'var(--emerald)' }}>{money(b.platformFee)}</td>
                        <td style={{ color: 'var(--brand)' }}>{money(b.teacherNet)}</td>
                        <td>{b.packCount}</td>
                        <td>{b.bookCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <div className="toolbar" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 15 }}>العمليات ({totalCount})</h3>
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>النوع</th>
              <th>الطالب</th>
              <th>المعلم</th>
              <th>التفاصيل</th>
              <th>الإجمالي</th>
              <th>عمولة</th>
              <th>صافي</th>
              <th>الحالة</th>
              <th>التاريخ</th>
              <th>إجراء</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.source}-${r.id}`}>
                <td>{r.source === 'Book' ? 'ملزمة' : 'باقة'}</td>
                <td>
                  {r.studentName || r.studentEmail}
                  <div style={{ fontSize: 11, color: '#64748b' }}>{r.studentEmail}</div>
                </td>
                <td>{r.teacherName}</td>
                <td style={{ fontSize: 12, color: '#64748b' }}>
                  {[
                    r.source === 'Book' ? r.bookTitle || null : null,
                    r.paymentMethod ? paymentMethodLabel(r.paymentMethod) : null,
                    r.senderNumber ? `محوّل: ${r.senderNumber}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </td>
                <td>{money(r.amount)}</td>
                <td style={{ color: 'var(--emerald)' }}>
                  {r.platformFee != null ? money(r.platformFee) : '—'}
                  {r.commissionPercent != null ? ` (${r.commissionPercent}%)` : ''}
                </td>
                <td style={{ color: 'var(--brand)' }}>
                  {r.teacherNet != null ? money(r.teacherNet) : '—'}
                </td>
                <td>
                  <span className={`badge ${String(r.status).toLowerCase()}`}>
                    {paymentStatusLabel(r.status)}
                  </span>
                </td>
                <td style={{ fontSize: 12 }}>
                  {formatDateTimeCairo(r.effectiveAt)}
                </td>
                <td>
                  {r.status === 'Pending' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn success"
                        disabled={loading}
                        onClick={() =>
                          void (async () => {
                            try {
                              if (r.source === 'Book') await onReviewBookOrder?.(r.id, true);
                              else await onReviewPackPayment?.(r.id, true);
                              await load();
                            } catch {
                              /* toast handled by parent */
                            }
                          })()
                        }
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        disabled={loading}
                        onClick={() =>
                          void (async () => {
                            try {
                              if (r.source === 'Book') await onReviewBookOrder?.(r.id, false);
                              else await onReviewPackPayment?.(r.id, false);
                              await load();
                            } catch {
                              /* toast handled by parent */
                            }
                          })()
                        }
                      >
                        رفض
                      </button>
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 ? (
          <div className="empty-state compact">
            <p>لا توجد عمليات ضمن الفلاتر الحالية</p>
          </div>
        ) : null}
      </div>

      {totalPages > 1 && (
        <div className="toolbar" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn ghost"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            السابق
          </button>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            صفحة {page} من {totalPages}
          </span>
          <button
            type="button"
            className="btn ghost"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  );
}
