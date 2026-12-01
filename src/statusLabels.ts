/**
 * Canonical Arabic labels for backend status enums — single source of truth for the
 * admin dashboard so the same status word never renders differently in two places
 * (tables vs charts vs modals).
 */

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد المراجعة',
  Confirmed: 'مؤكد',
  Rejected: 'مرفوض',
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد المراجعة',
  Active: 'نشط',
  Rejected: 'مرفوض',
  Expired: 'منتهي',
  Cancelled: 'ملغى',
};

export const CHANGE_REQUEST_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد المراجعة',
  Approved: 'معتمد',
  Rejected: 'مرفوض',
};

export const FREE_SESSION_STATUS_LABELS: Record<string, string> = {
  Requested: 'بانتظار المعلم',
  TeacherRefused: 'رفض المعلم',
  PendingAdmin: 'بانتظار الإدارة',
  Confirmed: 'مؤكدة',
  AdminRejected: 'مرفوضة',
  Cancelled: 'ملغاة',
};

export const BOOK_STATUS_LABELS: Record<string, string> = {
  PendingAdmin: 'بانتظار المراجعة',
  Approved: 'منشور',
  Rejected: 'مرفوض',
  Unpublished: 'غير منشور',
};

export const BOOK_ORDER_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد المراجعة',
  Confirmed: 'مؤكد',
  Rejected: 'مرفوض',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  InstaPay: 'إنستاباي',
  VodafoneCash: 'فودافون كاش',
  Kashier: 'كاشير',
};

export const CHECKOUT_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد الدفع',
  Paid: 'مدفوع',
  Failed: 'فشل',
  Expired: 'منتهي',
};

export const FEATURED_PLAN_STATUS_LABELS: Record<string, string> = {
  Pending: 'قيد الدفع',
  Active: 'نشط',
  Failed: 'فشل',
};

export const CLASS_SESSION_STATUS_LABELS: Record<string, string> = {
  Scheduled: 'مجدولة',
  Excused: 'معتذر',
  Completed: 'منفّذة',
  Missed: 'لم تُنفَّذ',
  Cancelled: 'ملغاة',
};

function labelFrom(map: Record<string, string>, status: string | null | undefined): string {
  if (!status) return '—';
  return map[status] || status;
}

export const paymentStatusLabel = (status: string | null | undefined) =>
  labelFrom(PAYMENT_STATUS_LABELS, status);

export const subscriptionStatusLabel = (status: string | null | undefined) =>
  labelFrom(SUBSCRIPTION_STATUS_LABELS, status);

export const changeRequestStatusLabel = (status: string | null | undefined) =>
  labelFrom(CHANGE_REQUEST_STATUS_LABELS, status);

export const freeSessionStatusLabel = (status: string | null | undefined) =>
  labelFrom(FREE_SESSION_STATUS_LABELS, status);

export const bookStatusLabel = (status: string | null | undefined) =>
  labelFrom(BOOK_STATUS_LABELS, status);

export const bookOrderStatusLabel = (status: string | null | undefined) =>
  labelFrom(BOOK_ORDER_STATUS_LABELS, status);

export const paymentMethodLabel = (method: string | null | undefined) => {
  if (!method || !String(method).trim()) return PAYMENT_METHOD_LABELS.InstaPay;
  return labelFrom(PAYMENT_METHOD_LABELS, method);
};

export const classSessionStatusLabel = (status: string | null | undefined) =>
  labelFrom(CLASS_SESSION_STATUS_LABELS, status);

export const teacherApprovalLabel = (isApproved: boolean) => (isApproved ? 'منشور' : 'قيد المراجعة');

export const userActiveLabel = (isActive: boolean, isDeleted?: boolean) =>
  isDeleted ? 'محذوف' : isActive ? 'نشط' : 'معطّل';

export const checkoutStatusLabel = (status: string | null | undefined) =>
  labelFrom(CHECKOUT_STATUS_LABELS, status);

export const featuredPlanStatusLabel = (status: string | null | undefined) =>
  labelFrom(FEATURED_PLAN_STATUS_LABELS, status);
