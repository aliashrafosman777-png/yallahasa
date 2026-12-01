import { useMemo } from 'react';
import type { DashboardStats } from './api';
import { PAYMENT_STATUS_LABELS, SUBSCRIPTION_STATUS_LABELS, teacherApprovalLabel } from './statusLabels';

type Tab = 'payments' | 'teachers' | 'changes' | 'subscriptions';

type Props = {
  stats: DashboardStats;
  payments: { status: string; amount?: number }[];
  teachers: { isApproved?: boolean }[];
  subs: { status: string }[];
  onNavigate?: (tab: Tab) => void;
};

const C = {
  brand: '#0E4DB5',
  mid: '#1B6FE8',
  emerald: '#0FA38A',
  amber: '#D4920A',
  rose: '#C24B5D',
  muted: '#5C6F86',
};

function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function StatusRows({
  items,
}: {
  items: { name: string; value: number; color: string; total: number }[];
}) {
  return (
    <div className="status-rows">
      {items.map((item) => {
        const p = pct(item.value, item.total);
        return (
          <div key={item.name} className="status-row">
            <div className="status-row-top">
              <span className="status-row-label">
                <span className="status-dot" style={{ background: item.color }} />
                {item.name}
              </span>
              <span className="status-row-value">
                {item.value}
                <small>{p}%</small>
              </span>
            </div>
            <div className="status-track">
              <div
                className="status-fill"
                style={{ width: `${Math.max(p, item.value > 0 ? 6 : 0)}%`, background: item.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ComparisonBars({
  items,
}: {
  items: { name: string; value: number; fill: string }[];
}) {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="compare-bars" role="list">
      {items.map((item) => {
        const width = Math.max((item.value / max) * 100, item.value > 0 ? 8 : 0);
        const isZero = item.value === 0;
        return (
          <div
            key={item.name}
            className={`compare-row${isZero ? ' is-zero' : ''}`}
            role="listitem"
          >
            <div className="compare-meta">
              <span className="compare-name">
                <span className="status-dot" style={{ background: item.fill }} />
                {item.name}
              </span>
              <span className="compare-value">{item.value}</span>
            </div>
            <div className="compare-track">
              <div
                className="compare-fill"
                style={{ width: `${width}%`, background: item.fill }}
                title={`${item.name}: ${item.value}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DashboardCharts({ stats, payments, teachers, subs, onNavigate }: Props) {
  const overview = useMemo(
    () =>
      [
        { name: 'الطلاب', value: stats.students, fill: C.brand },
        { name: 'المعلمون', value: stats.teachers, fill: C.mid },
        { name: 'اشتراكات نشطة', value: stats.activeSubscriptions, fill: C.emerald },
        { name: 'بانتظار المراجعة', value: stats.pendingTeachers ?? 0, fill: C.amber },
        { name: 'تعديلات معلّقة', value: stats.pendingChangeRequests ?? 0, fill: '#b45309' },
        { name: 'مدفوعات معلّقة', value: stats.pendingPayments, fill: C.rose },
      ].sort((a, b) => b.value - a.value),
    [stats]
  );

  const teacherRows = useMemo(() => {
    const published = teachers.filter((t) => t.isApproved).length;
    const pending = Math.max(0, teachers.length - published);
    const total = Math.max(teachers.length, 1);
    return [
      { name: teacherApprovalLabel(true), value: published, color: C.emerald, total },
      { name: teacherApprovalLabel(false), value: pending, color: C.amber, total },
    ];
  }, [teachers]);

  const paymentRows = useMemo(() => {
    const counts = { Pending: 0, Confirmed: 0, Rejected: 0 };
    payments.forEach((p) => {
      const k = p.status as keyof typeof counts;
      if (k in counts) counts[k] += 1;
    });
    const total = Math.max(payments.length, 1);
    return [
      { name: PAYMENT_STATUS_LABELS.Confirmed, value: counts.Confirmed, color: C.emerald, total },
      { name: PAYMENT_STATUS_LABELS.Pending, value: counts.Pending, color: C.amber, total },
      { name: PAYMENT_STATUS_LABELS.Rejected, value: counts.Rejected, color: C.rose, total },
    ];
  }, [payments]);

  const subRows = useMemo(() => {
    const counts = { Active: 0, Pending: 0, Rejected: 0, Expired: 0, Cancelled: 0 };
    subs.forEach((s) => {
      const k = s.status as keyof typeof counts;
      if (k in counts) counts[k] += 1;
    });
    const total = Math.max(subs.length, 1);
    return [
      { name: SUBSCRIPTION_STATUS_LABELS.Active, value: counts.Active, color: C.emerald, total },
      { name: SUBSCRIPTION_STATUS_LABELS.Pending, value: counts.Pending, color: C.amber, total },
      { name: SUBSCRIPTION_STATUS_LABELS.Rejected, value: counts.Rejected, color: C.rose, total },
      { name: SUBSCRIPTION_STATUS_LABELS.Expired, value: counts.Expired, color: C.muted, total },
      { name: SUBSCRIPTION_STATUS_LABELS.Cancelled, value: counts.Cancelled, color: C.muted, total },
    ];
  }, [subs]);

  const attentionItems = [
    {
      key: 'teachers' as const,
      label: 'معلمون بانتظار المراجعة',
      value: stats.pendingTeachers ?? 0,
    },
    {
      key: 'changes' as const,
      label: 'طلبات تعديل معلّقة',
      value: stats.pendingChangeRequests ?? 0,
    },
    {
      key: 'payments' as const,
      label: 'مدفوعات معلّقة',
      value: stats.pendingPayments,
    },
  ].filter((x) => x.value > 0);

  const attentionTotal = attentionItems.reduce((s, x) => s + x.value, 0);

  return (
    <div className="dash-charts">
      {attentionTotal > 0 ? (
        <div className="attention-strip">
          <div className="attention-strip-label">
            <span className="attention-pulse" />
            يحتاج انتباهك · {attentionTotal}
          </div>
          <div className="attention-actions">
            {attentionItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className="attention-chip"
                onClick={() => onNavigate?.(item.key)}
              >
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="attention-strip attention-strip-ok">
          <span className="attention-ok-dot" />
          لا يوجد عناصر معلّقة — التطبيق على ما يرام
        </div>
      )}

      <div className="revenue-banner">
        <div className="revenue-banner-main">
          <span className="revenue-kicker">إيراد التطبيق · هذا الشهر</span>
          <strong className="revenue-amount">
            {Number(stats.monthRevenue).toLocaleString('ar-EG')}
            <small> ج.م</small>
          </strong>
          <div className="revenue-split">
            <span>
              تحصيل <b>{Number(stats.monthGross ?? 0).toLocaleString('ar-EG')}</b>
            </span>
            <span className="revenue-split-dot" />
            <span>
              مستحقات معلمين <b>{Number(stats.monthTeacherDues ?? 0).toLocaleString('ar-EG')}</b>
            </span>
            <span className="revenue-split-dot" />
            <span>
              عمولة <b>{stats.commissionPercent ?? 16}%</b>
            </span>
          </div>
        </div>
      </div>

      <div className="metric-row">
        <div className="metric-tile">
          <span className="metric-label">الطلاب</span>
          <strong className="metric-value">{stats.students}</strong>
        </div>
        <div className="metric-tile">
          <span className="metric-label">المعلمون</span>
          <strong className="metric-value">{stats.teachers}</strong>
        </div>
        <div className="metric-tile metric-tile-accent">
          <span className="metric-label">اشتراكات نشطة</span>
          <strong className="metric-value" style={{ color: C.emerald }}>
            {stats.activeSubscriptions}
          </strong>
        </div>
        <button
          type="button"
          className="metric-tile metric-tile-link"
          onClick={() => onNavigate?.('subscriptions')}
        >
          <span className="metric-label">عرض الاشتراكات</span>
          <strong className="metric-link">←</strong>
        </button>
      </div>

      <div className="charts-layout">
        <div className="card chart-card chart-card-main">
          <div className="chart-head">
            <h3 className="chart-title">مقارنة المؤشرات</h3>
          </div>
          <ComparisonBars items={overview} />
        </div>

        <div className="status-stack">
          <div className="card chart-card">
            <div className="chart-head chart-head-row">
              <div>
                <h3 className="chart-title">المعلمون</h3>
                <p className="chart-sub">{teachers.length} ملف</p>
              </div>
              <button type="button" className="ghost-link" onClick={() => onNavigate?.('teachers')}>
                عرض
              </button>
            </div>
            <StatusRows items={teacherRows} />
          </div>

          <div className="card chart-card">
            <div className="chart-head chart-head-row">
              <div>
                <h3 className="chart-title">المدفوعات</h3>
                <p className="chart-sub">{payments.length} عملية</p>
              </div>
              <button type="button" className="ghost-link" onClick={() => onNavigate?.('payments')}>
                عرض
              </button>
            </div>
            <StatusRows items={paymentRows} />
          </div>

          <div className="card chart-card">
            <div className="chart-head chart-head-row">
              <div>
                <h3 className="chart-title">الاشتراكات</h3>
                <p className="chart-sub">{subs.length} اشتراك</p>
              </div>
              <button
                type="button"
                className="ghost-link"
                onClick={() => onNavigate?.('subscriptions')}
              >
                عرض
              </button>
            </div>
            <StatusRows items={subRows} />
          </div>
        </div>
      </div>
    </div>
  );
}
