/** Admin ↔ backend API contracts (camelCase JSON from ASP.NET). */

export type DashboardStats = {
  students: number;
  teachers: number;
  activeSubscriptions: number;
  pendingPayments: number;
  monthRevenue: number;
  pendingTeachers?: number;
  pendingChangeRequests?: number;
  monthGross?: number;
  monthTeacherDues?: number;
  commissionPercent?: number;
  pendingFreeSessions?: number;
  pendingBooks?: number;
  pendingBookOrders?: number;
};

export type AppSetting = {
  key: string;
  value?: string | null;
};

export type AuthMe = {
  id: string;
  email: string;
  fullName?: string | null;
  role: string;
  avatarUrl?: string | null;
  countryCode?: string;
};

export type AuthLoginResponse = {
  token: string;
  userId: string;
  email: string;
  role: string;
  fullName?: string | null;
};

export type UserAdmin = {
  id: string;
  email: string;
  fullName?: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  phone?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
};

export type GradeOffer = {
  gradeName: string;
  monthlyPrice: number;
  startDate?: string | null;
  isEnabled: boolean;
};

export type SubjectOffer = {
  subjectName: string;
  curriculumCountryCode?: string;
  currencyCode?: string;
  /** Egypt MoE grade label — required for new grade×subject pricing */
  gradeName?: string | null;
  /** Distinguishes multiple sections for the same grade×subject (أ / ب / …). */
  offerLabel?: string | null;
  offerOneToOne?: boolean;
  oneToOnePrice?: number | null;
  offerGroup?: boolean;
  groupPrice?: number | null;
  oneToOneDayOfWeek?: number | null;
  oneToOneTime?: string | null;
  oneToOneDayOfWeek2?: number | null;
  oneToOneTime2?: string | null;
  groupDayOfWeek?: number | null;
  groupTime?: string | null;
  groupDayOfWeek2?: number | null;
  groupTime2?: string | null;
};

export type Review = {
  id: string;
  teacherProfileId: string;
  studentId: string;
  studentName: string;
  stars: number;
  comment?: string | null;
  createdAt: string;
};

export type SessionReview = {
  id: string;
  classSessionId: string;
  teacherProfileId: string;
  studentId: string;
  studentName: string;
  subjectName?: string | null;
  sessionNumber: number;
  scheduledAt: string;
  stars: number;
  comment?: string | null;
  createdAt: string;
};

export type AdminTeacherListItem = {
  id: string;
  fullName: string;
  subject: string;
  subjects: string[];
  subjectOffers: SubjectOffer[];
  langTrack: string;
  bio: string;
  payoutNumber: string;
  videoUrl: string;
  isApproved: boolean;
  isAvailable: boolean;
  badge: string;
  adminNote?: string | null;
  rating: number;
  reviewsCount: number;
  countryCode: string;
  countryCodes: string[];
  offerOneToOne: boolean;
  oneToOnePrice?: number | null;
  offerGroup: boolean;
  groupPrice?: number | null;
  teachingStartsOn?: string | null;
  teachingEndsOn?: string | null;
  gradeOffers: GradeOffer[];
  email: string;
  offers: number;
  students: number;
  createdAt: string;
  reviewedAt?: string | null;
  phone?: string | null;
};

export type AdminTeacherDetail = AdminTeacherListItem & {
  portfolioImageUrl?: string | null;
  profileAvatarUrl?: string | null;
  avatarUrl?: string | null;
  zoomLink?: string | null;
  reviews: Review[];
  sessionReviews?: SessionReview[];
};

export type PaymentAdmin = {
  id: string;
  subscriptionId: string;
  studentEmail: string;
  studentName: string;
  teacherName: string;
  senderNumber: string;
  amount: number;
  status: string;
  createdAt: string;
  platformFee?: number | null;
  teacherNet?: number | null;
  commissionPercent?: number | null;
  paymentMethod?: string | null;
  studentPhone?: string | null;
};

export type FinanceMonthBucket = {
  year: number;
  month: number;
  gross: number;
  platformFee: number;
  teacherNet: number;
  packCount: number;
  bookCount: number;
};

export type FinanceSummary = {
  fromUtc: string;
  toUtcExclusive: string;
  year?: number | null;
  month?: number | null;
  grossConfirmed: number;
  platformRevenue: number;
  teacherNetCredited: number;
  packGrossConfirmed: number;
  bookGrossConfirmed: number;
  packPlatformRevenue: number;
  bookPlatformRevenue: number;
  payoutsTotal: number;
  deductionsTotal: number;
  pendingGross: number;
  confirmedPackCount: number;
  confirmedBookCount: number;
  pendingPackCount: number;
  pendingBookCount: number;
  rejectedPackCount: number;
  rejectedBookCount: number;
  commissionPercent: number;
  monthlyBreakdown: FinanceMonthBucket[];
};

export type FinanceTransaction = {
  id: string;
  source: 'Pack' | 'Book' | string;
  status: string;
  amount: number;
  platformFee?: number | null;
  teacherNet?: number | null;
  commissionPercent?: number | null;
  studentName: string;
  studentEmail: string;
  teacherName: string;
  teacherProfileId: string;
  senderNumber?: string | null;
  bookTitle?: string | null;
  subscriptionId?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  effectiveAt: string;
  paymentMethod?: string | null;
};

export type FinanceTransactionsPage = {
  page: number;
  pageSize: number;
  totalCount: number;
  fromUtc: string;
  toUtcExclusive: string;
  items: FinanceTransaction[];
};

export type FinanceQuery = {
  year?: number;
  month?: number;
  from?: string;
  to?: string;
  status?: string;
  source?: string;
  q?: string;
  teacherProfileId?: string;
  page?: number;
  pageSize?: number;
};

/** Admin teacher money ledger row (confirmed nets − payouts − deductions). */
export type TeacherBalance = {
  teacherProfileId: string;
  fullName: string;
  email: string;
  payoutNumber: string;
  isApproved: boolean;
  totalEarned: number;
  packEarned: number;
  bookEarned: number;
  totalPaidOut: number;
  totalDeductions: number;
  balanceDue: number;
  pendingStudentGross: number;
  pendingStudentEstimatedNet: number;
  pendingStudentPayments: number;
  pendingBookOrders: number;
  confirmedPaymentCount: number;
  confirmedBookOrderCount: number;
  lastEarnedAt?: string | null;
  lastPaidOutAt?: string | null;
};

export type TeacherPayout = {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  amount: number;
  note?: string | null;
  transferImageUrl?: string | null;
  paidAt: string;
  createdAt: string;
};

export type TeacherDeduction = {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  amount: number;
  type: string;
  reason: string;
  classSessionId?: string | null;
  createdAt: string;
};

export type AdminSubscription = {
  id: string;
  student: string;
  teacher: string;
  gradeName: string;
  subjectName?: string | null;
  sessionType: string;
  sessionsCount: number;
  sessionsRemaining: number;
  unitPrice: number;
  amount: number;
  localAmount?: number | null;
  localCurrency?: string;
  curriculumCountryCode?: string;
  status: string;
  createdAt: string;
  endsAt?: string | null;
  studentPhone?: string | null;
};

export type AdminClassSession = {
  id: string;
  subscriptionId: string;
  studentName: string;
  teacherName: string;
  subjectName?: string | null;
  gradeName?: string | null;
  sessionType: string;
  sessionNumber: number;
  scheduledAt: string;
  status: string;
  isMakeup: boolean;
  zoomLink?: string | null;
  createdAt: string;
  outcomeConfirmedAt?: string | null;
  outcomeConfirmedByUserId?: string | null;
  studentAttendanceConfirmedAt?: string | null;
};

export type TeachingChangeSnapshot = {
  langTrack?: string;
  bio?: string;
  videoUrl?: string;
  subjects?: string[];
  subjectOffers?: SubjectOffer[];
  countryCodes?: string[];
  gradeOffers?: GradeOffer[];
  teachingStartsOn?: string | null;
  teachingEndsOn?: string | null;
  offerOneToOne?: boolean;
  oneToOnePrice?: number | null;
  offerGroup?: boolean;
  groupPrice?: number | null;
};

export type AdminChangeRequest = {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  email: string;
  status: string;
  teacherNote?: string | null;
  adminNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  live?: TeachingChangeSnapshot | null;
  proposed?: TeachingChangeSnapshot | null;
};

export type FreeSessionRequest = {
  id: string;
  studentId: string;
  studentName: string;
  teacherProfileId: string;
  teacherName: string;
  subjectName: string;
  gradeName?: string | null;
  status: string;
  studentNote?: string | null;
  teacherRefuseReason?: string | null;
  adminNote?: string | null;
  proposedAt?: string | null;
  reviewedAt?: string | null;
  subscriptionId?: string | null;
  classSessionId?: string | null;
  createdAt: string;
  zoomLink?: string | null;
  studentPhone?: string | null;
};

export type TeacherBook = {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  title: string;
  description: string;
  countryCode: string;
  schoolTypeId?: string | null;
  schoolTypeName: string;
  gradeName: string;
  subjectName: string;
  price: number;
  priceCurrency?: string;
  coverImageUrl?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileContentType?: string | null;
  status: string;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BookOrder = {
  id: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  teacherProfileId: string;
  teacherName: string;
  amount: number;
  localAmount?: number | null;
  localCurrency?: string;
  bookPriceCurrency?: string;
  senderNumber: string;
  status: string;
  platformFee?: number | null;
  teacherNet?: number | null;
  commissionPercent?: number | null;
  adminNote?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  bookDescription?: string | null;
  bookCountryCode?: string | null;
  bookSchoolTypeName?: string | null;
  bookGradeName?: string | null;
  bookSubjectName?: string | null;
  bookCoverImageUrl?: string | null;
  bookPrice?: number | null;
  bookFileUrl?: string | null;
  bookFileName?: string | null;
  bookFileContentType?: string | null;
  paymentMethod?: string | null;
  studentPhone?: string | null;
};

export type AdminCheckout = {
  id: string;
  purpose: string;
  referenceId: string;
  orderReference: string;
  provider: string;
  providerSessionId: string;
  checkoutUrl: string;
  amount: number;
  currency: string;
  status: string;
  providerTransactionId?: string | null;
  providerMethod?: string | null;
  providerStatus?: string | null;
  failureReason?: string | null;
  createdAt: string;
  expiresAt: string;
  paidAt?: string | null;
  updatedAt: string;
  userName: string;
  userId: string;
};

export type AdminFeaturedPlan = {
  id: string;
  teacherProfileId: string;
  teacherName: string;
  amount: number;
  currency: string;
  status: string;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt: string;
  paidAt?: string | null;
};

/** Nested subject on admin school-type list (matches AdminController.ListSchoolTypes). */
export type CatalogLinkedSubject = {
  id: string;
  schoolTypeId?: string;
  countryCode?: string;
  nameAr: string;
  nameEn: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
  linkActive?: boolean;
};

/** Matches AdminController.ListSchoolTypes anonymous projection. */
export type CatalogSchoolType = {
  id: string;
  countryCode: string;
  nameAr: string;
  nameEn: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
  subjectCount?: number;
  subjects: CatalogLinkedSubject[];
};

export type CatalogSchoolYear = {
  id: string;
  code: string;
  countryCode: string;
  nameAr: string;
  nameEn: string;
  stage: 'kindergarten' | 'primary' | 'intermediate' | 'secondary' | 'vocational' | 'other';
  sortOrder: number;
  isActive: boolean;
  value: string;
};

/** Matches AdminController.ListSubjects. */
export type CatalogMasterSubject = {
  id: string;
  countryCode: string;
  nameAr: string;
  nameEn: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
  schoolTypeIds: string[];
  schoolTypes: {
    schoolTypeId: string;
    nameAr: string;
    nameEn: string;
    sortOrder: number;
    isActive: boolean;
  }[];
};

/** Body for PUT /api/admin/teachers/{id} — mirrors AdminTeacherUpdateDto. */
export type AdminTeacherUpdateBody = {
  fullName: string;
  langTrack: string;
  bio: string;
  payoutNumber: string;
  videoUrl: string;
  subjects: string[];
  countryCodes: string[];
  subjectOffers?: SubjectOffer[] | null;
  gradeOffers?: GradeOffer[] | null;
  offerOneToOne?: boolean;
  oneToOnePrice?: number | null;
  offerGroup?: boolean;
  groupPrice?: number | null;
  adminNote?: string | null;
  isAvailable?: boolean | null;
  teachingStartsOn?: string | null;
  teachingEndsOn?: string | null;
};

export type UpsertSchoolTypeBody = {
  countryCode: string;
  nameAr: string;
  nameEn: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpsertSchoolYearBody = {
  code: string;
  countryCode: string;
  nameAr: string;
  nameEn: string;
  stage: CatalogSchoolYear['stage'];
  sortOrder?: number;
  isActive?: boolean;
};

export type UpsertCatalogSubjectBody = {
  nameAr: string;
  nameEn: string;
  countryCode?: string | null;
  schoolTypeId?: string | null;
  schoolTypeIds?: string[] | null;
  sortOrder?: number;
  isActive?: boolean;
};

/** ASP.NET catalog mutations return `{ message, id? }` — not the full entity. */
export type CatalogMutationResponse = {
  message?: string;
  id?: string;
};
