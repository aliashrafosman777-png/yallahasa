import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { API_BASE_URL, getApiErrorMessage } from './api';
import { resolvePublicMediaUrl } from './publicMediaUrl';
import { normalizeWhatsAppDigits, phoneValidationError } from './supportWhatsApp';
import { formatDateTimeCairo } from './formatDateTime';
import { showToast } from './toast';
import { FinancialSummaryPanel } from './FinancialSummaryPanel';
import {
  SETTINGS_COMMISSION,
  SETTINGS_INSTAPAY,
  SETTINGS_SUPPORT_WHATSAPP,
  SETTINGS_VODAFONE_CASH,
  approveTeacher,
  fetchAdminSchoolYears,
  fetchAdminSchoolTypes,
  fetchBookOrders,
  fetchBooks,
  fetchChangeRequests,
  fetchCheckouts,
  fetchDashboardStats,
  fetchFeaturedPlans,
  fetchFreeSessions,
  fetchPayments,
  fetchSetting,
  fetchSubscriptions,
  cancelSubscription,
  fetchSubscriptionCancelRequests,
  reviewSubscriptionCancelRequest,
  fetchSubscriptionRefunds,
  markSubscriptionRefundPaid,
  fetchAdminSessions,
  fetchTeacherBalances,
  fetchTeacherDetail,
  fetchTeacherPayouts,
  fetchTeacherDeductions,
  fetchTeachers,
  fetchUsers,
  reviewBook as apiReviewBook,
  reviewBookOrder as apiReviewBookOrder,
  reviewChangeRequest,
  reviewFreeSession as apiReviewFreeSession,
  reviewPayment as apiReviewPayment,
  createTeacherPayout,
  createTeacherDeduction,
  setUserActive,
  updateSetting,
  updateTeacher,
  uploadTeacherPortfolio,
  type AdminSubscriptionCancelRequest,
  type AdminSubscriptionRefund,
} from './adminApi';
import { CatalogPanel } from './CatalogPanel';
import { FaqPanel } from './FaqPanel';
import {
  ADMIN_SESSION_STATUS_FILTERS,
  filterSessionsByStatus,
  isAdminSessionStatusFilter,
  resolveSessionChipFromFocus,
} from './adminSessionFilters';
import { WhatsAppPhoneLink } from './WhatsAppPhoneLink';
import { confirmAction } from './confirmAction';
import { useCountries } from './useCountries';
import {
  bookOrderStatusLabel,
  bookStatusLabel,
  changeRequestStatusLabel,
  checkoutStatusLabel,
  classSessionStatusLabel,
  featuredPlanStatusLabel,
  freeSessionStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  subscriptionStatusLabel,
  teacherApprovalLabel,
  userActiveLabel,
} from './statusLabels';
import { DashboardCharts } from './DashboardCharts';
import { NotificationsPage, type AdminNotification } from './NotificationsPage';
import { MultiSelectDropdown, SingleSelectDropdown } from './SelectDropdown';
import { DatePicker, TimePicker } from './DateTimePickers';
import type {
  AdminChangeRequest,
  AdminCheckout,
  AdminClassSession,
  AdminFeaturedPlan,
  AdminSubscription,
  AdminTeacherListItem,
  BookOrder,
  CatalogSchoolType,
  DashboardStats,
  FreeSessionRequest,
  PaymentAdmin,
  SubjectOffer,
  TeacherBalance,
  TeacherBook,
  TeacherDeduction,
  TeacherPayout,
  UserAdmin,
} from './types';

/** 0=Sunday..6=Saturday — matches backend `WeekDays` / .NET `DayOfWeek`. */
const WEEKDAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const weekDayLabel = (day: number | string | null | undefined): string => {
  if (day === null || day === undefined || day === '') return '—';
  const i = Number(day);
  return i >= 0 && i <= 6 ? WEEKDAY_NAMES_AR[i] : '—';
};

type EditSubjectOffer = {
  /** Stable client key so label edits don't break patching. */
  uid: string;
  gradeName: string;
  subjectName: string;
  curriculumCountryCode?: string;
  currencyCode?: string;
  offerLabel: string;
  offerOneToOne: boolean;
  oneToOnePrice: string;
  /** '' | '0'..'6' (Sunday..Saturday) */
  oneToOneDayOfWeek: string;
  oneToOneTime: string;
  oneToOneDayOfWeek2: string;
  oneToOneTime2: string;
  offerGroup: boolean;
  groupPrice: string;
  groupDayOfWeek: string;
  groupTime: string;
  groupDayOfWeek2: string;
  groupTime2: string;
};

const AUTO_OFFER_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];

function newOfferUid() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `o-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function nextAdminOfferLabel(existing: { offerLabel: string }[]) {
  const used = new Set(existing.map((e) => (e.offerLabel || '').trim()).filter(Boolean));
  for (const label of AUTO_OFFER_LABELS) {
    if (!used.has(label)) return label;
  }
  return `عرض${used.size + 1}`;
}

function distinctSubjectNames(offers: { subjectName: string }[]) {
  return Array.from(new Set(offers.map((o) => o.subjectName).filter(Boolean)));
}

function emptyEditSubjectOffer(
  gradeName: string,
  subjectName: string,
  defaults?: {
    offerLabel?: string;
    offerOneToOne?: boolean;
    oneToOnePrice?: string;
    offerGroup?: boolean;
    groupPrice?: string;
    curriculumCountryCode?: string;
    currencyCode?: string;
  }
): EditSubjectOffer {
  return {
    uid: newOfferUid(),
    gradeName,
    subjectName,
    curriculumCountryCode: defaults?.curriculumCountryCode,
    currencyCode: defaults?.currencyCode,
    offerLabel: defaults?.offerLabel ?? '',
    offerOneToOne: defaults?.offerOneToOne ?? true,
    oneToOnePrice: defaults?.oneToOnePrice ?? '200',
    oneToOneDayOfWeek: '',
    oneToOneTime: '',
    oneToOneDayOfWeek2: '',
    oneToOneTime2: '',
    offerGroup: defaults?.offerGroup ?? false,
    groupPrice: defaults?.groupPrice ?? '80',
    groupDayOfWeek: '',
    groupTime: '',
    groupDayOfWeek2: '',
    groupTime2: '',
  };
}

function mapApiOfferToEdit(o: SubjectOffer, gradeName: string): EditSubjectOffer {
  return {
    uid: newOfferUid(),
    gradeName,
    subjectName: o.subjectName,
    curriculumCountryCode: o.curriculumCountryCode || 'EG',
    currencyCode: o.currencyCode || 'EGP',
    offerLabel: (o.offerLabel || '').trim(),
    offerOneToOne: !!o.offerOneToOne,
    oneToOnePrice: o.oneToOnePrice != null ? String(o.oneToOnePrice) : '',
    oneToOneDayOfWeek:
      o.oneToOneDayOfWeek === null || o.oneToOneDayOfWeek === undefined ? '' : String(o.oneToOneDayOfWeek),
    oneToOneTime: o.oneToOneTime || '',
    oneToOneDayOfWeek2:
      o.oneToOneDayOfWeek2 === null || o.oneToOneDayOfWeek2 === undefined
        ? ''
        : String(o.oneToOneDayOfWeek2),
    oneToOneTime2: o.oneToOneTime2 || '',
    offerGroup: !!o.offerGroup,
    groupPrice: o.groupPrice != null ? String(o.groupPrice) : '',
    groupDayOfWeek: o.groupDayOfWeek === null || o.groupDayOfWeek === undefined ? '' : String(o.groupDayOfWeek),
    groupTime: o.groupTime || '',
    groupDayOfWeek2:
      o.groupDayOfWeek2 === null || o.groupDayOfWeek2 === undefined ? '' : String(o.groupDayOfWeek2),
    groupTime2: o.groupTime2 || '',
  };
}

/** Display line: grade · subject · prices (grade omitted when missing). */
function formatSubjectOfferLine(o: {
  gradeName?: string | null;
  subjectName?: string | null;
  currencyCode?: string | null;
  offerOneToOne?: boolean;
  oneToOnePrice?: number | string | null;
  oneToOneDayOfWeek?: number | string | null;
  oneToOneTime?: string | null;
  oneToOneDayOfWeek2?: number | string | null;
  oneToOneTime2?: string | null;
  offerGroup?: boolean;
  groupPrice?: number | string | null;
  groupDayOfWeek?: number | string | null;
  groupTime?: string | null;
  groupDayOfWeek2?: number | string | null;
  groupTime2?: string | null;
}): string {
  const subjectShort = o.subjectName?.split(' / ')[0] || o.subjectName || '—';
  const bits = [[o.gradeName, subjectShort].filter(Boolean).join(' · ') || subjectShort];
  if (o.offerOneToOne) {
    let s = `خاصة ${o.oneToOnePrice ?? ''} ${o.currencyCode || 'EGP'}`;
    if (o.oneToOneTime) s += ` (${weekDayLabel(o.oneToOneDayOfWeek)} ${o.oneToOneTime})`;
    if (o.oneToOneTime2) s += ` + (${weekDayLabel(o.oneToOneDayOfWeek2)} ${o.oneToOneTime2})`;
    bits.push(s);
  }
  if (o.offerGroup) {
    let s = `جماعية ${o.groupPrice ?? ''} ${o.currencyCode || 'EGP'}`;
    if (o.groupTime) s += ` (${weekDayLabel(o.groupDayOfWeek)} ${o.groupTime})`;
    if (o.groupTime2) s += ` + (${weekDayLabel(o.groupDayOfWeek2)} ${o.groupTime2})`;
    bits.push(s);
  }
  return bits.join(' · ');
}

type BookPreview =
  | { kind: 'book'; book: TeacherBook }
  | { kind: 'order'; order: BookOrder };

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function displayFileName(name?: string | null) {
  if (!name) return 'ملف مرفق';
  try {
    return decodeURIComponent(name.replace(/\+/g, ' '));
  } catch {
    return name;
  }
}

function ModalKv({ label, value, ltr }: { label: string; value?: ReactNode; ltr?: boolean }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="modal-kv">
      <span className="modal-kv-label">{label}</span>
      <span className="modal-kv-value" dir={ltr ? 'ltr' : undefined}>
        {value}
      </span>
    </div>
  );
}

function resolveApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = API_BASE_URL.replace(/\/+$/, '');
  return `${base}/${String(pathOrUrl).replace(/^\/+/, '')}`;
}

/** Open/download book files via auth-gated API (Bearer). Public /uploads/books is disabled. */
async function openOrDownloadBookFile(
  fileUrl?: string | null,
  fileName?: string | null,
  mode: 'open' | 'download' = 'open'
) {
  if (!fileUrl) return;
  const absolute = resolveApiUrl(fileUrl);
  const token = localStorage.getItem('yallahesa_admin_token');

  const isSecureApi = /\/api\/books\/(?:orders\/)?[^/]+\/file\/?$/i.test(absolute);
  try {
    if (isSecureApi) {
      const res = await fetch(absolute, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        showToast(res.status === 404 ? 'ملف الملزمة غير متاح على الخادم' : 'تعذر فتح ملف الملزمة');
        return;
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      if (mode === 'download' && fileName) a.download = displayFileName(fileName);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }

    // Legacy absolute/public URLs — books should not hit this path.
    const a = document.createElement('a');
    a.href = absolute;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (mode === 'download' && fileName) a.download = displayFileName(fileName);
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    showToast('تعذر فتح ملف الملزمة');
  }
}

function buildBookDownloadText(book: {
  title: string;
  description?: string | null;
  teacherName?: string | null;
  subjectName?: string | null;
  gradeName?: string | null;
  schoolTypeName?: string | null;
  countryCode?: string | null;
  price?: number | null;
  priceCurrency?: string | null;
  coverImageUrl?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  status?: string | null;
  adminNote?: string | null;
}) {
  return [
    '—— Yalla Hesa · بيانات الملزمة ——',
    `العنوان: ${book.title || '—'}`,
    `الوصف: ${book.description || '—'}`,
    `المعلم: ${book.teacherName || '—'}`,
    `المادة: ${book.subjectName || '—'}`,
    `السنة الدراسية: ${book.gradeName || '—'}`,
    `نوع المدرسة: ${book.schoolTypeName || '—'}`,
    `الدولة: ${book.countryCode || '—'}`,
    `السعر: ${book.price != null ? `${book.price} ${book.priceCurrency || 'EGP'}` : '—'}`,
    `الحالة: ${book.status || '—'}`,
    `ملاحظة الإدارة: ${book.adminNote || '—'}`,
    `الغلاف: ${book.coverImageUrl || '—'}`,
    `ملف الملزمة: ${book.fileName || '—'}`,
    `رابط الملف: ${book.fileUrl || '—'}`,
    `تاريخ التحميل: ${new Date().toISOString()}`,
  ].join('\n');
}

function buildBookOrderDownloadText(order: BookOrder) {
  return [
    '—— Yalla Hesa · شراء ملزمة ——',
    `رقم الطلب: ${order.id}`,
    `حالة الطلب: ${bookOrderStatusLabel(order.status)}`,
    `الطالب: ${order.studentName}`,
    `المعلم: ${order.teacherName}`,
    `طريقة الدفع: ${paymentMethodLabel(order.paymentMethod)}`,
    `رقم المحوّل: ${order.senderNumber}`,
    `المبلغ: ${order.amount} ج.م`,
    `سعر المنهج: ${order.localAmount ?? order.bookPrice ?? '—'} ${order.localCurrency || order.bookPriceCurrency || 'EGP'}`,
    `عمولة التطبيق: ${order.platformFee != null ? order.platformFee : '—'}`,
    `صافي المعلم: ${order.teacherNet != null ? order.teacherNet : '—'}`,
    `نسبة العمولة: ${order.commissionPercent != null ? `${order.commissionPercent}%` : '—'}`,
    `تاريخ الطلب: ${order.createdAt}`,
    `تاريخ التأكيد: ${order.confirmedAt || '—'}`,
    '',
    buildBookDownloadText({
      title: order.bookTitle,
      description: order.bookDescription,
      teacherName: order.teacherName,
      subjectName: order.bookSubjectName,
      gradeName: order.bookGradeName,
      schoolTypeName: order.bookSchoolTypeName,
      countryCode: order.bookCountryCode,
      price: order.bookPrice ?? order.amount,
      priceCurrency: order.bookPriceCurrency || order.localCurrency,
      coverImageUrl: order.bookCoverImageUrl,
      fileUrl: order.bookFileUrl,
      fileName: order.bookFileName,
      status: order.status,
      adminNote: order.adminNote,
    }),
  ].join('\n');
}

function safeDownloadName(title: string, suffix: string) {
  const base = String(title || 'book')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim()
    .slice(0, 60);
  return `${base || 'book'}_${suffix}.txt`;
}

type Tab =
  | 'dashboard'
  | 'notifications'
  | 'finance'
  | 'payments'
  | 'teacherMoney'
  | 'teachers'
  | 'changes'
  | 'catalog'
  | 'users'
  | 'subscriptions'
  | 'subCancels'
  | 'studentRefunds'
  | 'sessions'
  | 'settings'
  | 'faq'
  | 'freeSessions'
  | 'books'
  | 'bookOrders'
  | 'checkouts'
  | 'featuredPlans';

type MoneyFilter = 'all' | 'unpaid' | 'paid' | 'hasPending';

type PayoutForm = {
  teacherProfileId: string;
  fullName: string;
  payoutNumber: string;
  balanceDue: number;
  amount: string;
  note: string;
  transferFile: File | null;
  transferPreview: string | null;
  saving: boolean;
  history: TeacherPayout[];
  historyLoading: boolean;
};

type DeductionForm = {
  teacherProfileId: string;
  fullName: string;
  balanceDue: number;
  amount: string;
  reason: string;
  type: 'Absence' | 'Warning' | 'Adjustment';
  saving: boolean;
  history: TeacherDeduction[];
  historyLoading: boolean;
};

type StudentRefundForm = {
  refund: AdminSubscriptionRefund;
  amount: string;
  note: string;
  transferFile: File | null;
  transferPreview: string | null;
  saving: boolean;
};

type EditForm = {
  id: string;
  fullName: string;
  phone: string;
  profileAvatarUrl: string;
  portfolioImageUrl: string;
  langTrack: string;
  bio: string;
  payoutNumber: string;
  videoUrl: string;
  subjects: string[];
  subjectOffers: EditSubjectOffer[];
  countryCodes: string[];
  offerOneToOne: boolean;
  oneToOnePrice: string;
  offerGroup: boolean;
  groupPrice: string;
  adminNote: string;
  isAvailable: boolean;
  gradeRows: {
    gradeName: string;
    label: string;
    countryCode: string;
    currencyCode: string;
    isEnabled: boolean;
    monthlyPrice: string;
    startDate: string | null;
  }[];
  teachingStartsOn: string;
  teachingEndsOn: string;
  isApproved: boolean;
  rating: number;
  reviewsCount: number;
  reviews: { id: string; studentName: string; stars: number; comment?: string | null; createdAt: string }[];
  sessionReviews: {
    id: string;
    studentName: string;
    subjectName?: string | null;
    sessionNumber: number;
    scheduledAt: string;
    stars: number;
    comment?: string | null;
    createdAt: string;
  }[];
};

function EmptyTable({ text }: { text: string }) {
  return (
    <div className="empty-state compact">
      <p>{text}</p>
    </div>
  );
}

export function Dashboard({
  onLogout,
  notifications = [],
  unreadCount = 0,
  onRefreshNotifications,
  onNotificationsUnreadFilter,
}: {
  onLogout: () => void;
  notifications?: AdminNotification[];
  unreadCount?: number;
  onRefreshNotifications?: () => void;
  onNotificationsUnreadFilter?: (unreadOnly: boolean) => void;
}) {
  const [tab, setTabState] = useState<Tab>('dashboard');
  const countries = useCountries();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [payments, setPayments] = useState<PaymentAdmin[]>([]);
  const [teacherBalances, setTeacherBalances] = useState<TeacherBalance[]>([]);
  const [moneyRows, setMoneyRows] = useState<TeacherBalance[]>([]);
  const [moneyFilter, setMoneyFilter] = useState<MoneyFilter>('all');
  const [moneyQuery, setMoneyQuery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [freeSessionStatus, setFreeSessionStatus] = useState('all');
  const [bookStatus, setBookStatus] = useState('all');
  const [bookOrderStatus, setBookOrderStatus] = useState('all');
  const [changeStatus, setChangeStatus] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [payoutForm, setPayoutForm] = useState<PayoutForm | null>(null);
  const [deductionForm, setDeductionForm] = useState<DeductionForm | null>(null);
  const [teachers, setTeachers] = useState<AdminTeacherListItem[]>([]);
  const [users, setUsers] = useState<UserAdmin[]>([]);
  const [subs, setSubs] = useState<AdminSubscription[]>([]);
  const [classSessions, setClassSessions] = useState<AdminClassSession[]>([]);
  const [sessionStatus, setSessionStatus] = useState('all');
  /** Keeps notification deep-link row included across chip refetches. */
  const [sessionFocusId, setSessionFocusId] = useState<string | null>(null);
  const [changes, setChanges] = useState<AdminChangeRequest[]>([]);
  const [subCancelStatus, setSubCancelStatus] = useState<'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [subCancels, setSubCancels] = useState<AdminSubscriptionCancelRequest[]>([]);
  const [studentRefundStatus, setStudentRefundStatus] = useState<'Pending' | 'Paid' | 'all'>('Pending');
  const [studentRefunds, setStudentRefunds] = useState<AdminSubscriptionRefund[]>([]);
  const [studentRefundForm, setStudentRefundForm] = useState<StudentRefundForm | null>(null);
  const [freeSessions, setFreeSessions] = useState<FreeSessionRequest[]>([]);
  const [books, setBooks] = useState<TeacherBook[]>([]);
  const [bookOrders, setBookOrders] = useState<BookOrder[]>([]);
  const [checkouts, setCheckouts] = useState<AdminCheckout[]>([]);
  const [featuredPlans, setFeaturedPlans] = useState<AdminFeaturedPlan[]>([]);
  const [instaPay, setInstaPay] = useState('');
  const [vodafoneCash, setVodafoneCash] = useState('');
  const [supportWhatsApp, setSupportWhatsApp] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('16');
  const [edit, setEdit] = useState<EditForm | null>(null);
  const [bookPreview, setBookPreview] = useState<BookPreview | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [catalogTypes, setCatalogTypes] = useState<CatalogSchoolType[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    if (next !== 'sessions') setSessionFocusId(null);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', next);
    const qs = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}?${qs}${window.location.hash || ''}`);
  }, []);

  const validTabs = useMemo(
    () =>
      new Set<Tab>([
        'dashboard',
        'notifications',
        'finance',
        'payments',
        'teacherMoney',
        'teachers',
        'changes',
        'catalog',
        'users',
        'subscriptions',
        'subCancels',
        'studentRefunds',
        'sessions',
        'settings',
        'faq',
        'freeSessions',
        'books',
        'bookOrders',
        'checkouts',
        'featuredPlans',
      ]),
    []
  );

  const applyNavDetail = useCallback(
    (detail: Record<string, string>) => {
      const nextTab = detail.tab as Tab | undefined;
      if (nextTab && validTabs.has(nextTab)) setTabState(nextTab);

      const paymentId = detail.paymentId || '';
      const teacherId = detail.teacherId || '';
      const changeRequestId = detail.changeRequestId || '';
      const subscriptionId = detail.subscriptionId || '';
      const freeSessionRequestId = detail.freeSessionRequestId || '';
      const bookId = detail.bookId || '';
      const bookOrderId = detail.bookOrderId || '';
      const sessionId = detail.sessionId || '';
      const cancelRequestId = detail.cancelRequestId || '';
      const refundId = detail.refundId || '';
      const target =
        paymentId ||
        teacherId ||
        changeRequestId ||
        cancelRequestId ||
        refundId ||
        subscriptionId ||
        freeSessionRequestId ||
        bookId ||
        bookOrderId ||
        sessionId ||
        null;
      setFocusId(target);
      if (sessionId && nextTab === 'sessions') {
        const fromRoute = detail.sessionStatus || '';
        const routedStatus = isAdminSessionStatusFilter(fromRoute) ? fromRoute : 'all';
        setSessionFocusId(sessionId);
        setSessionStatus(routedStatus);
        // load() may have used a stale filter — refetch, then align chip to real DB status.
        void fetchAdminSessions(routedStatus, sessionId)
          .then(async (rows) => {
            const realStatus = resolveSessionChipFromFocus(rows, sessionId, routedStatus);
            let nextRows = filterSessionsByStatus(rows, realStatus);
            if (realStatus !== routedStatus) {
              setSessionStatus(realStatus);
              nextRows = filterSessionsByStatus(
                await fetchAdminSessions(realStatus, sessionId),
                realStatus
              );
            }
            setClassSessions(nextRows);
          })
          .catch(() => undefined);
      } else if (nextTab && nextTab !== 'sessions') {
        setSessionFocusId(null);
      }
      if (cancelRequestId && nextTab === 'subCancels') {
        setSubCancelStatus('Pending');
      }
      if (refundId && nextTab === 'studentRefunds') {
        setStudentRefundStatus('Pending');
      }

      if (target) {
        const tryScroll = (attemptsLeft: number) => {
          const el = document.getElementById(`admin-row-${target}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          if (attemptsLeft > 0) {
            window.setTimeout(() => tryScroll(attemptsLeft - 1), 120);
          }
        };
        // Row may appear only after tab paint / post-refetch state commit.
        window.setTimeout(() => tryScroll(10), 80);
      }
    },
    [validTabs]
  );

  const load = async () => {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([
        fetchDashboardStats(),
        fetchPayments(paymentStatus),
        fetchTeachers(),
        fetchUsers(),
        fetchSubscriptions(),
        fetchAdminSessions(sessionStatus, sessionFocusId || undefined),
        fetchSetting(SETTINGS_INSTAPAY),
        fetchSetting(SETTINGS_VODAFONE_CASH),
        fetchSetting(SETTINGS_COMMISSION),
        fetchChangeRequests(changeStatus),
        fetchAdminSchoolTypes({ includeInactive: false }),
        fetchFreeSessions(freeSessionStatus),
        fetchBooks(bookStatus),
        fetchBookOrders(bookOrderStatus),
        fetchTeacherBalances(),
        fetchSetting(SETTINGS_SUPPORT_WHATSAPP),
        fetchSubscriptionCancelRequests(subCancelStatus),
        fetchSubscriptionRefunds(studentRefundStatus),
      ]);

      const labels = [
        'المؤشرات',
        'المدفوعات',
        'المعلمون',
        'المستخدمون',
        'الاشتراكات',
        'الحصص',
        'InstaPay',
        'فودافون كاش',
        'العمولة',
        'طلبات التعديل',
        'الكتالوج',
        'التجارب المجانية',
        'الملازم',
        'مشتريات الملازم',
        'مستحقات المعلمين',
        'واتساب الدعم',
        'طلبات إلغاء الاشتراك',
        'استردادات الطلاب',
      ];

      const value = <T,>(i: number): T | undefined =>
        settled[i].status === 'fulfilled' ? (settled[i] as PromiseFulfilledResult<T>).value : undefined;

      const d = value<DashboardStats>(0);
      if (d) setStats(d);
      setPayments(value<PaymentAdmin[]>(1) || []);
      setTeachers(value<AdminTeacherListItem[]>(2) || []);
      setUsers(value<UserAdmin[]>(3) || []);
      setSubs(value<AdminSubscription[]>(4) || []);
      setClassSessions(filterSessionsByStatus(value<AdminClassSession[]>(5) || [], sessionStatus));
      setInstaPay(value<{ value?: string | null }>(6)?.value || '');
      setVodafoneCash(value<{ value?: string | null }>(7)?.value || '');
      setCommissionPercent(
        value<{ value?: string | null }>(8)?.value || String(d?.commissionPercent ?? 16)
      );
      setChanges(value<AdminChangeRequest[]>(9) || []);
      setCatalogTypes(value<CatalogSchoolType[]>(10) || []);
      setFreeSessions(value<FreeSessionRequest[]>(11) || []);
      setBooks(value<TeacherBook[]>(12) || []);
      setBookOrders(value<BookOrder[]>(13) || []);
      const balances = value<TeacherBalance[]>(14) || [];
      setTeacherBalances(balances);
      setSupportWhatsApp(value<{ value?: string | null }>(15)?.value || '');
      setSubCancels(value<AdminSubscriptionCancelRequest[]>(16) || []);
      setStudentRefunds(value<AdminSubscriptionRefund[]>(17) || []);
      if (moneyFilter === 'all' && !moneyQuery.trim()) {
        setMoneyRows(balances);
      } else {
        try {
          setMoneyRows(await fetchTeacherBalances(moneyFilter, moneyQuery));
        } catch {
          setMoneyRows(balances);
        }
      }

      const failed = settled
        .map((r, i) => (r.status === 'rejected' ? labels[i] : null))
        .filter(Boolean);
      if (failed.length) {
        showToast(`تعذر تحميل: ${failed.join(' · ')}`, 'err');
      }
    } finally {
      setLoading(false);
    }
  };

  const editorSchoolTypes = useMemo(() => {
    if (!edit) return [] as CatalogSchoolType[];
    const codes = edit.countryCodes.length ? edit.countryCodes : ['EG'];
    return catalogTypes.filter((t) => codes.includes(t.countryCode));
  }, [edit, catalogTypes]);

  const editorSubjectOptions = useMemo(() => {
    if (!edit) return [] as string[];
    const matched = editorSchoolTypes.find(
      (t) =>
        t.displayName === edit.langTrack ||
        t.nameAr === edit.langTrack ||
        edit.langTrack.includes(t.nameAr)
    );
    const source = matched ? [matched] : editorSchoolTypes;
    const names = new Set<string>();
    source.forEach((t) => t.subjects?.filter((s) => s.isActive !== false).forEach((s) => names.add(s.displayName || `${s.nameAr} / ${s.nameEn}`)));
    // Keep already-selected subjects visible even if catalog changed
    edit.subjects.forEach((s) => names.add(s));
    edit.subjectOffers.forEach((o) => {
      if (o.subjectName) names.add(o.subjectName);
    });
    return Array.from(names);
  }, [edit, editorSchoolTypes]);

  useEffect(() => {
    const onNav = (ev: Event) => {
      const detail = ((ev as CustomEvent).detail || {}) as Record<string, string>;
      // Soft tab switch alone keeps stale in-memory lists — refetch then focus the row.
      void load()
        .catch(() => showToast('تعذر تحميل البيانات', 'err'))
        .finally(() => applyNavDetail(detail));
    };
    window.addEventListener('yallahesa:notification-nav', onNav);

    // Cold deep-link: wait for first load so focus/scroll can find the row.
    void load()
      .catch(() => showToast('تعذر تحميل البيانات', 'err'))
      .finally(() => {
        const params = new URLSearchParams(window.location.search);
        applyNavDetail(Object.fromEntries(params.entries()));
      });

    return () => window.removeEventListener('yallahesa:notification-nav', onNav);
  }, [applyNavDetail]);

  const reviewPayment = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'تأكيد الدفع؟' : 'رفض الدفع؟',
      message: approve
        ? 'سيتم تفعيل الاشتراك وخصم عمولة التطبيق.'
        : 'سيتم رفض التحويل وإبقاء الاشتراك مرفوضاً.',
      confirmLabel: approve ? 'تأكيد' : 'رفض',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await apiReviewPayment(id, approve, approve ? 'تم التأكيد' : 'مرفوض');
      showToast(approve ? 'تم تأكيد الدفع' : 'تم رفض الدفع');
      await load();
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة الدفع'), 'err');
    }
  };

  const paymentStatusBoot = useRef(true);
  useEffect(() => {
    if (paymentStatusBoot.current) {
      paymentStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchPayments(paymentStatus)
      .then((rows) => {
        if (!cancelled) setPayments(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل المدفوعات'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [paymentStatus]);

  const freeSessionStatusBoot = useRef(true);
  useEffect(() => {
    if (freeSessionStatusBoot.current) {
      freeSessionStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchFreeSessions(freeSessionStatus)
      .then((rows) => {
        if (!cancelled) setFreeSessions(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل التجارب'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [freeSessionStatus]);

  const sessionStatusBoot = useRef(true);
  useEffect(() => {
    if (sessionStatusBoot.current) {
      sessionStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchAdminSessions(sessionStatus, sessionFocusId || undefined)
      .then((rows) => {
        if (!cancelled) setClassSessions(filterSessionsByStatus(rows, sessionStatus));
      })
      .catch(() => {
        if (!cancelled) showToast('تعذر تحميل الحصص', 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [sessionStatus, sessionFocusId]);

  const visibleClassSessions = useMemo(
    () => filterSessionsByStatus(classSessions, sessionStatus),
    [classSessions, sessionStatus]
  );

  const bookStatusBoot = useRef(true);
  useEffect(() => {
    if (bookStatusBoot.current) {
      bookStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchBooks(bookStatus)
      .then((rows) => {
        if (!cancelled) setBooks(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل الملازم'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [bookStatus]);

  const bookOrderStatusBoot = useRef(true);
  useEffect(() => {
    if (bookOrderStatusBoot.current) {
      bookOrderStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchBookOrders(bookOrderStatus)
      .then((rows) => {
        if (!cancelled) setBookOrders(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل المشتريات'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [bookOrderStatus]);

  const changeStatusBoot = useRef(true);
  useEffect(() => {
    if (changeStatusBoot.current) {
      changeStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchChangeRequests(changeStatus)
      .then((rows) => {
        if (!cancelled) setChanges(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل طلبات التعديل'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [changeStatus]);

  const subCancelStatusBoot = useRef(true);
  useEffect(() => {
    if (subCancelStatusBoot.current) {
      subCancelStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchSubscriptionCancelRequests(subCancelStatus)
      .then((rows) => {
        if (!cancelled) setSubCancels(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل طلبات إلغاء الاشتراك'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [subCancelStatus]);

  const studentRefundStatusBoot = useRef(true);
  useEffect(() => {
    if (studentRefundStatusBoot.current) {
      studentRefundStatusBoot.current = false;
      return;
    }
    let cancelled = false;
    fetchSubscriptionRefunds(studentRefundStatus)
      .then((rows) => {
        if (!cancelled) setStudentRefunds(rows);
      })
      .catch((e: unknown) => {
        if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل استردادات الطلاب'), 'err');
      });
    return () => {
      cancelled = true;
    };
  }, [studentRefundStatus]);

  const moneyFilterBoot = useRef(true);
  useEffect(() => {
    if (moneyFilterBoot.current) {
      moneyFilterBoot.current = false;
      return;
    }
    let cancelled = false;
    const delay = moneyQuery.trim() ? 300 : 0;
    const handle = window.setTimeout(() => {
      fetchTeacherBalances(moneyFilter, moneyQuery)
        .then((rows) => {
          if (!cancelled) setMoneyRows(rows);
        })
        .catch((e: unknown) => {
          if (!cancelled) showToast(getApiErrorMessage(e, 'تعذر تحميل المستحقات'), 'err');
        });
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [moneyFilter, moneyQuery]);

  const openPayoutForm = (b: TeacherBalance) => {
    setPayoutForm({
      teacherProfileId: b.teacherProfileId,
      fullName: b.fullName,
      payoutNumber: b.payoutNumber || '',
      balanceDue: b.balanceDue,
      amount: b.balanceDue > 0 ? String(Number(b.balanceDue.toFixed(2))) : '',
      note: '',
      transferFile: null,
      transferPreview: null,
      saving: false,
      history: [],
      historyLoading: true,
    });
    void fetchTeacherPayouts(b.teacherProfileId)
      .then((rows) =>
        setPayoutForm((prev) =>
          prev && prev.teacherProfileId === b.teacherProfileId
            ? { ...prev, history: rows, historyLoading: false }
            : prev
        )
      )
      .catch(() =>
        setPayoutForm((prev) =>
          prev && prev.teacherProfileId === b.teacherProfileId
            ? { ...prev, history: [], historyLoading: false }
            : prev
        )
      );
  };

  const openDeductionForm = (b: TeacherBalance) => {
    setDeductionForm({
      teacherProfileId: b.teacherProfileId,
      fullName: b.fullName,
      balanceDue: b.balanceDue,
      amount: '',
      reason: 'خصم بسبب التغيب عن حصة',
      type: 'Absence',
      saving: false,
      history: [],
      historyLoading: true,
    });
    void fetchTeacherDeductions(b.teacherProfileId)
      .then((rows) =>
        setDeductionForm((prev) =>
          prev && prev.teacherProfileId === b.teacherProfileId
            ? { ...prev, history: rows, historyLoading: false }
            : prev
        )
      )
      .catch(() =>
        setDeductionForm((prev) =>
          prev && prev.teacherProfileId === b.teacherProfileId
            ? { ...prev, history: [], historyLoading: false }
            : prev
        )
      );
  };

  const closePayoutForm = () => {
    setPayoutForm((prev) => {
      if (prev?.transferPreview) URL.revokeObjectURL(prev.transferPreview);
      return null;
    });
  };

  const openStudentRefundForm = (r: AdminSubscriptionRefund) => {
    setStudentRefundForm({
      refund: r,
      amount: r.dueAmount > 0 ? String(Number(Number(r.dueAmount).toFixed(2))) : '',
      note: '',
      transferFile: null,
      transferPreview: null,
      saving: false,
    });
  };

  const closeStudentRefundForm = () => {
    setStudentRefundForm((prev) => {
      if (prev?.transferPreview) URL.revokeObjectURL(prev.transferPreview);
      return null;
    });
  };

  const submitStudentRefundPaid = async () => {
    if (!studentRefundForm) return;
    const amount = Number(String(studentRefundForm.amount).replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('أدخل مبلغاً صالحاً أكبر من صفر', 'err');
      return;
    }
    if (amount > Number(studentRefundForm.refund.dueAmount) + 0.009) {
      showToast('المبلغ أكبر من مستحق الاسترجاع', 'err');
      return;
    }
    if (!studentRefundForm.transferFile) {
      showToast('أضف صورة إثبات التحويل', 'err');
      return;
    }
    setStudentRefundForm((prev) => (prev ? { ...prev, saving: true } : prev));
    try {
      await markSubscriptionRefundPaid(
        studentRefundForm.refund.id,
        studentRefundForm.transferFile,
        amount,
        studentRefundForm.note.trim() || undefined
      );
      showToast('تم تأكيد تحويل الاسترجاع للطالب');
      closeStudentRefundForm();
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر تسجيل الاسترجاع'), 'err');
      setStudentRefundForm((prev) => (prev ? { ...prev, saving: false } : prev));
    }
  };

  const submitTeacherPayout = async () => {
    if (!payoutForm) return;
    const amount = Number(String(payoutForm.amount).replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('أدخل مبلغاً صالحاً أكبر من صفر', 'err');
      return;
    }
    if (amount > payoutForm.balanceDue + 0.009) {
      showToast('المبلغ أكبر من المتبقي للمعلم', 'err');
      return;
    }
    if (!payoutForm.transferFile) {
      showToast('أضف صورة إثبات التحويل', 'err');
      return;
    }
    setPayoutForm((prev) => (prev ? { ...prev, saving: true } : prev));
    try {
      await createTeacherPayout(
        payoutForm.teacherProfileId,
        amount,
        payoutForm.transferFile,
        payoutForm.note.trim() || undefined
      );
      showToast('تم تسجيل التحويل للمعلم');
      closePayoutForm();
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر تسجيل التحويل'), 'err');
      setPayoutForm((prev) => (prev ? { ...prev, saving: false } : prev));
    }
  };

  const submitTeacherDeduction = async () => {
    if (!deductionForm) return;
    const amount = Number(String(deductionForm.amount).replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('أدخل مبلغ خصم صالحاً أكبر من صفر', 'err');
      return;
    }
    if (amount > deductionForm.balanceDue + 0.009) {
      showToast('مبلغ الخصم أكبر من المتبقي للمعلم', 'err');
      return;
    }
    const reason = deductionForm.reason.trim();
    if (reason.length < 3) {
      showToast('املازم سبب الخصم', 'err');
      return;
    }
    setDeductionForm((prev) => (prev ? { ...prev, saving: true } : prev));
    try {
      await createTeacherDeduction(
        deductionForm.teacherProfileId,
        amount,
        reason,
        deductionForm.type
      );
      showToast('تم تسجيل الخصم على مستحقات المعلم');
      setDeductionForm(null);
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر تسجيل الخصم'), 'err');
      setDeductionForm((prev) => (prev ? { ...prev, saving: false } : prev));
    }
  };

  const reviewFreeSession = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'تأكيد التجربة المجانية؟' : 'رفض التجربة؟',
      message: approve ? 'ستُجدول حصة تجريبية مجانية للطالب.' : 'سيتم رفض طلب التجربة.',
      confirmLabel: approve ? 'تأكيد' : 'رفض',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await apiReviewFreeSession(id, approve, approve ? 'تم التأكيد' : 'مرفوض');
      showToast(approve ? 'تم تأكيد التجربة المجانية' : 'تم رفض التجربة المجانية');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة التجربة المجانية'), 'err');
    }
  };

  const reviewBook = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'اعتماد الملزمة؟' : 'رفض الملزمة؟',
      message: approve ? 'سيظهر الملزمة للطلاب بعد الاعتماد.' : 'سيتم رفض الملزمة ولن يُنشر.',
      confirmLabel: approve ? 'اعتماد' : 'رفض',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await apiReviewBook(id, approve, approve ? 'تم الاعتماد' : 'مرفوض');
      showToast(approve ? 'تم نشر الملزمة' : 'تم رفض الملزمة');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة الملزمة'), 'err');
    }
  };

  const reviewBookOrder = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'تأكيد شراء الملزمة؟' : 'رفض الشراء؟',
      message: approve
        ? 'سيتم تأكيد التحويل وتطبيق عمولة التطبيق.'
        : 'سيتم رفض طلب الشراء.',
      confirmLabel: approve ? 'تأكيد' : 'رفض',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await apiReviewBookOrder(id, approve, approve ? 'تم التأكيد' : 'مرفوض');
      showToast(approve ? 'تم تأكيد شراء الملزمة' : 'تم رفض شراء الملزمة');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة شراء الملزمة'), 'err');
    }
  };

  const openTeacherEditor = async (id: string) => {
    const [data, catalogYears] = await Promise.all([
      fetchTeacherDetail(id),
      fetchAdminSchoolYears({ countryCode: 'ALL', includeInactive: true }),
    ]);
    const fallbackSubjects = data.subjects?.length ? data.subjects : data.subject ? [data.subject] : [];
    const countryCodes = data.countryCodes?.length
      ? data.countryCodes
      : data.countryCode
        ? [data.countryCode]
        : ['EG'];
    const existingGradeNames = new Set((data.gradeOffers || []).map((g) => String(g.gradeName)));
    const relevantYears = catalogYears.filter(
      (year) => countryCodes.includes(year.countryCode) && (year.isActive || existingGradeNames.has(year.value))
    );
    const gradeRows = relevantYears.map((y) => {
      const hit = data.gradeOffers?.find((g) => String(g.gradeName) === y.value);
      return {
        gradeName: y.code,
        label: `${y.nameAr} (${y.countryCode})`,
        countryCode: y.countryCode,
        currencyCode: countries.find((c) => c.code === y.countryCode)?.currencyCode || 'EGP',
        isEnabled: !!hit?.isEnabled && (
          relevantYears.filter((other) => other.nameAr === y.nameAr).length === 1 ||
          (data.subjectOffers || []).some((offer) =>
            offer.gradeName === y.nameAr && (offer.curriculumCountryCode || 'EG') === y.countryCode)
        ),
        monthlyPrice: hit?.monthlyPrice != null ? String(hit.monthlyPrice) : '',
        startDate: hit?.startDate ? String(hit.startDate).slice(0, 10) : null,
      };
    });
    const rawOffers: SubjectOffer[] = data.subjectOffers?.length
      ? data.subjectOffers
      : fallbackSubjects.map((s: string) => ({
        subjectName: s,
        offerOneToOne: !!data.offerOneToOne,
        oneToOnePrice: data.oneToOnePrice ?? null,
        offerGroup: !!data.offerGroup,
        groupPrice: data.groupPrice ?? null,
      }));
    const enabledGradeNames = gradeRows.filter((g) => g.isEnabled).map((g) => g.gradeName);
    const expandGrades = enabledGradeNames.length
      ? enabledGradeNames
      : gradeRows.map((g) => g.gradeName);
    const subjectOffers = rawOffers.flatMap((o) => {
      const gn = (o.gradeName || '').trim();
      if (gn) {
        const year = relevantYears.find((y) => y.nameAr === gn &&
          y.countryCode === (o.curriculumCountryCode || 'EG'));
        return [mapApiOfferToEdit(o, year?.code || gn)];
      }
      // Legacy offers without gradeName → one offer per enabled (or all) grade
      return expandGrades.map((g) => mapApiOfferToEdit(o, g));
    });
    const subjects = distinctSubjectNames(subjectOffers.length ? subjectOffers : fallbackSubjects.map((s) => ({ subjectName: s })));
    setEdit({
      id: data.id,
      fullName: data.fullName || '',
      phone: data.phone || '',
      profileAvatarUrl: data.profileAvatarUrl || '',
      portfolioImageUrl: data.portfolioImageUrl || data.avatarUrl || '',
      langTrack: data.langTrack || '',
      bio: data.bio || '',
      payoutNumber: data.payoutNumber || '',
      videoUrl: data.videoUrl || '',
      subjects,
      subjectOffers,
      countryCodes,
      offerOneToOne: !!data.offerOneToOne,
      oneToOnePrice: data.oneToOnePrice != null ? String(data.oneToOnePrice) : '',
      offerGroup: !!data.offerGroup,
      groupPrice: data.groupPrice != null ? String(data.groupPrice) : '',
      adminNote: data.adminNote || '',
      isAvailable: data.isAvailable !== false,
      gradeRows,
      teachingStartsOn: data.teachingStartsOn ? String(data.teachingStartsOn).slice(0, 10) : '',
      teachingEndsOn: data.teachingEndsOn ? String(data.teachingEndsOn).slice(0, 10) : '',
      isApproved: !!data.isApproved,
      rating: data.rating || 0,
      reviewsCount: data.reviewsCount || 0,
      reviews: data.reviews || [],
      sessionReviews: data.sessionReviews || [],
    });
  };

  /** Clears editor + URL teacherId so deep-link effect cannot reopen the modal. */
  const closeTeacherEditor = useCallback(() => {
    const closedId = edit?.id ? String(edit.id) : null;
    setEdit(null);
    setFocusId((prev) => (closedId && prev === closedId ? null : prev));
    const params = new URLSearchParams(window.location.search);
    const urlTeacherId = params.get('teacherId');
    if (urlTeacherId && (!closedId || urlTeacherId === closedId)) {
      params.delete('teacherId');
      const qs = params.toString();
      const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
      window.history.replaceState({}, '', next);
    }
  }, [edit?.id]);

  useEffect(() => {
    if (tab !== 'teachers' || !focusId) return;
    if (edit?.id === focusId) return;
    if (!teachers.some((t) => String(t.id) === focusId)) return;
    void openTeacherEditor(focusId).catch((e: any) =>
      showToast(getApiErrorMessage(e, 'تعذّر فتح ملف المعلم'), 'err')
    );
  }, [tab, focusId, teachers, edit?.id]);

  const uploadTeacherAvatar = async (file: File | null) => {
    if (!edit || !file) return;
    setUploadingAvatar(true);
    try {
      const data = await uploadTeacherPortfolio(edit.id, file);
      setEdit({ ...edit, portfolioImageUrl: data.portfolioImageUrl || data.avatarUrl || edit.portfolioImageUrl });
      showToast('تم رفع صورة الملف التعريفي للمعلم');
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر رفع الصورة'), 'err');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveTeacherEdits = async (andPublish?: boolean) => {
    if (!edit) return;
    const subjects = distinctSubjectNames(edit.subjectOffers);
    if (subjects.length === 0 || edit.countryCodes.length === 0) {
      showToast('لازم عرض صف×مادة واحد ودولة واحدة على الأقل', 'err');
      return;
    }
    if (edit.subjectOffers.some((o) => !(o.gradeName || '').trim())) {
      showToast('كل عرض يحتاج صف دراسي', 'err');
      return;
    }
    if (!edit.teachingStartsOn || !edit.teachingEndsOn) {
      showToast('حدد بداية ونهاية فترة التدريس', 'err');
      return;
    }
    if (edit.teachingEndsOn < edit.teachingStartsOn) {
      showToast('نهاية الفترة يجب أن تكون بعد البداية أو مساوية لها', 'err');
      return;
    }
    const payoutErr = phoneValidationError(edit.payoutNumber, {
      requiredMessage: 'رقم التحويل مطلوب',
      invalidMessage: 'رقم التحويل غير صالح — استخدم صيغة صحيحة مثل 01XXXXXXXXX أو +20…',
    });
    if (payoutErr) {
      showToast(payoutErr, 'err');
      return;
    }
    const payoutDigits = normalizeWhatsAppDigits(edit.payoutNumber);
    setSaving(true);
    try {
      await updateTeacher(edit.id, {
        fullName: edit.fullName,
        langTrack: edit.langTrack,
        bio: edit.bio,
        payoutNumber: payoutDigits,
        videoUrl: edit.videoUrl,
        subjects,
        subjectOffers: edit.subjectOffers.map((o) => {
          const offerOneToOne = o.offerOneToOne;
          const offerGroup = o.offerGroup;
          return {
            subjectName: o.subjectName,
            gradeName: o.gradeName,
            curriculumCountryCode: o.curriculumCountryCode ||
              edit.gradeRows.find((r) => r.gradeName === o.gradeName)?.countryCode || 'EG',
            currencyCode: o.currencyCode ||
              edit.gradeRows.find((r) => r.gradeName === o.gradeName)?.currencyCode || 'EGP',
            offerLabel: (o.offerLabel || '').trim() || null,
            offerOneToOne,
            oneToOnePrice: o.offerOneToOne ? Number(o.oneToOnePrice) || 0 : null,
            oneToOneDayOfWeek: offerOneToOne && o.oneToOneDayOfWeek ? Number(o.oneToOneDayOfWeek) : null,
            oneToOneTime: offerOneToOne && o.oneToOneTime ? o.oneToOneTime : null,
            oneToOneDayOfWeek2: offerOneToOne && o.oneToOneDayOfWeek2 ? Number(o.oneToOneDayOfWeek2) : null,
            oneToOneTime2: offerOneToOne && o.oneToOneTime2 ? o.oneToOneTime2 : null,
            offerGroup,
            groupPrice: o.offerGroup ? Number(o.groupPrice) || 0 : null,
            groupDayOfWeek: offerGroup && o.groupDayOfWeek ? Number(o.groupDayOfWeek) : null,
            groupTime: offerGroup && o.groupTime ? o.groupTime : null,
            groupDayOfWeek2: offerGroup && o.groupDayOfWeek2 ? Number(o.groupDayOfWeek2) : null,
            groupTime2: offerGroup && o.groupTime2 ? o.groupTime2 : null,
          };
        }),
        countryCodes: edit.countryCodes,
        offerOneToOne: edit.offerOneToOne,
        oneToOnePrice: edit.offerOneToOne ? Number(edit.oneToOnePrice) || 0 : null,
        offerGroup: edit.offerGroup,
        groupPrice: edit.offerGroup ? Number(edit.groupPrice) || 0 : null,
        adminNote: edit.adminNote,
        isAvailable: edit.isAvailable,
        teachingStartsOn: edit.teachingStartsOn || null,
        teachingEndsOn: edit.teachingEndsOn || null,
        gradeOffers: edit.gradeRows.map((row) => ({
          gradeName: row.gradeName,
          monthlyPrice: Number(row.monthlyPrice) || 0,
          startDate: row.startDate,
          isEnabled: row.isEnabled,
        })),
      });

      if (andPublish === true) {
        await approveTeacher(edit.id, true, edit.adminNote || 'تم الاعتماد بعد المراجعة');
        showToast('تم حفظ التعديلات ونشر المعلم للطلاب');
      } else if (andPublish === false) {
        await approveTeacher(edit.id, false, edit.adminNote || 'مرفوض / موقوف');
        showToast('تم حفظ التعديلات وإيقاف النشر');
      } else {
        showToast('تم حفظ تعديلات الإدارة');
      }

      closeTeacherEditor();
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'فشل حفظ التعديلات'), 'err');
    } finally {
      setSaving(false);
    }
  };

  const reviewChange = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'اعتماد تعديلات المعلم؟' : 'رفض التعديلات؟',
      message: approve
        ? 'ستُطبَّق التعديلات على الملف المنشور فوراً.'
        : 'ستبقى البيانات المنشورة كما هي.',
      confirmLabel: approve ? 'اعتماد' : 'رفض',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await reviewChangeRequest(id, approve, approve ? 'تم اعتماد التعديلات' : 'مرفوض');
      showToast(approve ? 'تم تطبيق تعديلات المعلم على الملف المنشور' : 'تم رفض التعديلات');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة طلب التعديل'), 'err');
    }
  };

  const cancelSub = async (id: string, student: string) => {
    const ok = await confirmAction({
      title: 'إلغاء الاشتراك؟',
      message: `سيتم إلغاء باقة ${student} وإلغاء الحصص القادمة. المدفوعات المؤكدة لا تُعكس تلقائياً — إن وُجد مستحق استرجاع سيظهر في استردادات الطلاب.`,
      confirmLabel: 'إلغاء الاشتراك',
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await cancelSubscription(id);
      showToast(res.message || 'تم إلغاء الاشتراك');
      await load();
      if (res.refundId) {
        setStudentRefundStatus('Pending');
        setTab('studentRefunds');
        setFocusId(String(res.refundId));
      }
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر إلغاء الاشتراك'), 'err');
    }
  };

  const reviewSubCancel = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'اعتماد إلغاء الاشتراك؟' : 'رفض طلب الإلغاء؟',
      message: approve
        ? 'ستُلغى الباقة والحصص القادمة. المدفوعات المؤكدة لا تُعكس تلقائياً — إن وُجد مستحق استرجاع سيظهر في استردادات الطلاب.'
        : 'سيبقى الاشتراك نشطاً كما هو.',
      confirmLabel: approve ? 'اعتماد الإلغاء' : 'رفض',
      danger: approve,
    });
    if (!ok) return;
    try {
      const res = await reviewSubscriptionCancelRequest(id, approve);
      showToast(res.message || (approve ? 'تم اعتماد الإلغاء' : 'تم رفض الطلب'));
      await load();
      if (approve && res.refundId) {
        setStudentRefundStatus('Pending');
        setTab('studentRefunds');
        setFocusId(String(res.refundId));
      }
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر مراجعة طلب الإلغاء'), 'err');
    }
  };

  const toggleTeacher = async (id: string, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? 'نشر المعلم؟' : 'إيقاف نشر المعلم؟',
      message: approve ? 'سيظهر المعلم في كتالوج الطلاب.' : 'سيُخفى المعلم من الكتالوج.',
      confirmLabel: approve ? 'نشر' : 'إيقاف',
      danger: !approve,
    });
    if (!ok) return;
    try {
      await approveTeacher(id, approve, approve ? 'تم الاعتماد' : 'موقوف');
      showToast(approve ? 'تم اعتماد ونشر المعلم' : 'تم إيقاف المعلم');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذّر تحديث حالة المعلم'), 'err');
    }
  };

  const toggleUser = async (id: string, isActive: boolean) => {
    const ok = await confirmAction({
      title: isActive ? 'تفعيل الحساب؟' : 'تعطيل الحساب؟',
      message: isActive
        ? 'سيتمكن المستخدم من الدخول مجدداً.'
        : 'لن يتمكن المستخدم من الدخول. إن كان معلماً تُلغى حصصه القادمة.',
      confirmLabel: isActive ? 'تفعيل' : 'تعطيل',
      danger: !isActive,
    });
    if (!ok) return;
    try {
      await setUserActive(id, isActive);
      showToast(isActive ? 'تم تفعيل الحساب' : 'تم تعطيل الحساب');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر تحديث حالة المستخدم'), 'err');
    }
  };

  const saveInstaPay = async () => {
    const err = phoneValidationError(instaPay, {
      requiredMessage: 'رقم InstaPay مطلوب',
      invalidMessage: 'رقم InstaPay غير صالح — استخدم صيغة صحيحة مثل 01XXXXXXXXX أو +20…',
    });
    if (err) {
      showToast(err, 'err');
      return;
    }
    try {
      const digits = normalizeWhatsAppDigits(instaPay);
      await updateSetting(SETTINGS_INSTAPAY, digits);
      setInstaPay(digits);
      showToast('تم حفظ رقم InstaPay');
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر حفظ رقم InstaPay'), 'err');
    }
  };

  const saveVodafoneCash = async () => {
    const err = phoneValidationError(vodafoneCash, {
      requiredMessage: 'رقم فودافون كاش مطلوب',
      invalidMessage: 'رقم فودافون كاش غير صالح — استخدم صيغة صحيحة مثل 01XXXXXXXXX أو +20…',
    });
    if (err) {
      showToast(err, 'err');
      return;
    }
    try {
      const digits = normalizeWhatsAppDigits(vodafoneCash);
      await updateSetting(SETTINGS_VODAFONE_CASH, digits);
      setVodafoneCash(digits);
      showToast('تم حفظ رقم فودافون كاش');
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر حفظ رقم فودافون كاش'), 'err');
    }
  };

  const saveCommission = async () => {
    const n = Number(commissionPercent);
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      showToast('نسبة العمولة يجب أن تكون بين 0 و 100', 'err');
      return;
    }
    try {
      await updateSetting(SETTINGS_COMMISSION, String(n));
      showToast('تم حفظ نسبة عمولة التطبيق');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر حفظ نسبة العمولة'), 'err');
    }
  };

  const saveSupportWhatsApp = async () => {
    const err = phoneValidationError(supportWhatsApp, {
      requiredMessage: 'رقم واتساب الدعم مطلوب',
      invalidMessage: 'رقم واتساب الدعم غير صالح — استخدم مثل 011xxxxxxx أو +20…',
    });
    if (err) {
      showToast(err, 'err');
      return;
    }
    const digits = normalizeWhatsAppDigits(supportWhatsApp);
    try {
      await updateSetting(SETTINGS_SUPPORT_WHATSAPP, digits);
      setSupportWhatsApp(digits);
      showToast('تم حفظ رقم واتساب الدعم');
      await load();
    } catch (e: any) {
      showToast(getApiErrorMessage(e, 'تعذر حفظ رقم واتساب الدعم'), 'err');
    }
  };

  const nav: { id: Tab; label: string; group?: string }[] = [
    { id: 'dashboard', label: 'لوحة المؤشرات', group: 'نظرة عامة' },
    { id: 'notifications', label: 'الإشعارات', group: 'نظرة عامة' },
    { id: 'finance', label: 'الملخص المالي', group: 'عمليات' },
    { id: 'payments', label: 'المدفوعات', group: 'عمليات' },
    { id: 'teacherMoney', label: 'مستحقات المعلمين', group: 'عمليات' },
    { id: 'bookOrders', label: 'مشتريات الملازم', group: 'عمليات' },
    { id: 'freeSessions', label: 'التجارب المجانية', group: 'عمليات' },
    { id: 'teachers', label: 'المعلمون', group: 'عمليات' },
    { id: 'changes', label: 'طلبات التعديل', group: 'عمليات' },
    { id: 'books', label: 'الملازم', group: 'عمليات' },
    { id: 'subscriptions', label: 'الاشتراكات', group: 'عمليات' },
    { id: 'subCancels', label: 'طلبات إلغاء الاشتراك', group: 'عمليات' },
    { id: 'studentRefunds', label: 'استردادات الطلاب', group: 'عمليات' },
    { id: 'sessions', label: 'الحصص', group: 'عمليات' },
    { id: 'catalog', label: 'كتالوج التعليم', group: 'إدارة' },
    { id: 'faq', label: 'الأسئلة الشائعة', group: 'إدارة' },
    { id: 'users', label: 'المستخدمون', group: 'إدارة' },
    { id: 'checkouts', label: 'عمليات كاشير', group: 'عمليات' },
    { id: 'featuredPlans', label: 'باقة المعلم المميز', group: 'عمليات' },
    { id: 'settings', label: 'الإعدادات', group: 'إدارة' },
  ];

  const pageMeta: Record<Tab, { title: string }> = {
    dashboard: { title: 'لوحة المؤشرات' },
    notifications: { title: 'الإشعارات' },
    finance: { title: 'الملخص المالي' },
    payments: { title: 'المدفوعات' },
    teacherMoney: { title: 'مستحقات المعلمين' },
    bookOrders: { title: 'مشتريات الملازم' },
    freeSessions: { title: 'التجارب المجانية' },
    teachers: { title: 'المعلمون' },
    changes: { title: 'طلبات التعديل' },
    books: { title: 'الملازم' },
    catalog: { title: 'كتالوج التعليم' },
    faq: { title: 'الأسئلة الشائعة' },
    users: { title: 'المستخدمون' },
    subscriptions: { title: 'الاشتراكات' },
    subCancels: { title: 'طلبات إلغاء الاشتراك' },
    studentRefunds: { title: 'استردادات الطلاب' },
    sessions: { title: 'الحصص (منفّذة / لم تُنفَّذ)' },
    settings: { title: 'الإعدادات' },
    checkouts: { title: 'عمليات كاشير' },
    featuredPlans: { title: 'باقة المعلم المميز' },
  };

  let lastGroup = '';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/logo.jpg" alt="يلا حصة" className="sidebar-logo" />
          <div>
            <h1>يلا حصة</h1>
            <p>لوحة الإدارة</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {nav.map((n) => {
            const showGroup = n.group && n.group !== lastGroup;
            if (n.group) lastGroup = n.group;
            const badge =
              n.id === 'teachers'
                ? stats?.pendingTeachers ?? 0
                : n.id === 'changes'
                  ? stats?.pendingChangeRequests ?? 0
                  : n.id === 'payments'
                    ? stats?.pendingPayments ?? 0
                    : n.id === 'teacherMoney'
                      ? teacherBalances.filter((b) => b.balanceDue > 0.009).length
                      : n.id === 'studentRefunds'
                        ? studentRefunds.filter((r) => r.status === 'Pending').length
                      : n.id === 'freeSessions'
                        ? stats?.pendingFreeSessions ?? 0
                        : n.id === 'books'
                          ? stats?.pendingBooks ?? 0
                          : n.id === 'bookOrders'
                            ? stats?.pendingBookOrders ?? 0
                            : n.id === 'notifications'
                              ? unreadCount
                              : 0;
            return (
              <div key={n.id}>
                {showGroup ? <div className="nav-group">{n.group}</div> : null}
                <button
                  className={`nav-btn ${tab === n.id ? 'active' : ''}`}
                  onClick={() => setTab(n.id)}
                >
                  <span>{n.label}</span>
                  {badge > 0 ? <span className="nav-count">{badge}</span> : null}
                </button>
              </div>
            );
          })}
        </nav>

        <button className="nav-btn nav-logout" onClick={onLogout}>
          تسجيل الخروج
        </button>
      </aside>

      <main className="content">
        <header className="page-header">
          <div>
            <h2>{pageMeta[tab].title}</h2>
          </div>
        </header>

        {loading && !stats ? <div className="card panel-card">جاري تحميل البيانات…</div> : null}

        {tab === 'dashboard' && stats && (
          <DashboardCharts
            stats={stats}
            payments={payments}
            teachers={teachers}
            subs={subs}
            onNavigate={(t) => setTab(t)}
          />
        )}

        {tab === 'notifications' && (
          <NotificationsPage
            items={notifications}
            unreadCount={unreadCount}
            onChanged={() => onRefreshNotifications?.()}
            onUnreadFilterChange={(unreadOnly) => onNotificationsUnreadFilter?.(unreadOnly)}
          />
        )}

        {tab === 'finance' && (
          <FinancialSummaryPanel
            onReviewPackPayment={(id, approve) => reviewPayment(id, approve)}
            onReviewBookOrder={(id, approve) => reviewBookOrder(id, approve)}
          />
        )}

        {tab === 'payments' && (
          <div className="card panel-card">
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
              {(stats?.pendingPayments ?? 0) > 0 ? (
                <span className="badge pending">{stats?.pendingPayments} معلّق</span>
              ) : null}
              <div className="chip-row">
                {(
                  [
                    ['all', 'الكل'],
                    ['Pending', 'قيد المراجعة'],
                    ['Confirmed', 'مؤكد'],
                    ['Rejected', 'مرفوض'],
                  ] as [string, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip ${paymentStatus === id ? 'active' : ''}`}
                    onClick={() => setPaymentStatus(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>هاتف الطالب</th>
                    <th>المعلم</th>
                    <th>طريقة الدفع</th>
                    <th>المحوّل</th>
                    <th>الإجمالي</th>
                    <th>عمولة التطبيق</th>
                    <th>صافي المعلم</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr
                      key={p.id}
                      id={`admin-row-${p.id}`}
                      className={focusId === String(p.id) ? 'row-focus' : undefined}
                    >
                      <td>{p.studentName || p.studentEmail}</td>
                      <td>
                        <WhatsAppPhoneLink phone={p.studentPhone} />
                      </td>
                      <td>{p.teacherName}</td>
                      <td>{paymentMethodLabel(p.paymentMethod)}</td>
                      <td>
                        <WhatsAppPhoneLink phone={p.senderNumber} />
                      </td>
                      <td>{Number(p.amount).toLocaleString('ar-EG')} ج</td>
                      <td style={{ color: 'var(--emerald)' }}>
                        {p.platformFee != null ? `${Number(p.platformFee).toLocaleString('ar-EG')} ج` : '—'}
                        {p.commissionPercent != null ? ` (${p.commissionPercent}%)` : ''}
                      </td>
                      <td style={{ color: 'var(--brand)' }}>
                        {p.teacherNet != null ? `${Number(p.teacherNet).toLocaleString('ar-EG')} ج` : '—'}
                      </td>
                      <td>
                        <span className={`badge ${p.status.toLowerCase()}`}>{paymentStatusLabel(p.status)}</span>
                        {p.status === 'Confirmed' && p.paymentMethod === 'Kashier' && (
                          <span style={{ fontSize: '0.7em', color: 'var(--emerald)', display: 'block', marginTop: 2 }}>تأكيد آلي</span>
                        )}
                      </td>
                      <td>
                        {p.status === 'Pending' && p.paymentMethod !== 'Kashier' && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn success" onClick={() => reviewPayment(p.id, true)}>تأكيد</button>
                            <button className="btn danger" onClick={() => reviewPayment(p.id, false)}>رفض</button>
                          </div>
                        )}
                        {p.status === 'Pending' && p.paymentMethod === 'Kashier' && (
                          <span style={{ fontSize: '0.75em', color: 'var(--muted)' }}>بانتظار الدفع</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {payments.length === 0 ? <EmptyTable text="لا توجد مدفوعات حالياً" /> : null}
            </div>
          </div>
        )}

        {tab === 'teacherMoney' && (
          <div className="card panel-card">
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>مستحقات المعلمين</h3>
              <span className="badge pending">
                {teacherBalances.filter((b) => b.balanceDue > 0.009).length} عليهم متبقي
              </span>
            </div>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['all', 'الكل'],
                  ['unpaid', 'عليه متبقي'],
                  ['paid', 'تم السداد'],
                  ['hasPending', 'دفعات طلاب معلّقة'],
                ] as [MoneyFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${moneyFilter === id ? 'active' : ''}`}
                  onClick={() => setMoneyFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="toolbar" style={{ marginBottom: 12 }}>
              <input
                className="input"
                style={{ maxWidth: 320 }}
                placeholder="بحث بالاسم / الإيميل / رقم التحويل"
                value={moneyQuery}
                onChange={(e) => setMoneyQuery(e.target.value)}
              />
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>المعلم</th>
                    <th>رقم التحويل</th>
                    <th>مستحق مؤكد</th>
                    <th>حصص / ملازم</th>
                    <th>محوّل</th>
                    <th>خصومات</th>
                    <th>المتبقي</th>
                    <th>معلّق طلاب</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {moneyRows.map((b) => {
                    const settled = b.totalEarned > 0 && b.balanceDue <= 0.009;
                    const unpaid = b.balanceDue > 0.009;
                    const pendingCount = b.pendingStudentPayments + b.pendingBookOrders;
                    const deductions = Number(b.totalDeductions || 0);
                    return (
                      <tr
                        key={b.teacherProfileId}
                        id={`admin-row-${b.teacherProfileId}`}
                        className={focusId === String(b.teacherProfileId) ? 'row-focus' : undefined}
                      >
                        <td>
                          <strong>{b.fullName}</strong>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{b.email || '—'}</div>
                        </td>
                        <td dir="ltr">
                          <WhatsAppPhoneLink phone={b.payoutNumber} />
                        </td>
                        <td>{Number(b.totalEarned).toLocaleString('ar-EG')} ج</td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>
                          {Number(b.packEarned).toLocaleString('ar-EG')} /{' '}
                          {Number(b.bookEarned).toLocaleString('ar-EG')}
                        </td>
                        <td>{Number(b.totalPaidOut).toLocaleString('ar-EG')} ج</td>
                        <td>{deductions > 0 ? `${deductions.toLocaleString('ar-EG')} ج` : '—'}</td>
                        <td>
                          <strong style={{ color: unpaid ? 'var(--danger, #b91c1c)' : undefined }}>
                            {Number(b.balanceDue).toLocaleString('ar-EG')} ج
                          </strong>
                        </td>
                        <td>
                          {pendingCount > 0 ? (
                            <span className="badge pending">
                              {pendingCount} · ~{Number(b.pendingStudentEstimatedNet).toLocaleString('ar-EG')} ج
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          {unpaid ? (
                            <span className="badge pending">متبقي</span>
                          ) : settled ? (
                            <span className="badge confirmed">مسدد</span>
                          ) : (
                            <span className="badge muted-badge">لا مستحقات</span>
                          )}
                        </td>
                        <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {unpaid ? (
                            <button className="btn success" onClick={() => openPayoutForm(b)}>
                              تسجيل تحويل
                            </button>
                          ) : null}
                          {unpaid ? (
                            <button className="btn ghost" onClick={() => openDeductionForm(b)}>
                              خصم غياب
                            </button>
                          ) : (
                            <button className="btn ghost" onClick={() => openDeductionForm(b)}>
                              سجل الخصومات
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {moneyRows.length === 0 ? (
                <EmptyTable text="لا توجد مستحقات مطابقة للفلتر" />
              ) : null}
            </div>
          </div>
        )}

        {tab === 'freeSessions' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['all', 'الكل'],
                  ['PendingAdmin', 'بانتظار الإدارة'],
                  ['Confirmed', 'مؤكدة'],
                  ['AdminRejected', 'مرفوضة'],
                  ['Requested', 'بانتظار المعلم'],
                  ['TeacherRefused', 'رفض المعلم'],
                ] as [string, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${freeSessionStatus === id ? 'active' : ''}`}
                  onClick={() => setFreeSessionStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>الهاتف</th>
                    <th>المعلم</th>
                    <th>المادة / الصف</th>
                    <th>الموعد المقترح</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {freeSessions.map((r) => (
                    <tr
                      key={r.id}
                      id={`admin-row-${r.id}`}
                      className={focusId === String(r.id) ? 'row-focus' : undefined}
                    >
                      <td>{r.studentName}</td>
                      <td>
                        <WhatsAppPhoneLink phone={r.studentPhone} />
                      </td>
                      <td>{r.teacherName}</td>
                      <td>
                        {r.subjectName && r.gradeName
                          ? `${r.subjectName} · ${r.gradeName}`
                          : r.subjectName || r.gradeName || '—'}
                      </td>
                      <td dir="ltr">
                        {r.proposedAt ? formatDateTimeCairo(r.proposedAt) : '—'}
                      </td>
                      <td>
                        <span className={`badge ${String(r.status).toLowerCase()}`}>
                          {freeSessionStatusLabel(r.status)}
                        </span>
                      </td>
                      <td>
                        {r.status === 'PendingAdmin' && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn success" onClick={() => reviewFreeSession(r.id, true)}>
                              تأكيد
                            </button>
                            <button className="btn danger" onClick={() => reviewFreeSession(r.id, false)}>
                              رفض
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {freeSessions.length === 0 ? <EmptyTable text="لا توجد طلبات تجارب مجانية" /> : null}
            </div>
          </div>
        )}

        {tab === 'books' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['all', 'الكل'],
                  ['PendingAdmin', 'بانتظار المراجعة'],
                  ['Approved', 'منشور'],
                  ['Rejected', 'مرفوض'],
                  ['Unpublished', 'غير منشور'],
                ] as [string, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${bookStatus === id ? 'active' : ''}`}
                  onClick={() => setBookStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الملزمة</th>
                    <th>المعلم</th>
                    <th>المادة / الصف</th>
                    <th>النوع</th>
                    <th>السعر</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((b) => (
                    <tr
                      key={b.id}
                      id={`admin-row-${b.id}`}
                      className={focusId === String(b.id) ? 'row-focus' : undefined}
                    >
                      <td>
                        <strong>{b.title}</strong>
                        {b.description ? <div style={{ fontSize: 12, color: '#64748b' }}>{b.description}</div> : null}
                      </td>
                      <td>{b.teacherName}</td>
                      <td>
                        {b.subjectName} · {b.gradeName}
                      </td>
                      <td>{b.schoolTypeName || '—'}</td>
                      <td>{Number(b.price).toLocaleString('ar-EG')} {b.priceCurrency || 'EGP'}</td>
                      <td>
                        <span className={`badge ${String(b.status).toLowerCase()}`}>
                          {bookStatusLabel(b.status)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn" type="button" onClick={() => setBookPreview({ kind: 'book', book: b })}>
                            عرض
                          </button>
                          {b.fileUrl ? (
                            <button
                              className="btn"
                              type="button"
                              onClick={() =>
                                void openOrDownloadBookFile(
                                  `/api/books/${b.id}/file`,
                                  b.fileName || `${b.title}.pdf`,
                                  'download'
                                )
                              }
                            >
                              تحميل الملف
                            </button>
                          ) : (
                            <button
                              className="btn"
                              type="button"
                              onClick={() =>
                                downloadTextFile(
                                  safeDownloadName(b.title, b.id.slice(0, 8)),
                                  buildBookDownloadText({
                                    title: b.title,
                                    description: b.description,
                                    teacherName: b.teacherName,
                                    subjectName: b.subjectName,
                                    gradeName: b.gradeName,
                                    schoolTypeName: b.schoolTypeName,
                                    countryCode: b.countryCode,
                                    price: b.price,
                                    priceCurrency: b.priceCurrency,
                                    coverImageUrl: b.coverImageUrl,
                                    fileUrl: b.fileUrl,
                                    fileName: b.fileName,
                                    status: bookStatusLabel(b.status),
                                    adminNote: b.adminNote,
                                  })
                                )
                              }
                            >
                              تحميل
                            </button>
                          )}
                          {b.status === 'PendingAdmin' && (
                            <>
                              <button className="btn success" onClick={() => reviewBook(b.id, true)}>
                                اعتماد
                              </button>
                              <button className="btn danger" onClick={() => reviewBook(b.id, false)}>
                                رفض
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {books.length === 0 ? <EmptyTable text="لا توجد ملازم للمراجعة" /> : null}
            </div>
          </div>
        )}

        {tab === 'bookOrders' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['all', 'الكل'],
                  ['Pending', 'قيد المراجعة'],
                  ['Confirmed', 'مؤكد'],
                  ['Rejected', 'مرفوض'],
                ] as [string, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${bookOrderStatus === id ? 'active' : ''}`}
                  onClick={() => setBookOrderStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الملزمة</th>
                    <th>الطالب</th>
                    <th>هاتف الطالب</th>
                    <th>المعلم</th>
                    <th>طريقة الدفع</th>
                    <th>المحوّل</th>
                    <th>الإجمالي</th>
                    <th>عمولة / صافي</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {bookOrders.map((o) => (
                    <tr
                      key={o.id}
                      id={`admin-row-${o.id}`}
                      className={focusId === String(o.id) ? 'row-focus' : undefined}
                    >
                      <td>{o.bookTitle}</td>
                      <td>{o.studentName}</td>
                      <td>
                        <WhatsAppPhoneLink phone={o.studentPhone} />
                      </td>
                      <td>{o.teacherName}</td>
                      <td>{paymentMethodLabel(o.paymentMethod)}</td>
                      <td>
                        <WhatsAppPhoneLink phone={o.senderNumber} />
                      </td>
                      <td>
                        {Number(o.amount).toLocaleString('ar-EG')} EGP
                        {o.localAmount != null && o.localCurrency && o.localCurrency !== 'EGP' ? (
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {Number(o.localAmount).toLocaleString('ar-EG')} {o.localCurrency}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        {o.platformFee != null
                          ? `${Number(o.platformFee).toLocaleString('ar-EG')} / ${Number(o.teacherNet).toLocaleString('ar-EG')}`
                          : '—'}
                      </td>
                      <td>
                        <span className={`badge ${String(o.status).toLowerCase()}`}>
                          {bookOrderStatusLabel(o.status)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            className="btn"
                            type="button"
                            onClick={() => setBookPreview({ kind: 'order', order: o })}
                          >
                            عرض
                          </button>
                          {o.bookFileUrl ? (
                            <button
                              className="btn"
                              type="button"
                              onClick={() =>
                                void openOrDownloadBookFile(
                                  `/api/books/orders/${o.id}/file`,
                                  o.bookFileName || `${o.bookTitle}.pdf`,
                                  'download'
                                )
                              }
                            >
                              تحميل الملف
                            </button>
                          ) : (
                            <button
                              className="btn"
                              type="button"
                              onClick={() =>
                                downloadTextFile(
                                  safeDownloadName(o.bookTitle, o.id.slice(0, 8)),
                                  buildBookOrderDownloadText(o)
                                )
                              }
                            >
                              تحميل
                            </button>
                          )}
                          {o.status === 'Pending' && o.paymentMethod !== 'Kashier' && (
                            <>
                              <button className="btn success" onClick={() => reviewBookOrder(o.id, true)}>
                                تأكيد
                              </button>
                              <button className="btn danger" onClick={() => reviewBookOrder(o.id, false)}>
                                رفض
                              </button>
                            </>
                          )}
                          {o.status === 'Pending' && o.paymentMethod === 'Kashier' && (
                            <span style={{ fontSize: '0.75em', color: 'var(--muted)' }}>بانتظار الدفع</span>
                          )}
                          {o.status === 'Confirmed' && o.paymentMethod === 'Kashier' && (
                            <span style={{ fontSize: '0.7em', color: 'var(--emerald)' }}>تأكيد آلي</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bookOrders.length === 0 ? <EmptyTable text="لا توجد مشتريات ملازم حالياً" /> : null}
            </div>
          </div>
        )}

        {tab === 'teachers' && (
          <div className="card panel-card">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>المواد</th>
                    <th>الدول</th>
                    <th>البريد</th>
                    <th>الهاتف</th>
                    <th>تقييم</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr
                      key={t.id}
                      id={`admin-row-${t.id}`}
                      className={focusId === String(t.id) ? 'row-focus' : undefined}
                      style={!t.isApproved ? { background: '#fffbeb' } : undefined}
                    >
                      <td>{t.fullName}</td>
                      <td>
                        {(t.subjectOffers?.length
                          ? t.subjectOffers.map((o) => formatSubjectOfferLine(o))
                          : (t.subjects?.length ? t.subjects : [t.subject]).filter(Boolean)
                        ).join(' | ') || '—'}
                      </td>
                      <td>{(t.countryCodes?.length ? t.countryCodes : [t.countryCode]).filter(Boolean).join(' · ')}</td>
                      <td dir="ltr">{t.email}</td>
                      <td>
                        <WhatsAppPhoneLink phone={t.phone} />
                      </td>
                      <td>⭐ {t.rating || 0} ({t.reviewsCount || 0})</td>
                      <td>
                        <span className={`badge ${t.isApproved ? 'confirmed' : 'pending'}`}>
                          {teacherApprovalLabel(t.isApproved)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn secondary" onClick={() => openTeacherEditor(t.id)}>
                            مراجعة / تعديل
                          </button>
                          {!t.isApproved ? (
                            <button className="btn success" onClick={() => toggleTeacher(t.id, true)}>
                              نشر
                            </button>
                          ) : (
                            <button className="btn danger" onClick={() => toggleTeacher(t.id, false)}>
                              إيقاف
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {teachers.length === 0 ? <EmptyTable text="لا يوجد معلمون مسجّلون" /> : null}
            </div>
          </div>
        )}

        {tab === 'changes' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['Pending', 'قيد المراجعة'],
                  ['Approved', 'معتمد'],
                  ['Rejected', 'مرفوض'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${changeStatus === id ? 'active' : ''}`}
                  onClick={() => setChangeStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {changes.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>لا توجد طلبات.</p>
            ) : (
              changes.map((c) => (
                <div
                  key={c.id}
                  id={`admin-row-${c.id}`}
                  className={`card ${focusId === String(c.id) ? 'row-focus' : ''}`}
                  style={{
                    marginBottom: 12,
                    background: c.status === 'Pending' ? '#fffbeb' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <strong>{c.teacherName}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }} dir="ltr">{c.email}</div>
                      <div style={{ marginTop: 6 }}>
                        <span className={`badge ${String(c.status).toLowerCase()}`}>
                          {changeRequestStatusLabel(c.status)}
                        </span>
                      </div>
                      {c.teacherNote ? <div style={{ marginTop: 6, fontSize: 13 }}>ملاحظة المعلم: {c.teacherNote}</div> : null}
                    </div>
                    {c.status === 'Pending' ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn success" onClick={() => reviewChange(c.id, true)}>اعتماد وتطبيق</button>
                        <button className="btn danger" onClick={() => reviewChange(c.id, false)}>رفض</button>
                      </div>
                    ) : null}
                  </div>
                  <div className="field-grid" style={{ marginTop: 12 }}>
                    <div>
                      <h4 style={{ margin: '0 0 6px' }}>المنشور حالياً</h4>
                      <div style={{ fontSize: 12 }}>
                        مواد: {(c.live?.subjects || []).join(' · ') || '—'}
                        <br />
                        أسعار:{' '}
                        {(c.live?.subjectOffers || [])
                          .map((o) => formatSubjectOfferLine(o))
                          .join(' · ') || '—'}
                        <br />
                        دول: {(c.live?.countryCodes || []).join(' · ') || '—'}
                        <br />
                        سنوات:{' '}
                        {(c.live?.gradeOffers || [])
                          .filter((g) => g.isEnabled)
                          .map((g) => g.gradeName)
                          .join(' · ') || '—'}
                        <br />
                        فترة التدريس:{' '}
                        {c.live?.teachingStartsOn ? String(c.live.teachingStartsOn).slice(0, 10) : '—'} →{' '}
                        {c.live?.teachingEndsOn ? String(c.live.teachingEndsOn).slice(0, 10) : '—'}
                      </div>
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 6px' }}>المقترح</h4>
                      <div style={{ fontSize: 12 }}>
                        مواد: {(c.proposed?.subjects || []).join(' · ') || '—'}
                        <br />
                        أسعار:{' '}
                        {(c.proposed?.subjectOffers || [])
                          .map((o) => formatSubjectOfferLine(o))
                          .join(' · ') || '—'}
                        <br />
                        دول: {(c.proposed?.countryCodes || []).join(' · ') || '—'}
                        <br />
                        سنوات:{' '}
                        {(c.proposed?.gradeOffers || [])
                          .filter((g) => g.isEnabled)
                          .map((g) => g.gradeName)
                          .join(' · ') || '—'}
                        <br />
                        فترة التدريس:{' '}
                        {c.proposed?.teachingStartsOn ? String(c.proposed.teachingStartsOn).slice(0, 10) : '—'} →{' '}
                        {c.proposed?.teachingEndsOn ? String(c.proposed.teachingEndsOn).slice(0, 10) : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="card panel-card">
            <table className="table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>البريد</th>
                  <th>الهاتف</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.fullName || '—'}</td>
                    <td dir="ltr">{u.email}</td>
                    <td>
                      <WhatsAppPhoneLink phone={u.phone} />
                    </td>
                    <td>{u.role}</td>
                    <td>{userActiveLabel(u.isActive, u.isDeleted)}</td>
                    <td>
                      {u.role !== 'Admin' && !u.isDeleted && (
                        <button className="btn secondary" onClick={() => toggleUser(u.id, !u.isActive)}>
                          {u.isActive ? 'تعطيل' : 'تفعيل'}
                        </button>
                      )}
                      {u.isDeleted ? <span className="muted">محذوف (لا يُعاد تفعيله)</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 ? <EmptyTable text="لا يوجد مستخدمون" /> : null}
          </div>
        )}

        {tab === 'subscriptions' && (
          <div className="card panel-card">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>الهاتف</th>
                    <th>المعلم</th>
                    <th>المادة</th>
                    <th>النوع</th>
                    <th>الحصص</th>
                    <th>سعر الحصة</th>
                    <th>الإجمالي</th>
                    <th>الحالة</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {subs.map((s) => (
                    <tr
                      key={s.id}
                      id={`admin-row-${s.id}`}
                      className={focusId === String(s.id) ? 'row-focus' : undefined}
                    >
                      <td>{s.student}</td>
                      <td>
                        <WhatsAppPhoneLink phone={s.studentPhone} />
                      </td>
                      <td>{s.teacher}</td>
                      <td>
                        {s.subjectName && s.gradeName
                          ? `${s.subjectName} · ${s.gradeName}`
                          : s.subjectName || s.gradeName || '—'}
                      </td>
                      <td>{s.sessionType === 'Group' ? 'حصص جماعية' : s.sessionType === 'OneToOne' ? 'حصص خاصة' : s.gradeName || '—'}</td>
                      <td>{s.sessionsRemaining != null ? `${s.sessionsRemaining}/${s.sessionsCount || '—'}` : s.sessionsCount || '—'}</td>
                      <td>{s.unitPrice != null ? Number(s.unitPrice).toLocaleString('ar-EG') : '—'}</td>
                      <td>
                        {Number(s.amount).toLocaleString('ar-EG')} EGP
                        {s.localAmount != null && s.localCurrency && s.localCurrency !== 'EGP' ? (
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {Number(s.localAmount).toLocaleString('ar-EG')} {s.localCurrency} · {s.curriculumCountryCode}
                          </div>
                        ) : null}
                      </td>
                      <td><span className={`badge ${String(s.status).toLowerCase()}`}>{subscriptionStatusLabel(s.status)}</span></td>
                      <td>
                        {s.status === 'Active' ? (
                          <button className="btn danger" type="button" onClick={() => void cancelSub(s.id, s.student)}>
                            إلغاء
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subs.length === 0 ? <EmptyTable text="لا توجد اشتراكات حالياً" /> : null}
            </div>
          </div>
        )}

        {tab === 'subCancels' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['Pending', 'قيد المراجعة'],
                  ['Approved', 'معتمد'],
                  ['Rejected', 'مرفوض'],
                ] as [typeof subCancelStatus, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${subCancelStatus === id ? 'active' : ''}`}
                  onClick={() => setSubCancelStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>المعلم</th>
                    <th>الطالب</th>
                    <th>الهاتف</th>
                    <th>الباقة</th>
                    <th>ملاحظة المدرس</th>
                    <th>حالة الاشتراك</th>
                    <th>حالة الطلب</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {subCancels.map((r) => (
                    <tr
                      key={r.id}
                      id={`admin-row-${r.id}`}
                      className={focusId === String(r.id) ? 'row-focus' : undefined}
                    >
                      <td>{r.teacherName}</td>
                      <td>{r.studentName}</td>
                      <td>
                        <WhatsAppPhoneLink phone={r.studentPhone} />
                      </td>
                      <td>
                        {(r.subjectName || '—') +
                          (r.gradeName ? ` · ${r.gradeName}` : '') +
                          ` · ${r.sessionsRemaining}/${r.sessionsCount}`}
                      </td>
                      <td style={{ maxWidth: 220 }}>{r.teacherNote || '—'}</td>
                      <td>
                        <span className={`badge ${String(r.subscriptionStatus).toLowerCase()}`}>
                          {subscriptionStatusLabel(r.subscriptionStatus)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${String(r.status).toLowerCase()}`}>
                          {changeRequestStatusLabel(r.status)}
                        </span>
                      </td>
                      <td>
                        {r.status === 'Pending' ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button className="btn success" type="button" onClick={() => void reviewSubCancel(r.id, true)}>
                              اعتماد الإلغاء
                            </button>
                            <button className="btn danger" type="button" onClick={() => void reviewSubCancel(r.id, false)}>
                              رفض
                            </button>
                          </div>
                        ) : (
                          r.adminNote || '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subCancels.length === 0 ? <EmptyTable text="لا توجد طلبات مطابقة" /> : null}
            </div>
          </div>
        )}

        {tab === 'studentRefunds' && (
          <div className="card panel-card">
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>استردادات الطلاب</h3>
              <span className="badge pending">
                {studentRefunds.filter((r) => r.status === 'Pending').length} بانتظار التحويل
              </span>
            </div>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {(
                [
                  ['Pending', 'مستحق'],
                  ['Paid', 'تم التحويل'],
                  ['all', 'الكل'],
                ] as [typeof studentRefundStatus, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${studentRefundStatus === id ? 'active' : ''}`}
                  onClick={() => setStudentRefundStatus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>الهاتف</th>
                    <th>المعلم / الباقة</th>
                    <th>متبقي عند الإلغاء</th>
                    <th>المستحق</th>
                    <th>الحالة</th>
                    <th>إثبات</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {studentRefunds.map((r) => (
                    <tr
                      key={r.id}
                      id={`admin-row-${r.id}`}
                      className={focusId === String(r.id) ? 'row-focus' : undefined}
                    >
                      <td>
                        <strong>{r.studentName}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{r.studentEmail || '—'}</div>
                      </td>
                      <td>
                        <WhatsAppPhoneLink phone={r.studentPhone} />
                      </td>
                      <td>
                        {r.teacherName}
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {(r.subjectName || '—') + (r.gradeName ? ` · ${r.gradeName}` : '')}
                        </div>
                      </td>
                      <td>
                        {r.sessionsRemainingAtCancel}/{r.sessionsCount}
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {Number(r.unitPrice).toLocaleString('ar-EG')} ج / حصة
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: r.status === 'Pending' ? 'var(--danger, #b91c1c)' : undefined }}>
                          {Number(r.dueAmount).toLocaleString('ar-EG')} ج
                        </strong>
                      </td>
                      <td>
                        {r.status === 'Pending' ? (
                          <span className="badge pending">مستحق</span>
                        ) : r.status === 'Paid' ? (
                          <span className="badge confirmed">محوّل</span>
                        ) : (
                          <span className="badge muted-badge">{r.status}</span>
                        )}
                      </td>
                      <td>
                        {r.transferImageUrl ? (
                          <a href={r.transferImageUrl} target="_blank" rel="noreferrer">
                            عرض
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {r.status === 'Pending' ? (
                          <button className="btn success" type="button" onClick={() => openStudentRefundForm(r)}>
                            تأكيد التحويل
                          </button>
                        ) : (
                          r.paidAt ? formatDateTimeCairo(r.paidAt) : r.adminNote || '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {studentRefunds.length === 0 ? <EmptyTable text="لا توجد استردادات مطابقة" /> : null}
            </div>
          </div>
        )}

        {tab === 'sessions' && (
          <div className="card panel-card">
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {ADMIN_SESSION_STATUS_FILTERS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${sessionStatus === id ? 'active' : ''}`}
                  onClick={() => setSessionStatus(id)}
                >
                  {id === 'all' ? 'الكل' : classSessionStatusLabel(id)}
                  {sessionStatus === id ? (
                    <span className="chip-count">{visibleClassSessions.length}</span>
                  ) : null}
                </button>
              ))}
            </div>
            <p style={{ marginBottom: 12, color: 'var(--muted)', fontSize: 13 }}>
              المعلم يؤكد بعد الموعد أن الحصة <strong>اتشرحت / خلصت</strong> (منفّذة) أو <strong>لم تُنفَّذ</strong> —
              تُحسب من الباقة ويصل إشعار للإدارة فور التأكيد.
            </p>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>المعلم</th>
                    <th>المادة</th>
                    <th>الموعد</th>
                    <th>#</th>
                    <th>الحالة</th>
                    <th>تأكيد المعلم</th>
                    <th>Zoom</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleClassSessions.map((s) => (
                    <tr
                      key={s.id}
                      id={`admin-row-${s.id}`}
                      className={focusId === String(s.id) ? 'row-focus' : undefined}
                    >
                      <td>{s.studentName}</td>
                      <td>{s.teacherName}</td>
                      <td>
                        {s.subjectName && s.gradeName
                          ? `${s.subjectName} · ${s.gradeName}`
                          : s.subjectName || s.gradeName || '—'}
                        {s.isMakeup ? ' · بديلة' : ''}
                      </td>
                      <td>
                        {formatDateTimeCairo(s.scheduledAt)}
                      </td>
                      <td>{s.sessionNumber}</td>
                      <td>
                        <span className={`badge ${String(s.status).toLowerCase()}`}>
                          {classSessionStatusLabel(s.status)}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {s.outcomeConfirmedAt
                          ? s.outcomeConfirmedByUserId
                            ? formatDateTimeCairo(s.outcomeConfirmedAt)
                            : `تلقائي · ${formatDateTimeCairo(s.outcomeConfirmedAt)}`
                          : '—'}
                        {s.studentAttendanceConfirmedAt
                          ? ` · حضور طالب: ${formatDateTimeCairo(s.studentAttendanceConfirmedAt)}`
                          : ''}
                      </td>
                      <td>
                        {s.zoomLink ? (
                          <a href={s.zoomLink} target="_blank" rel="noreferrer">
                            رابط
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleClassSessions.length === 0 ? <EmptyTable text="لا توجد حصص مطابقة" /> : null}
            </div>
          </div>
        )}

        {tab === 'catalog' && (
          <CatalogPanel onMessage={(m) => showToast(m, m.includes('تعذر') || m.includes('فشل') ? 'err' : 'ok')} />
        )}

        {tab === 'faq' && (
          <FaqPanel onMessage={(m) => showToast(m, m.includes('تعذر') || m.includes('فشل') ? 'err' : 'ok')} />
        )}

        {tab === 'settings' && (
          <div className="card panel-card" style={{ maxWidth: 520 }}>
            <h3 className="panel-title">إعدادات الدفع</h3>
            <div className="field">
              <label>رقم InstaPay الموحد</label>
              <input className="input" value={instaPay} onChange={(e) => setInstaPay(e.target.value)} dir="ltr" />
            </div>
            <button className="btn" onClick={saveInstaPay} style={{ marginBottom: 20 }}>حفظ رقم InstaPay</button>
            <div className="field">
              <label>رقم فودافون كاش الموحد</label>
              <input
                className="input"
                value={vodafoneCash}
                onChange={(e) => setVodafoneCash(e.target.value)}
                dir="ltr"
                placeholder="01038453841"
              />
            </div>
            <button className="btn" onClick={saveVodafoneCash} style={{ marginBottom: 20 }}>
              حفظ رقم فودافون كاش
            </button>
            <div className="field">
              <label>نسبة عمولة التطبيق (%)</label>
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                dir="ltr"
              />
            </div>
            <button className="btn" onClick={saveCommission} style={{ marginBottom: 20 }}>
              حفظ نسبة العمولة
            </button>
            <h3 className="panel-title">تواصل الدعم</h3>
            <div className="field">
              <label>رقم واتساب الدعم</label>
              <input
                className="input"
                value={supportWhatsApp}
                onChange={(e) => setSupportWhatsApp(e.target.value)}
                dir="ltr"
                placeholder="+20 11 52407478"
              />
            </div>
            <button className="btn" onClick={saveSupportWhatsApp}>
              حفظ رقم واتساب الدعم
            </button>
          </div>
        )}
      </main>

      {edit && (
        <div className="modal-backdrop" onClick={() => !saving && closeTeacherEditor()}>
          <div
            className="modal-card modal-card-wide"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="مراجعة المعلم"
          >
            <div className="modal-head">
              <div className="modal-head-row">
                <div className="modal-title-stack">
                  <h3>{edit.fullName || 'مراجعة المعلم'}</h3>
                  <div className="modal-head-meta">
                    <span className={`modal-badge ${edit.isApproved ? 'ok' : 'warn'}`}>
                      {teacherApprovalLabel(edit.isApproved)}
                    </span>
                    <span className="modal-badge">⭐ {edit.rating} ({edit.reviewsCount})</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={saving}
                  aria-label="إغلاق"
                  onClick={() => closeTeacherEditor()}
                >
                  ×
                </button>
              </div>
            </div>

            <div className="modal-body">
              <div className="modal-section">
                <h4>الأساسيات</h4>
                <div className="field">
                  <label>الاسم</label>
                  <input
                    className="input"
                    value={edit.fullName}
                    onChange={(e) => setEdit({ ...edit, fullName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>الهاتف (واتساب)</label>
                  <div style={{ padding: '8px 0' }}>
                    <WhatsAppPhoneLink phone={edit.phone} />
                  </div>
                </div>

                <div className="media-row">
                  <div className="media-slot">
                    <span className="media-slot-label">حساب Google</span>
                    {edit.profileAvatarUrl ? (
                      <img src={edit.profileAvatarUrl} alt="" className="media-avatar" />
                    ) : (
                      <div className="media-avatar media-avatar-empty">—</div>
                    )}
                  </div>
                  <div className="media-slot media-slot-grow">
                    <span className="media-slot-label">صورة البورتفوليو</span>
                    <div className="media-upload">
                      {edit.portfolioImageUrl ? (
                        <img
                          src={resolvePublicMediaUrl(edit.portfolioImageUrl) || edit.portfolioImageUrl}
                          alt=""
                          className="media-avatar"
                        />
                      ) : (
                        <div className="media-avatar media-avatar-empty">—</div>
                      )}
                      <label className={`btn ghost sm file-pick ${uploadingAvatar || saving ? 'is-disabled' : ''}`}>
                        {uploadingAvatar ? 'جاري الرفع…' : 'اختيار صورة'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={uploadingAvatar || saving}
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            void uploadTeacherAvatar(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="field-grid">
                  <div className="field">
                    <label>دول التدريس</label>
                    <MultiSelectDropdown
                      options={countries.map((c) => ({ value: c.code, label: c.label }))}
                      values={edit.countryCodes}
                      onChange={(countryCodes) => setEdit({ ...edit, countryCodes })}
                      placeholder="اختر الدول"
                    />
                  </div>
                  <div className="field">
                    <label>نوع المدرسة</label>
                    {editorSchoolTypes.length > 0 ? (
                      <SingleSelectDropdown
                        options={editorSchoolTypes.map((t) => ({
                          value: t.displayName,
                          label: t.nameAr,
                        }))}
                        value={
                          editorSchoolTypes.find(
                            (t) => t.displayName === edit.langTrack || t.nameAr === edit.langTrack
                          )?.displayName || ''
                        }
                        onChange={(langTrack) =>
                          setEdit({
                            ...edit,
                            langTrack,
                            subjects: [],
                            subjectOffers: [],
                          })
                        }
                        placeholder="اختر النوع"
                        emptyHint="لا يوجد كتالوج"
                      />
                    ) : (
                      <input
                        className="input"
                        value={edit.langTrack}
                        onChange={(e) => setEdit({ ...edit, langTrack: e.target.value })}
                        placeholder="أضف كتالوج أولاً"
                      />
                    )}
                  </div>
                </div>

              </div>

              <div className="modal-section">
                <h4>السنوات الدراسية</h4>
                <p className="modal-empty" style={{ marginTop: 0 }}>
                  فعّل الصفوف ثم حدّد المواد والأسعار لكل صف على حدة
                </p>
                <div className="grade-grid">
                  {edit.gradeRows.map((row, idx) => (
                    <label key={row.gradeName} className={`grade-chip ${row.isEnabled ? 'on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={row.isEnabled}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          const gradeRows = edit.gradeRows.slice();
                          gradeRows[idx] = { ...row, isEnabled: enabled };
                          const subjectOffers = enabled
                            ? edit.subjectOffers
                            : edit.subjectOffers.filter((o) => o.gradeName !== row.gradeName);
                          setEdit({
                            ...edit,
                            gradeRows,
                            subjectOffers,
                            subjects: distinctSubjectNames(subjectOffers),
                          });
                        }}
                      />
                      <span className="grade-chip-name">{row.label}</span>
                      <input
                        className="input grade-chip-price"
                        placeholder="سعر شهري قديم"
                        value={row.monthlyPrice}
                        disabled={!row.isEnabled}
                        onChange={(e) => {
                          const gradeRows = edit.gradeRows.slice();
                          gradeRows[idx] = { ...row, monthlyPrice: e.target.value };
                          setEdit({ ...edit, gradeRows });
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="modal-section">
                <h4>أسعار المواد حسب الصف</h4>
                {edit.gradeRows.filter((g) => g.isEnabled).length === 0 ? (
                  <p className="modal-empty">فعّل سنة دراسية أولاً</p>
                ) : null}
                {edit.gradeRows
                  .filter((g) => g.isEnabled)
                  .map((gradeRow) => {
                    const gradeOffers = edit.subjectOffers.filter(
                      (o) => o.gradeName === gradeRow.gradeName
                    );
                    const gradeSubjects = distinctSubjectNames(gradeOffers);
                    return (
                      <div key={gradeRow.gradeName} className="subject-price-card" style={{ marginBottom: 16 }}>
                        <div className="subject-price-title">{gradeRow.label}</div>
                        <div className="field" style={{ marginBottom: 10 }}>
                          <label>المواد لهذا الصف</label>
                          <MultiSelectDropdown
                            options={editorSubjectOptions.map((s) => ({ value: s, label: s }))}
                            values={gradeSubjects}
                            onChange={(next) => {
                              const kept = edit.subjectOffers.filter(
                                (o) =>
                                  o.gradeName !== gradeRow.gradeName || next.includes(o.subjectName)
                              );
                              for (const s of next) {
                                if (
                                  !kept.some(
                                    (o) =>
                                      o.gradeName === gradeRow.gradeName && o.subjectName === s
                                  )
                                ) {
                                  kept.push(
                                    emptyEditSubjectOffer(gradeRow.gradeName, s, {
                                      curriculumCountryCode: gradeRow.countryCode,
                                      currencyCode: gradeRow.currencyCode,
                                      offerOneToOne: edit.offerOneToOne,
                                      oneToOnePrice: edit.oneToOnePrice || '200',
                                      offerGroup: edit.offerGroup,
                                      groupPrice: edit.groupPrice || '80',
                                    })
                                  );
                                }
                              }
                              setEdit({
                                ...edit,
                                subjectOffers: kept,
                                subjects: distinctSubjectNames(kept),
                              });
                            }}
                            placeholder="اختر المواد"
                            emptyHint="لا مواد"
                          />
                        </div>
                        {gradeSubjects.length === 0 ? (
                          <p className="modal-empty">لا مواد لهذا الصف بعد</p>
                        ) : null}
                        {gradeSubjects.map((name) => {
                          const variants = gradeOffers.filter((x) => x.subjectName === name);
                          if (variants.length === 0) return null;
                          return (
                            <div
                              key={`${gradeRow.gradeName}|${name}`}
                              className="subject-price-card"
                              style={{ marginTop: 8 }}
                            >
                              <div
                                className="subject-price-title"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <span>{name}</span>
                                <button
                                  type="button"
                                  className="btn ghost"
                                  style={{ fontSize: 12, padding: '4px 8px' }}
                                  onClick={() => {
                                    const siblings = edit.subjectOffers.filter(
                                      (x) =>
                                        x.gradeName === gradeRow.gradeName &&
                                        x.subjectName === name
                                    );
                                    setEdit({
                                      ...edit,
                                      subjectOffers: [
                                        ...edit.subjectOffers,
                                        emptyEditSubjectOffer(gradeRow.gradeName, name, {
                                          curriculumCountryCode: gradeRow.countryCode,
                                          currencyCode: gradeRow.currencyCode,
                                          offerLabel: nextAdminOfferLabel(siblings),
                                          offerOneToOne: edit.offerOneToOne,
                                          oneToOnePrice: edit.oneToOnePrice || '200',
                                          offerGroup: edit.offerGroup,
                                          groupPrice: edit.groupPrice || '80',
                                        }),
                                      ],
                                    });
                                  }}
                                >
                                  + قسم
                                </button>
                              </div>
                              {variants.map((o) => {
                                const patch = (p: Partial<EditSubjectOffer>) => {
                                  setEdit({
                                    ...edit,
                                    subjectOffers: edit.subjectOffers.map((x) =>
                                      x.uid === o.uid
                                        ? { ...x, ...p, gradeName: gradeRow.gradeName, subjectName: name }
                                        : x
                                    ),
                                  });
                                };
                                const title =
                                  variants.length > 1
                                    ? `${name}${o.offerLabel ? ` (${o.offerLabel})` : ''}`
                                    : name;
                                return (
                                  <div
                                    key={o.uid}
                                    style={{
                                      marginTop: 8,
                                      paddingTop: 8,
                                      borderTop: variants.length > 1 ? '1px solid var(--border, #e5e7eb)' : undefined,
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        gap: 8,
                                        alignItems: 'center',
                                        marginBottom: 8,
                                      }}
                                    >
                                      <input
                                        className="input"
                                        style={{ maxWidth: 140 }}
                                        placeholder="اسم القسم (أ / ب)"
                                        value={o.offerLabel}
                                        onChange={(e) => patch({ offerLabel: e.target.value })}
                                        aria-label={`اسم القسم — ${title}`}
                                      />
                                      {variants.length > 1 ? (
                                        <button
                                          type="button"
                                          className="btn ghost"
                                          style={{ fontSize: 12, padding: '4px 8px', color: '#b91c1c' }}
                                          onClick={() => {
                                            setEdit({
                                              ...edit,
                                              subjectOffers: edit.subjectOffers.filter(
                                                (x) => x.uid !== o.uid
                                              ),
                                              subjects: distinctSubjectNames(
                                                edit.subjectOffers.filter((x) => x.uid !== o.uid)
                                              ),
                                            });
                                          }}
                                        >
                                          حذف القسم
                                        </button>
                                      ) : null}
                                    </div>
                                    <div className="offer-grid">
                                      <div className="offer-block">
                                        <label className="offer-toggle">
                                          <input
                                            type="checkbox"
                                            checked={o.offerOneToOne}
                                            onChange={(e) =>
                                              patch({ offerOneToOne: e.target.checked })
                                            }
                                          />
                                          <span>خاصة</span>
                                          <input
                                            className="input offer-price"
                                            value={o.oneToOnePrice}
                                            disabled={!o.offerOneToOne}
                                            onChange={(e) =>
                                              patch({ oneToOnePrice: e.target.value })
                                            }
                                          />
                                        </label>
                                        {o.offerOneToOne ? (
                                          <div className="offer-slots">
                                            <div className="offer-slot">
                                              <select
                                                className="input"
                                                value={o.oneToOneDayOfWeek}
                                                onChange={(e) =>
                                                  patch({ oneToOneDayOfWeek: e.target.value })
                                                }
                                              >
                                                <option value="">اليوم</option>
                                                {WEEKDAY_NAMES_AR.map((d, i) => (
                                                  <option key={i} value={String(i)}>
                                                    {d}
                                                  </option>
                                                ))}
                                              </select>
                                              <TimePicker
                                                value={o.oneToOneTime}
                                                onChange={(oneToOneTime) =>
                                                  patch({ oneToOneTime })
                                                }
                                                aria-label={`وقت الحصة الخاصة 1 — ${gradeRow.label} ${title}`}
                                              />
                                            </div>
                                            <div className="offer-slot">
                                              <select
                                                className="input"
                                                value={o.oneToOneDayOfWeek2}
                                                onChange={(e) =>
                                                  patch({ oneToOneDayOfWeek2: e.target.value })
                                                }
                                              >
                                                <option value="">يوم ٢</option>
                                                {WEEKDAY_NAMES_AR.map((d, i) => (
                                                  <option key={i} value={String(i)}>
                                                    {d}
                                                  </option>
                                                ))}
                                              </select>
                                              <TimePicker
                                                value={o.oneToOneTime2}
                                                onChange={(oneToOneTime2) =>
                                                  patch({ oneToOneTime2 })
                                                }
                                                aria-label={`وقت الحصة الخاصة 2 — ${gradeRow.label} ${title}`}
                                              />
                                            </div>
                                          </div>
                                        ) : null}
                                      </div>
                                      <div className="offer-block">
                                        <label className="offer-toggle">
                                          <input
                                            type="checkbox"
                                            checked={o.offerGroup}
                                            onChange={(e) =>
                                              patch({ offerGroup: e.target.checked })
                                            }
                                          />
                                          <span>جماعية</span>
                                          <input
                                            className="input offer-price"
                                            value={o.groupPrice}
                                            disabled={!o.offerGroup}
                                            onChange={(e) =>
                                              patch({ groupPrice: e.target.value })
                                            }
                                          />
                                        </label>
                                        {o.offerGroup ? (
                                          <div className="offer-slots">
                                            <div className="offer-slot">
                                              <select
                                                className="input"
                                                value={o.groupDayOfWeek}
                                                onChange={(e) =>
                                                  patch({ groupDayOfWeek: e.target.value })
                                                }
                                              >
                                                <option value="">اليوم</option>
                                                {WEEKDAY_NAMES_AR.map((d, i) => (
                                                  <option key={i} value={String(i)}>
                                                    {d}
                                                  </option>
                                                ))}
                                              </select>
                                              <TimePicker
                                                value={o.groupTime}
                                                onChange={(groupTime) => patch({ groupTime })}
                                                aria-label={`وقت الحصة الجماعية 1 — ${gradeRow.label} ${title}`}
                                              />
                                            </div>
                                            <div className="offer-slot">
                                              <select
                                                className="input"
                                                value={o.groupDayOfWeek2}
                                                onChange={(e) =>
                                                  patch({ groupDayOfWeek2: e.target.value })
                                                }
                                              >
                                                <option value="">يوم ٢</option>
                                                {WEEKDAY_NAMES_AR.map((d, i) => (
                                                  <option key={i} value={String(i)}>
                                                    {d}
                                                  </option>
                                                ))}
                                              </select>
                                              <TimePicker
                                                value={o.groupTime2}
                                                onChange={(groupTime2) =>
                                                  patch({ groupTime2 })
                                                }
                                                aria-label={`وقت الحصة الجماعية 2 — ${gradeRow.label} ${title}`}
                                              />
                                            </div>
                                          </div>
                                        ) : null}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>

              <div className="modal-section">
                <h4>التواصل والفترة</h4>
                <div className="field">
                  <label>النبذة</label>
                  <textarea
                    className="input"
                    rows={3}
                    value={edit.bio}
                    onChange={(e) => setEdit({ ...edit, bio: e.target.value })}
                  />
                </div>
                <div className="field-grid">
                  <div className="field">
                    <label>رقم التحويل</label>
                    <input
                      className="input"
                      dir="ltr"
                      placeholder="01XXXXXXXXX أو +20…"
                      value={edit.payoutNumber}
                      onChange={(e) => setEdit({ ...edit, payoutNumber: e.target.value })}
                    />
                    <div style={{ marginTop: 6 }}>
                      <WhatsAppPhoneLink phone={edit.payoutNumber} />
                    </div>
                  </div>
                  <div className="field">
                    <label>رابط الفيديو</label>
                    <input
                      className="input"
                      dir="ltr"
                      value={edit.videoUrl}
                      onChange={(e) => setEdit({ ...edit, videoUrl: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>بداية التدريس</label>
                    <DatePicker
                      value={edit.teachingStartsOn}
                      onChange={(teachingStartsOn) => setEdit({ ...edit, teachingStartsOn })}
                      max={edit.teachingEndsOn || undefined}
                      aria-label="بداية التدريس"
                    />
                  </div>
                  <div className="field">
                    <label>نهاية التدريس</label>
                    <DatePicker
                      value={edit.teachingEndsOn}
                      onChange={(teachingEndsOn) => setEdit({ ...edit, teachingEndsOn })}
                      min={edit.teachingStartsOn || undefined}
                      aria-label="نهاية التدريس"
                    />
                  </div>
                </div>
                <div className="field-grid">
                  <label className="offer-toggle defaults-toggle">
                    <input
                      type="checkbox"
                      checked={edit.offerOneToOne}
                      onChange={(e) => setEdit({ ...edit, offerOneToOne: e.target.checked })}
                    />
                    <span>افتراضي خاصة</span>
                    <input
                      className="input offer-price"
                      value={edit.oneToOnePrice}
                      onChange={(e) => setEdit({ ...edit, oneToOnePrice: e.target.value })}
                    />
                  </label>
                  <label className="offer-toggle defaults-toggle">
                    <input
                      type="checkbox"
                      checked={edit.offerGroup}
                      onChange={(e) => setEdit({ ...edit, offerGroup: e.target.checked })}
                    />
                    <span>افتراضي جماعية</span>
                    <input
                      className="input offer-price"
                      value={edit.groupPrice}
                      onChange={(e) => setEdit({ ...edit, groupPrice: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="modal-section">
                <h4>ملاحظة الإدارة</h4>
                <div className="field" style={{ marginBottom: 0 }}>
                  <textarea
                    className="input"
                    rows={2}
                    value={edit.adminNote}
                    onChange={(e) => setEdit({ ...edit, adminNote: e.target.value })}
                    placeholder="اختياري"
                  />
                </div>
                {edit.reviews.length > 0 ? (
                  <div className="review-list">
                    <h4 style={{ marginTop: 12 }}>تقييمات عامة للمعلم</h4>
                    {edit.reviews.slice(0, 8).map((r) => (
                      <div key={r.id} className="review-item">
                        <strong>⭐ {r.stars}</strong>
                        <span>{r.studentName}</span>
                        {r.comment ? <span className="review-comment">{r.comment}</span> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
                {edit.sessionReviews.length > 0 ? (
                  <div className="review-list">
                    <h4 style={{ marginTop: 12 }}>تقييمات الحصص</h4>
                    {edit.sessionReviews.slice(0, 12).map((r) => (
                      <div key={r.id} className="review-item">
                        <strong>⭐ {r.stars}</strong>
                        <span>
                          {r.studentName}
                          {r.subjectName ? ` · ${r.subjectName}` : ''}
                          {` · حصة ${r.sessionNumber}`}
                        </span>
                        {r.comment ? <span className="review-comment">{r.comment}</span> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="modal-actions modal-actions-split">
              <button type="button" className="btn secondary" disabled={saving} onClick={() => closeTeacherEditor()}>
                إغلاق
              </button>
              <div className="modal-actions-primary">
                <button type="button" className="btn ghost" disabled={saving} onClick={() => void saveTeacherEdits()}>
                  {saving ? '…' : 'حفظ'}
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={saving}
                  onClick={() => void saveTeacherEdits(false)}
                >
                  إيقاف
                </button>
                <button
                  type="button"
                  className="btn success"
                  disabled={saving}
                  onClick={() => void saveTeacherEdits(true)}
                >
                  نشر
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {payoutForm && (
        <div
          className="modal-backdrop"
          onClick={() => !payoutForm.saving && closePayoutForm()}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>تسجيل تحويل للمعلم</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={payoutForm.saving}
                  aria-label="إغلاق"
                  onClick={() => !payoutForm.saving && closePayoutForm()}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body">
              <div className="modal-section modal-section-flat">
                <ModalKv label="المعلم" value={payoutForm.fullName} />
                <ModalKv
                  label="رقم التحويل"
                  value={<WhatsAppPhoneLink phone={payoutForm.payoutNumber} />}
                  ltr
                />
                <ModalKv
                  label="المتبقي"
                  value={`${Number(payoutForm.balanceDue).toLocaleString('ar-EG')} ج`}
                />
              </div>
              <div className="field">
                <label>المبلغ المحوّل</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={payoutForm.amount}
                  disabled={payoutForm.saving}
                  onChange={(e) =>
                    setPayoutForm((prev) => (prev ? { ...prev, amount: e.target.value } : prev))
                  }
                />
              </div>
              <div className="field">
                <label>صورة إثبات التحويل *</label>
                <div className="media-upload" style={{ marginTop: 6 }}>
                  {payoutForm.transferPreview ? (
                    <img
                      src={payoutForm.transferPreview}
                      alt="إثبات التحويل"
                      style={{
                        width: '100%',
                        maxHeight: 180,
                        objectFit: 'contain',
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                      }}
                    />
                  ) : null}
                  <label
                    className={`btn ghost sm file-pick ${payoutForm.saving ? 'is-disabled' : ''}`}
                    style={{ marginTop: 8 }}
                  >
                    {payoutForm.transferFile ? 'تغيير الصورة' : 'اختيار صورة التحويل'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      disabled={payoutForm.saving}
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        e.target.value = '';
                        setPayoutForm((prev) => {
                          if (!prev) return prev;
                          if (prev.transferPreview) URL.revokeObjectURL(prev.transferPreview);
                          return {
                            ...prev,
                            transferFile: f,
                            transferPreview: f ? URL.createObjectURL(f) : null,
                          };
                        });
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="field">
                <label>ملاحظة (اختياري)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={payoutForm.note}
                  disabled={payoutForm.saving}
                  onChange={(e) =>
                    setPayoutForm((prev) => (prev ? { ...prev, note: e.target.value } : prev))
                  }
                />
              </div>
              <div className="field">
                <label>سجل التحويلات السابقة</label>
                {payoutForm.historyLoading ? (
                  <p style={{ fontSize: 12, color: '#64748b' }}>جاري التحميل…</p>
                ) : payoutForm.history.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#64748b' }}>لا توجد تحويلات مسجّلة بعد</p>
                ) : (
                  <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 12 }}>
                    {payoutForm.history.slice(0, 8).map((h) => {
                      const img = h.transferImageUrl
                        ? `${API_BASE_URL.replace(/\/+$/, '')}/${String(h.transferImageUrl).replace(/^\/+/, '')}`
                        : null;
                      return (
                        <li key={h.id} style={{ marginBottom: 8 }}>
                          {Number(h.amount).toLocaleString('ar-EG')} ج —{' '}
                          {h.paidAt ? formatDateTimeCairo(h.paidAt) : '—'}
                          {h.note ? ` · ${h.note}` : ''}
                          {img ? (
                            <div style={{ marginTop: 4 }}>
                              <a href={img} target="_blank" rel="noreferrer">
                                <img
                                  src={img}
                                  alt="إثبات"
                                  style={{
                                    width: 72,
                                    height: 72,
                                    objectFit: 'cover',
                                    borderRadius: 8,
                                    border: '1px solid #e2e8f0',
                                  }}
                                />
                              </a>
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn secondary"
                disabled={payoutForm.saving}
                onClick={() => closePayoutForm()}
              >
                إلغاء
              </button>
              <button
                type="button"
                className="btn success"
                disabled={payoutForm.saving || !payoutForm.transferFile}
                onClick={() => void submitTeacherPayout()}
              >
                {payoutForm.saving ? '…' : 'تأكيد التحويل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {studentRefundForm && (
        <div
          className="modal-backdrop"
          onClick={() => !studentRefundForm.saving && closeStudentRefundForm()}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>تأكيد تحويل استرجاع للطالب</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={studentRefundForm.saving}
                  aria-label="إغلاق"
                  onClick={() => !studentRefundForm.saving && closeStudentRefundForm()}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body">
              <div className="modal-section modal-section-flat">
                <ModalKv label="الطالب" value={studentRefundForm.refund.studentName} />
                <ModalKv
                  label="الهاتف"
                  value={<WhatsAppPhoneLink phone={studentRefundForm.refund.studentPhone} />}
                  ltr
                />
                <ModalKv
                  label="الباقة"
                  value={
                    (studentRefundForm.refund.subjectName || '—') +
                    (studentRefundForm.refund.gradeName
                      ? ` · ${studentRefundForm.refund.gradeName}`
                      : '')
                  }
                />
                <ModalKv
                  label="المستحق"
                  value={`${Number(studentRefundForm.refund.dueAmount).toLocaleString('ar-EG')} ج`}
                />
              </div>
              <div className="field">
                <label>المبلغ المحوّل</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={studentRefundForm.amount}
                  disabled={studentRefundForm.saving}
                  onChange={(e) =>
                    setStudentRefundForm((prev) =>
                      prev ? { ...prev, amount: e.target.value } : prev
                    )
                  }
                />
              </div>
              <div className="field">
                <label>صورة إثبات التحويل *</label>
                <div className="media-upload" style={{ marginTop: 6 }}>
                  {studentRefundForm.transferPreview ? (
                    <img
                      src={studentRefundForm.transferPreview}
                      alt="إثبات التحويل"
                      style={{
                        width: '100%',
                        maxHeight: 180,
                        objectFit: 'contain',
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                      }}
                    />
                  ) : null}
                  <label
                    className={`btn ghost sm file-pick ${studentRefundForm.saving ? 'is-disabled' : ''}`}
                    style={{ marginTop: 8 }}
                  >
                    {studentRefundForm.transferFile ? 'تغيير الصورة' : 'اختيار صورة التحويل'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      disabled={studentRefundForm.saving}
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        e.target.value = '';
                        setStudentRefundForm((prev) => {
                          if (!prev) return prev;
                          if (prev.transferPreview) URL.revokeObjectURL(prev.transferPreview);
                          return {
                            ...prev,
                            transferFile: f,
                            transferPreview: f ? URL.createObjectURL(f) : null,
                          };
                        });
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="field">
                <label>ملاحظة (اختياري)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={studentRefundForm.note}
                  disabled={studentRefundForm.saving}
                  onChange={(e) =>
                    setStudentRefundForm((prev) =>
                      prev ? { ...prev, note: e.target.value } : prev
                    )
                  }
                />
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn secondary"
                disabled={studentRefundForm.saving}
                onClick={() => closeStudentRefundForm()}
              >
                إلغاء
              </button>
              <button
                type="button"
                className="btn success"
                disabled={studentRefundForm.saving || !studentRefundForm.transferFile}
                onClick={() => void submitStudentRefundPaid()}
              >
                {studentRefundForm.saving ? '…' : 'تأكيد التحويل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deductionForm && (
        <div
          className="modal-backdrop"
          onClick={() => !deductionForm.saving && setDeductionForm(null)}
        >
          <div className="modal-card modal-card-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-head">
              <div className="modal-head-row">
                <h3>خصم على مستحقات المعلم</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  disabled={deductionForm.saving}
                  aria-label="إغلاق"
                  onClick={() => !deductionForm.saving && setDeductionForm(null)}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="modal-body">
              <div className="modal-section modal-section-flat">
                <ModalKv label="المعلم" value={deductionForm.fullName} />
                <ModalKv
                  label="المتبقي الحالي"
                  value={`${Number(deductionForm.balanceDue).toLocaleString('ar-EG')} ج`}
                />
              </div>
              <div className="field">
                <label>نوع الخصم</label>
                <select
                  className="input"
                  value={deductionForm.type}
                  disabled={deductionForm.saving}
                  onChange={(e) =>
                    setDeductionForm((prev) =>
                      prev
                        ? {
                          ...prev,
                          type: e.target.value as DeductionForm['type'],
                        }
                        : prev
                    )
                  }
                >
                  <option value="Absence">تغيب عن حصة</option>
                  <option value="Warning">تنبيه / تحذير</option>
                  <option value="Adjustment">تعديل محاسبي</option>
                </select>
              </div>
              <div className="field">
                <label>مبلغ الخصم</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={deductionForm.amount}
                  disabled={deductionForm.saving}
                  onChange={(e) =>
                    setDeductionForm((prev) => (prev ? { ...prev, amount: e.target.value } : prev))
                  }
                />
              </div>
              <div className="field">
                <label>السبب (يراه المعلم)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={deductionForm.reason}
                  disabled={deductionForm.saving}
                  onChange={(e) =>
                    setDeductionForm((prev) => (prev ? { ...prev, reason: e.target.value } : prev))
                  }
                />
              </div>
              <div className="field">
                <label>سجل الخصومات السابقة</label>
                {deductionForm.historyLoading ? (
                  <p style={{ fontSize: 12, color: '#64748b' }}>جاري التحميل…</p>
                ) : deductionForm.history.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#64748b' }}>لا توجد خصومات مسجّلة بعد</p>
                ) : (
                  <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 12 }}>
                    {deductionForm.history.slice(0, 8).map((h) => (
                      <li key={h.id}>
                        −{Number(h.amount).toLocaleString('ar-EG')} ج — {h.type} —{' '}
                        {h.createdAt ? formatDateTimeCairo(h.createdAt) : '—'}
                        {h.reason ? ` · ${h.reason}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="modal-actions modal-actions-split">
              <button
                type="button"
                className="btn secondary"
                disabled={deductionForm.saving}
                onClick={() => setDeductionForm(null)}
              >
                إلغاء
              </button>
              <button
                type="button"
                className="btn danger"
                disabled={deductionForm.saving || deductionForm.balanceDue <= 0.009}
                onClick={() => void submitTeacherDeduction()}
              >
                {deductionForm.saving ? '…' : 'تأكيد الخصم'}
              </button>
            </div>
          </div>
        </div>
      )}

      {bookPreview && (
        <div className="modal-backdrop" onClick={() => setBookPreview(null)}>
          <div
            className="modal-card modal-card-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="تفاصيل الملزمة"
          >
            {(() => {
              const isOrder = bookPreview.kind === 'order';
              const title = isOrder ? bookPreview.order.bookTitle : bookPreview.book.title;
              const status = isOrder ? bookPreview.order.status : bookPreview.book.status;
              const statusOk = isOrder
                ? status === 'Confirmed'
                : status === 'Approved';
              const statusWarn = isOrder
                ? status === 'Pending'
                : status === 'PendingAdmin';
              const b = isOrder
                ? {
                  description: bookPreview.order.bookDescription,
                  teacherName: bookPreview.order.teacherName,
                  subjectName: bookPreview.order.bookSubjectName,
                  gradeName: bookPreview.order.bookGradeName,
                  schoolTypeName: bookPreview.order.bookSchoolTypeName,
                  countryCode: bookPreview.order.bookCountryCode,
                  price: bookPreview.order.bookPrice ?? bookPreview.order.amount,
                  priceCurrency: bookPreview.order.bookPriceCurrency || bookPreview.order.localCurrency,
                  coverImageUrl: bookPreview.order.bookCoverImageUrl,
                  fileUrl: bookPreview.order.bookFileUrl,
                  fileName: bookPreview.order.bookFileName,
                  adminNote: bookPreview.order.adminNote,
                }
                : {
                  description: bookPreview.book.description,
                  teacherName: bookPreview.book.teacherName,
                  subjectName: bookPreview.book.subjectName,
                  gradeName: bookPreview.book.gradeName,
                  schoolTypeName: bookPreview.book.schoolTypeName,
                  countryCode: bookPreview.book.countryCode,
                  price: bookPreview.book.price,
                  priceCurrency: bookPreview.book.priceCurrency,
                  coverImageUrl: bookPreview.book.coverImageUrl,
                  fileUrl: bookPreview.book.fileUrl,
                  fileName: bookPreview.book.fileName,
                  adminNote: bookPreview.book.adminNote,
                };
              const prettyFile = displayFileName(b.fileName);

              return (
                <>
                  <div className="modal-head">
                    <div className="modal-head-row">
                      <h3>{title}</h3>
                      <button
                        type="button"
                        className="modal-close-btn"
                        aria-label="إغلاق"
                        onClick={() => setBookPreview(null)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="modal-head-meta">
                      <span className={`modal-badge ${statusOk ? 'ok' : statusWarn ? 'warn' : ''}`}>
                        {isOrder ? bookOrderStatusLabel(status) : bookStatusLabel(status)}
                      </span>
                    </div>
                  </div>

                  <div className="modal-body">
                    {isOrder ? (
                      <div className="modal-section">
                        <h4>بيانات الشراء</h4>
                        <ModalKv label="الطالب" value={bookPreview.order.studentName} />
                        <ModalKv
                          label="هاتف الطالب"
                          value={<WhatsAppPhoneLink phone={bookPreview.order.studentPhone} />}
                          ltr
                        />
                        <ModalKv label="المعلم" value={bookPreview.order.teacherName} />
                        <ModalKv
                          label="المحوّل"
                          value={<WhatsAppPhoneLink phone={bookPreview.order.senderNumber} />}
                          ltr
                        />
                        <ModalKv
                          label="طريقة الدفع"
                          value={paymentMethodLabel(bookPreview.order.paymentMethod)}
                        />
                        <ModalKv
                          label="المبلغ"
                          value={`${Number(bookPreview.order.amount).toLocaleString('ar-EG')} ج`}
                        />
                        <ModalKv
                          label="سعر المنهج"
                          value={`${Number(bookPreview.order.localAmount ?? bookPreview.order.bookPrice ?? 0).toLocaleString('ar-EG')} ${bookPreview.order.localCurrency || bookPreview.order.bookPriceCurrency || 'EGP'}`}
                        />
                        <ModalKv
                          label="عمولة / صافي"
                          value={
                            bookPreview.order.platformFee != null
                              ? `${Number(bookPreview.order.platformFee).toLocaleString('ar-EG')} / ${Number(
                                bookPreview.order.teacherNet
                              ).toLocaleString('ar-EG')}`
                              : '—'
                          }
                        />
                        <ModalKv
                          label="تاريخ الطلب"
                          value={formatDateTimeCairo(bookPreview.order.createdAt)}
                        />
                        {bookPreview.order.confirmedAt ? (
                          <ModalKv
                            label="تاريخ التأكيد"
                            value={formatDateTimeCairo(bookPreview.order.confirmedAt)}
                          />
                        ) : null}
                      </div>
                    ) : null}

                    <div className="modal-section">
                      <h4>بيانات الملزمة</h4>
                      {b.description ? (
                        <p className="modal-desc">{b.description}</p>
                      ) : null}
                      <ModalKv label="المعلم" value={b.teacherName || '—'} />
                      <ModalKv
                        label="المادة / السنة"
                        value={`${b.subjectName || '—'} · ${b.gradeName || '—'}`}
                      />
                      <ModalKv label="نوع المدرسة" value={b.schoolTypeName || '—'} />
                      <ModalKv label="الدولة" value={b.countryCode || '—'} />
                      <ModalKv
                        label="السعر"
                        value={
                          b.price != null ? `${Number(b.price).toLocaleString('ar-EG')} ${b.priceCurrency || 'EGP'}` : '—'
                        }
                      />
                      {b.adminNote ? <ModalKv label="ملاحظة" value={b.adminNote} /> : null}
                      <ModalKv
                        label="ملف الملزمة"
                        value={b.fileUrl ? prettyFile : 'لا يوجد ملف'}
                        ltr={!!b.fileUrl}
                      />
                      {b.coverImageUrl ? (
                        <div className="modal-cover">
                          <img src={b.coverImageUrl} alt="غلاف الملزمة" />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="modal-actions modal-actions-split">
                    <button type="button" className="btn secondary" onClick={() => setBookPreview(null)}>
                      إغلاق
                    </button>
                    <div className="modal-actions-primary">
                      {b.fileUrl ? (
                        <>
                          <button
                            type="button"
                            className="btn ghost"
                            onClick={() => {
                              const path = isOrder
                                ? `/api/books/orders/${bookPreview.order.id}/file`
                                : `/api/books/${bookPreview.book.id}/file`;
                              void openOrDownloadBookFile(path, b.fileName || 'book.pdf', 'open');
                            }}
                          >
                            فتح
                          </button>
                          <button
                            type="button"
                            className="btn success"
                            onClick={() => {
                              const path = isOrder
                                ? `/api/books/orders/${bookPreview.order.id}/file`
                                : `/api/books/${bookPreview.book.id}/file`;
                              void openOrDownloadBookFile(path, b.fileName || 'book.pdf', 'download');
                              showToast('جاري تحميل الملف');
                            }}
                          >
                            تحميل الملف
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          if (isOrder) {
                            downloadTextFile(
                              safeDownloadName(bookPreview.order.bookTitle, bookPreview.order.id.slice(0, 8)),
                              buildBookOrderDownloadText(bookPreview.order)
                            );
                          } else {
                            const book = bookPreview.book;
                            downloadTextFile(
                              safeDownloadName(book.title, book.id.slice(0, 8)),
                              buildBookDownloadText({
                                title: book.title,
                                description: book.description,
                                teacherName: book.teacherName,
                                subjectName: book.subjectName,
                                gradeName: book.gradeName,
                                schoolTypeName: book.schoolTypeName,
                                countryCode: book.countryCode,
                                price: book.price,
                                priceCurrency: book.priceCurrency,
                                coverImageUrl: book.coverImageUrl,
                                fileUrl: book.fileUrl,
                                fileName: book.fileName,
                                status: bookStatusLabel(book.status),
                                adminNote: book.adminNote,
                              })
                            );
                          }
                          showToast('تم تنزيل البيانات');
                        }}
                      >
                        البيانات
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ── Kashier Checkouts ─── */}
      {tab === 'checkouts' && (
        <div className="panel">
          <div className="section-header">
            <h2>عمليات كاشير</h2>
            <button
              className="btn"
              onClick={async () => {
                try {
                  setCheckouts(await fetchCheckouts());
                } catch (e: unknown) {
                  showToast(getApiErrorMessage(e, 'تعذر تحميل عمليات كاشير'), 'err');
                }
              }}
            >
              تحديث
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>الغرض</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>طريقة الدفع</th>
                  <th>التاريخ</th>
                  <th>تاريخ الدفع</th>
                  <th>المرجع</th>
                </tr>
              </thead>
              <tbody>
                {checkouts.map((c) => (
                  <tr key={c.id}>
                    <td>{c.userName}</td>
                    <td>
                      <span className="badge">{c.purpose === 'LessonSubscription' ? 'اشتراك' : c.purpose === 'BookOrder' ? 'ملزمة' : c.purpose === 'FeaturedTeacher' ? 'معلم مميز' : c.purpose}</span>
                    </td>
                    <td>{Number(c.amount).toLocaleString('ar-EG')} {c.currency}</td>
                    <td>
                      <span className={`badge ${c.status.toLowerCase()}`}>{checkoutStatusLabel(c.status)}</span>
                    </td>
                    <td>{c.providerMethod || '—'}</td>
                    <td style={{ fontSize: '0.8em' }}>{formatDateTimeCairo(c.createdAt)}</td>
                    <td style={{ fontSize: '0.8em' }}>{c.paidAt ? formatDateTimeCairo(c.paidAt) : '—'}</td>
                    <td style={{ fontSize: '0.7em', direction: 'ltr' }}>{c.orderReference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {checkouts.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                اضغط «تحديث» لتحميل العمليات
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Featured Teacher Plans ─── */}
      {tab === 'featuredPlans' && (
        <div className="panel">
          <div className="section-header">
            <h2>باقة المعلم المميز</h2>
            <button
              className="btn"
              onClick={async () => {
                try {
                  setFeaturedPlans(await fetchFeaturedPlans());
                } catch (e: unknown) {
                  showToast(getApiErrorMessage(e, 'تعذر تحميل باقات المعلمين'), 'err');
                }
              }}
            >
              تحديث
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المعلم</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>تاريخ الشراء</th>
                  <th>تاريخ الدفع</th>
                  <th>ينتهي في</th>
                </tr>
              </thead>
              <tbody>
                {featuredPlans.map((p) => (
                  <tr key={p.id}>
                    <td>{p.teacherName}</td>
                    <td>{Number(p.amount).toLocaleString('ar-EG')} {p.currency}</td>
                    <td>
                      <span className={`badge ${p.status.toLowerCase()}`}>{featuredPlanStatusLabel(p.status)}</span>
                    </td>
                    <td style={{ fontSize: '0.8em' }}>{formatDateTimeCairo(p.createdAt)}</td>
                    <td style={{ fontSize: '0.8em' }}>{p.paidAt ? formatDateTimeCairo(p.paidAt) : '—'}</td>
                    <td style={{ fontSize: '0.8em' }}>{p.endsAt ? formatDateTimeCairo(p.endsAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {featuredPlans.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                اضغط «تحديث» لتحميل الباقات
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
