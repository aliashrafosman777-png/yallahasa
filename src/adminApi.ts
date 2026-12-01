import { api } from './api';
import type {
  AdminChangeRequest,
  AdminCheckout,
  AdminClassSession,
  AdminFeaturedPlan,
  AdminSubscription,
  AdminTeacherDetail,
  AdminTeacherListItem,
  AdminTeacherUpdateBody,
  AppSetting,
  AuthLoginResponse,
  AuthMe,
  BookOrder,
  CatalogMasterSubject,
  CatalogSchoolYear,
  CatalogSchoolType,
  DashboardStats,
  FreeSessionRequest,
  PaymentAdmin,
  FinanceQuery,
  FinanceSummary,
  FinanceTransactionsPage,
  TeacherBalance,
  TeacherBook,
  TeacherDeduction,
  TeacherPayout,
  CatalogMutationResponse,
  UpsertCatalogSubjectBody,
  UpsertSchoolYearBody,
  UpsertSchoolTypeBody,
  UserAdmin,
} from './types';

export const SETTINGS_INSTAPAY = 'InstaPayNumber';
export const SETTINGS_VODAFONE_CASH = 'VodafoneCashNumber';
export const SETTINGS_COMMISSION = 'PlatformCommissionPercent';
export const SETTINGS_SUPPORT_WHATSAPP = 'SupportWhatsAppNumber';

export type FaqItem = {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
};

export type UpsertFaqBody = {
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  sortOrder: number;
  isActive: boolean;
};

export async function adminLogin(email: string, password: string) {
  const { data } = await api.post<AuthLoginResponse>('/api/auth/admin-login', { email, password });
  return data;
}

export async function fetchAuthMe() {
  const { data } = await api.get<AuthMe>('/api/auth/me');
  return data;
}

export async function fetchDashboardStats() {
  const { data } = await api.get<DashboardStats>('/api/admin/dashboard');
  return data;
}

export async function fetchPayments(status?: string) {
  const { data } = await api.get<PaymentAdmin[]>('/api/admin/payments', {
    params: status && status !== 'all' ? { status } : undefined,
  });
  return data;
}

export async function fetchFinanceSummary(query: FinanceQuery = {}) {
  const { data } = await api.get<FinanceSummary>('/api/admin/finance/summary', {
    params: cleanFinanceParams(query),
  });
  return data;
}

export async function fetchFinanceTransactions(query: FinanceQuery = {}) {
  const { data } = await api.get<FinanceTransactionsPage>('/api/admin/finance/transactions', {
    params: cleanFinanceParams(query),
  });
  return data;
}

function cleanFinanceParams(query: FinanceQuery) {
  const params: Record<string, string | number> = {};
  if (query.year) params.year = query.year;
  if (query.month) params.month = query.month;
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  if (query.status && query.status !== 'all') params.status = query.status;
  if (query.source && query.source !== 'all') params.source = query.source;
  if (query.q?.trim()) params.q = query.q.trim();
  if (query.teacherProfileId) params.teacherProfileId = query.teacherProfileId;
  if (query.page) params.page = query.page;
  if (query.pageSize) params.pageSize = query.pageSize;
  return params;
}

export async function fetchTeacherBalances(filter?: string, q?: string) {
  const { data } = await api.get<TeacherBalance[]>('/api/admin/teacher-balances', {
    params: {
      ...(filter && filter !== 'all' ? { filter } : {}),
      ...(q?.trim() ? { q: q.trim() } : {}),
    },
  });
  return data;
}

export async function fetchTeacherPayouts(teacherProfileId?: string) {
  const { data } = await api.get<TeacherPayout[]>('/api/admin/teacher-payouts', {
    params: teacherProfileId ? { teacherProfileId } : undefined,
  });
  return data;
}

export async function createTeacherPayout(
  teacherProfileId: string,
  amount: number,
  file: File,
  note?: string
) {
  const form = new FormData();
  form.append('teacherProfileId', teacherProfileId);
  form.append('amount', String(amount));
  if (note) form.append('note', note);
  form.append('file', file);
  const { data } = await api.post<{ message?: string; balanceDue?: number }>(
    '/api/admin/teacher-payouts',
    form
  );
  return data;
}

export async function fetchTeacherDeductions(teacherProfileId?: string) {
  const { data } = await api.get<TeacherDeduction[]>('/api/admin/teacher-deductions', {
    params: teacherProfileId ? { teacherProfileId } : undefined,
  });
  return data;
}

export async function createTeacherDeduction(
  teacherProfileId: string,
  amount: number,
  reason: string,
  type: string = 'Absence',
  classSessionId?: string | null
) {
  const { data } = await api.post<{ message?: string; balanceDue?: number }>(
    '/api/admin/teacher-deductions',
    {
      teacherProfileId,
      amount,
      reason,
      type,
      classSessionId: classSessionId || null,
    }
  );
  return data;
}

export async function fetchTeachers() {
  const { data } = await api.get<AdminTeacherListItem[]>('/api/admin/teachers');
  return data;
}

export async function fetchTeacherDetail(id: string) {
  const { data } = await api.get<AdminTeacherDetail>(`/api/admin/teachers/${id}`);
  return data;
}

export async function updateTeacher(id: string, body: AdminTeacherUpdateBody) {
  const { data } = await api.put<{ message?: string }>(`/api/admin/teachers/${id}`, body);
  return data;
}

export async function approveTeacher(id: string, approve: boolean, adminNote?: string) {
  const { data } = await api.put<{ message?: string; isApproved?: boolean }>(
    `/api/admin/teachers/${id}/approve`,
    { approve, adminNote }
  );
  return data;
}

export async function fetchUsers() {
  const { data } = await api.get<UserAdmin[]>('/api/admin/users');
  return data;
}

export async function setUserActive(id: string, isActive: boolean) {
  const { data } = await api.put<{ message?: string }>(`/api/admin/users/${id}/active`, { isActive });
  return data;
}

export async function fetchSubscriptions() {
  const { data } = await api.get<AdminSubscription[]>('/api/admin/subscriptions');
  return data;
}

export async function cancelSubscription(id: string, note?: string) {
  const { data } = await api.post<{
    message?: string;
    cancelledSessions?: number;
    dueAmount?: number;
    refundId?: string | null;
  }>(`/api/admin/subscriptions/${id}/cancel`, { note: note || null });
  return data;
}

export type AdminSubscriptionRefund = {
  id: string;
  subscriptionId: string;
  studentId: string;
  studentName: string;
  studentPhone?: string | null;
  studentEmail: string;
  teacherProfileId: string;
  teacherName: string;
  subjectName?: string | null;
  gradeName?: string | null;
  sessionsRemainingAtCancel: number;
  sessionsCount: number;
  unitPrice: number;
  packAmount: number;
  dueAmount: number;
  status: string;
  note?: string | null;
  adminNote?: string | null;
  transferImageUrl?: string | null;
  createdAt: string;
  paidAt?: string | null;
};

export async function fetchSubscriptionRefunds(status?: string) {
  const { data } = await api.get<AdminSubscriptionRefund[]>(
    '/api/admin/subscription-refunds',
    { params: status && status !== 'all' ? { status } : undefined }
  );
  return data;
}

export async function markSubscriptionRefundPaid(
  id: string,
  file: File,
  amount?: number,
  note?: string
) {
  const form = new FormData();
  if (amount != null && Number.isFinite(amount)) form.append('amount', String(amount));
  if (note) form.append('note', note);
  form.append('file', file);
  const { data } = await api.post<{ message?: string }>(
    `/api/admin/subscription-refunds/${id}/mark-paid`,
    form
  );
  return data;
}

export type AdminSubscriptionCancelRequest = {
  id: string;
  subscriptionId: string;
  teacherProfileId: string;
  teacherName: string;
  studentName: string;
  studentPhone?: string | null;
  subjectName?: string | null;
  gradeName?: string | null;
  sessionType: string;
  sessionsRemaining: number;
  sessionsCount: number;
  subscriptionStatus: string;
  status: string;
  teacherNote?: string | null;
  adminNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
};

export async function fetchSubscriptionCancelRequests(status = 'Pending') {
  const { data } = await api.get<AdminSubscriptionCancelRequest[]>(
    '/api/admin/subscription-cancel-requests',
    { params: { status } }
  );
  return data;
}

export async function reviewSubscriptionCancelRequest(
  id: string,
  approve: boolean,
  adminNote?: string
) {
  const { data } = await api.post<{
    message?: string;
    cancelledSessions?: number;
    dueAmount?: number;
    refundId?: string | null;
  }>(`/api/admin/subscription-cancel-requests/${id}/review`, { approve, adminNote });
  return data;
}

export async function fetchAdminSessions(status?: string, sessionId?: string) {
  const { data } = await api.get<AdminClassSession[]>('/api/admin/sessions', {
    params: {
      ...(status && status !== 'all' ? { status } : {}),
      ...(sessionId ? { sessionId } : {}),
    },
  });
  return data;
}

export async function fetchChangeRequests(status = 'Pending') {
  const { data } = await api.get<AdminChangeRequest[]>('/api/admin/change-requests', {
    params: { status },
  });
  return data;
}

export async function reviewChangeRequest(id: string, approve: boolean, adminNote?: string) {
  const { data } = await api.post<{ message?: string }>(`/api/admin/change-requests/${id}/review`, {
    approve,
    adminNote,
  });
  return data;
}

export async function fetchSetting(key: string) {
  const { data } = await api.get<AppSetting>(`/api/admin/settings/${key}`);
  return data;
}

export async function updateSetting(key: string, value: string) {
  const { data } = await api.put<{ message?: string; key?: string; value?: string }>(
    `/api/admin/settings/${key}`,
    { value }
  );
  return data;
}

export async function fetchAdminFaqs(includeInactive = true) {
  const { data } = await api.get<FaqItem[]>('/api/admin/faqs', {
    params: { includeInactive },
  });
  return data;
}

export async function createFaq(body: UpsertFaqBody) {
  const { data } = await api.post<{ message?: string; item?: FaqItem }>('/api/admin/faqs', body);
  return data;
}

export async function updateFaq(id: string, body: UpsertFaqBody) {
  const { data } = await api.put<{ message?: string }>(`/api/admin/faqs/${id}`, body);
  return data;
}

export async function deleteFaq(id: string) {
  const { data } = await api.delete<{ message?: string }>(`/api/admin/faqs/${id}`);
  return data;
}

/** Single school-types fetcher (replaces former duplicate helpers). */
export async function fetchAdminSchoolTypes(params?: {
  countryCode?: string;
  includeInactive?: boolean;
}) {
  const { data } = await api.get<CatalogSchoolType[]>('/api/admin/school-types', {
    params: {
      ...(params?.countryCode ? { countryCode: params.countryCode } : {}),
      includeInactive: params?.includeInactive ?? false,
    },
  });
  return data;
}

export async function fetchFreeSessions(status?: string) {
  const { data } = await api.get<FreeSessionRequest[]>('/api/admin/free-sessions', {
    params: status && status !== 'all' ? { status } : undefined,
  });
  return data;
}

export async function reviewFreeSession(id: string, approve: boolean, note?: string) {
  const { data } = await api.post<{ message?: string }>(`/api/admin/free-sessions/${id}/review`, {
    approve,
    note,
  });
  return data;
}

export async function fetchBooks(status?: string) {
  const { data } = await api.get<TeacherBook[]>('/api/admin/books', {
    params: status && status !== 'all' ? { status } : undefined,
  });
  return data;
}

export async function reviewBook(id: string, approve: boolean, note?: string) {
  const { data } = await api.post<{ message?: string }>(`/api/admin/books/${id}/review`, {
    approve,
    note,
  });
  return data;
}

export async function fetchBookOrders(status?: string) {
  const { data } = await api.get<BookOrder[]>('/api/admin/book-orders', {
    params: status && status !== 'all' ? { status } : undefined,
  });
  return data;
}

export async function reviewBookOrder(id: string, approve: boolean, note?: string) {
  const { data } = await api.post<{ message?: string }>(`/api/admin/book-orders/${id}/review`, {
    approve,
    note,
  });
  return data;
}

export async function reviewPayment(id: string, approve: boolean, note?: string) {
  const { data } = await api.post<{ message?: string }>(`/api/admin/payments/${id}/review`, {
    approve,
    note,
  });
  return data;
}

export async function uploadTeacherPortfolio(teacherId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  // Do not set Content-Type manually — browser must add multipart boundary.
  const { data } = await api.post<{ portfolioImageUrl?: string; avatarUrl?: string }>(
    `/api/media/teachers/${teacherId}/portfolio`,
    form
  );
  return data;
}

export async function createSchoolType(body: UpsertSchoolTypeBody) {
  const { data } = await api.post<CatalogMutationResponse>('/api/admin/school-types', body);
  return data;
}

export async function fetchAdminSchoolYears(params?: {
  countryCode?: string;
  includeInactive?: boolean;
}) {
  const { data } = await api.get<CatalogSchoolYear[]>('/api/admin/school-years', {
    params: {
      ...(params?.countryCode ? { countryCode: params.countryCode } : {}),
      includeInactive: params?.includeInactive ?? true,
    },
  });
  return data;
}

export async function createSchoolYear(body: UpsertSchoolYearBody) {
  const { data } = await api.post<CatalogMutationResponse>('/api/admin/school-years', body);
  return data;
}

export async function updateSchoolYear(id: string, body: UpsertSchoolYearBody) {
  const { data } = await api.put<CatalogMutationResponse>(`/api/admin/school-years/${id}`, body);
  return data;
}

export async function updateSchoolType(id: string, body: UpsertSchoolTypeBody) {
  const { data } = await api.put<CatalogMutationResponse>(`/api/admin/school-types/${id}`, body);
  return data;
}

export async function deleteSchoolType(id: string) {
  const { data } = await api.delete<{ message?: string }>(`/api/admin/school-types/${id}`);
  return data;
}

export async function fetchAdminSubjects(params?: {
  countryCode?: string;
  includeInactive?: boolean;
}) {
  const { data } = await api.get<CatalogMasterSubject[]>('/api/admin/subjects', { params });
  return data;
}

export async function createSubject(body: UpsertCatalogSubjectBody) {
  const { data } = await api.post<CatalogMutationResponse>('/api/admin/subjects', body);
  return data;
}

export async function updateSubject(id: string, body: UpsertCatalogSubjectBody) {
  const { data } = await api.put<CatalogMutationResponse>(`/api/admin/subjects/${id}`, body);
  return data;
}

export async function deleteSubject(id: string) {
  const { data } = await api.delete<{ message?: string }>(`/api/admin/subjects/${id}`);
  return data;
}

export async function linkSubject(
  subjectId: string,
  body: { schoolTypeId: string; sortOrder?: number; isActive?: boolean }
) {
  const { data } = await api.post(`/api/admin/subjects/${subjectId}/link`, body);
  return data;
}

export async function unlinkSubject(subjectId: string, schoolTypeId: string) {
  const { data } = await api.delete(`/api/admin/subjects/${subjectId}/link/${schoolTypeId}`);
  return data;
}

/** Notifications (admin account inbox) */
export async function fetchNotifications(page = 1, pageSize = 50, unreadOnly = false) {
  const { data } = await api.get('/api/notifications', {
    params: { page, pageSize, ...(unreadOnly ? { unreadOnly: true } : {}) },
  });
  return data as {
    items: Array<{
      id: number;
      title: string;
      message: string;
      type: string;
      priority?: string;
      isRead: boolean;
      createdAt: string;
      metadata?: string | null;
    }>;
    unreadCount: number;
    total?: number;
    page?: number;
    pageSize?: number;
  };
}

export async function markNotificationRead(id: number) {
  const { data } = await api.post(`/api/notifications/${id}/mark-read`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.post('/api/notifications/mark-all-read');
  return data;
}

// ── Kashier Checkouts ────────────────────────────────────────────

export async function fetchCheckouts(status?: string, purpose?: string) {
  const params: Record<string, string> = {};
  if (status && status !== 'all') params.status = status;
  if (purpose && purpose !== 'all') params.purpose = purpose;
  const { data } = await api.get<AdminCheckout[]>('/api/admin/checkouts', { params });
  return data;
}

// ── Featured Teacher Plans ───────────────────────────────────────

export async function fetchFeaturedPlans() {
  const { data } = await api.get<AdminFeaturedPlan[]>('/api/admin/featured-plans');
  return data;
}
