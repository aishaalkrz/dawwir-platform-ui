// =======================================
// Core (متوافقة مع System.Text.Json camelCase)
// =======================================

export interface DateRange {
  from?: string | null; // ISO string
  to?: string | null;   // ISO string
}

export interface PaginationRequest {
  pageNumber: number;
  pageSize: number;
}

export interface SortRequest {
  sortBy?: string | null;
  sortDir?: string | null; // 'asc' | 'desc'
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

// =======================================
// Dashboard
// =======================================

export interface RolesBreakdownDto {
  systemAdmins: number;
  systemUsers: number;
  companyOwners: number;
  companyEmployees: number;
}
export interface AdminDashboardSummaryDto {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  totalCompanies: number;
  approvedCompanies: number;
  pendingCompanies: number;
  suspendedCompanies: number;
  totalJobs: number;
  openJobs: number;
  closedJobs: number;
  totalOrders: number;
  hiredCount: number;
  rejectedCount: number;
  newOrdersLast7Days: number;
  rolesBreakdown?: RolesBreakdownDto;
}
export interface AdminTopCompanyDto {
  companyId: number;
  companyName: string;
  owners: string[];
  employeesCount: number;
  openJobsCount: number;
}
// =======================================
// Users
// =======================================

export interface AdminUserListItemDto {
  userId: number;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;       // DateTime -> ISO
  nationalStatus: string;
  avatarUrl : string | null;
}

export interface AdminUserDetailDto {
  userId: number;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;       // DateTime -> ISO
  nationalNumber: string;
  nationalStatus: string;
  deactivatedAt?: string | null;  // DateTime? -> ISO
  deactivateReason?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  desiredSalaryMin?: number | null;
}

export interface AdminUserFilter {
  search?: string | null;
  isActive?: boolean | null;
  createdAt?: DateRange | null;
}

export interface AdminUserListRequest {
  filter: AdminUserFilter;
  pagination: PaginationRequest;
  sort: SortRequest;
}

export interface AdminUserListResponse {
  data: PagedResult<AdminUserListItemDto>;
}

// Commands
export interface AdminUserActivateCommand { userId: number; }
export interface AdminUserDeactivateCommand { userId: number; reason?: string | null; }
export interface AdminUserHardDeleteCommand { userId: number; }

// Roles (اختياري)
export interface AdminAssignRoleCommand { userId: number; roleId: number; }
export interface AdminRevokeRoleCommand { userId: number; roleId: number; }

// =======================================
// Companies
// =======================================

export interface AdminCompanyListItemDto {
  companyId: number;
  companyName: string;
  industry?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  logoUrl?: string | null;
  companyStatus: string;   // Approved / Pending / Suspended
  jobsCount: number;
  averageRating: number;
  reviewsCount: number;
}

export interface AdminCompanyMemberDto {
  userId: number;
  fullName: string;
  email: string;
  roleName: string;
}

export interface AdminCompanyDetailDto {
  companyId: number;
  companyName: string;
  industry?: string | null;
  description?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  logoUrl?: string | null;
  sizeRange: string;
  foundedYear?: number | null;
  companyStatus: string;
  averageRating: number;
  reviewsCount: number;
  members: AdminCompanyMemberDto[];
}

export interface AdminCompanyFilter {
  search?: string | null;
  companyStatus?: string | null; // Approved / Pending / Suspended
  country?: string | null;
}

export interface AdminCompanyListRequest {
  filter: AdminCompanyFilter;
  pagination: PaginationRequest;
  sort: SortRequest;
}

export interface AdminCompanyListResponse {
  data: PagedResult<AdminCompanyListItemDto>;
}

// Company Commands
export interface AdminCompanyApproveCommand { companyId: number; }
export interface AdminCompanySuspendCommand { companyId: number; reason?: string | null; }
export interface AdminCompanySetStatusCommand { companyId: number; companyStatus: string; reason?: string | null; }

// =======================================
// Jobs
// =======================================

export interface AdminJobSkillDto {
  skillId: number;
  skillName: string;
  requiredProficiency: number;
  isMandatory: boolean;
}

export interface AdminJobListItemDto {
  jobId: number;
  companyId: number;
  companyName: string;
  title: string;
  jobStatus: string;
  jobType: string;
  experienceLevel: string;
  isRemote: boolean;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postedAt: string;            // DateTime -> ISO
  jobDeadline?: string | null; // DateTime? -> ISO
  salaryMin?: number | null;   // decimal? -> number
  salaryMax?: number | null;   // decimal? -> number
  ordersCount: number;
}

export interface AdminJobDetailDto {
  jobId: number;
  companyId: number;
  companyName: string;
  title: string;
  jobStatus: string;
  jobType: string;
  experienceLevel: string;
  isRemote: boolean;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postedAt: string;            // DateTime -> ISO
  jobDeadline?: string | null; // DateTime? -> ISO
  salaryMin?: number | null;
  salaryMax?: number | null;
  description?: string | null;
  benefits?: string | null;
  categories: string[];
  skills: AdminJobSkillDto[];
}

export interface AdminJobFilter {
  search?: string | null;
  status?: string | null;     // open / paused / closed / filled
  isRemote?: boolean | null;
  country?: string | null;
  postedAt?: DateRange | null;
}

export interface AdminJobListRequest {
  filter: AdminJobFilter;
  pagination: PaginationRequest;
  sort: SortRequest;
}

export interface AdminJobListResponse {
  data: PagedResult<AdminJobListItemDto>;
}

// Commands
export interface AdminJobSetStatusCommand { jobId: number; companyId: number; jobStatus: string; }

// =======================================
// Orders
// =======================================

export interface AdminOrderListItemDto {
  orderId: number;
  jobId: number;
  companyId: number;
  companyName: string;
  jobTitle: string;
  userId: number;
  candidateName: string;
  candidateEmail: string;
  orderStatus: string;
  submittedAt: string; // DateTimeOffset -> ISO
}

export interface AdminOrderDetailDto {
  orderId: number;
  jobId: number;
  companyId: number;
  companyName: string;
  jobTitle: string;
  userId: number;
  candidateName: string;
  candidateEmail: string;
  orderStatus: string;
  submittedAt: string; // DateTimeOffset -> ISO
  resumePath?: string | null;
  coverLetter?: string | null;
  interviewAt?: string | null; // DateTimeOffset?
  note?: string | null;
  hiredAt?: string | null;     // DateTimeOffset?
  hiredForJobId?: number | null;
}

export interface AdminOrderFilter {
  status?: string | null;      // submitted / shortlisted / interviewed / rejected / hired ...
  submittedAt?: DateRange | null;
  companyId?: number | null;
  jobId?: number | null;
}

export interface AdminOrderListRequest {
  filter: AdminOrderFilter;
  pagination: PaginationRequest;
  sort: SortRequest;
}

export interface AdminOrderListResponse {
  data: PagedResult<AdminOrderListItemDto>;
}

// Commands
export interface AdminOrderSetStatusCommand { orderId: number; orderStatus: string; }
export interface AdminOrderScheduleInterviewCommand { orderId: number; interviewAt: string; note?: string | null; }
export interface AdminOrderMarkHiredCommand { orderId: number; hiredAt: string; hiredForJobId: number; }
export interface AdminOrderRejectCommand { orderId: number; note?: string | null; }

// =======================================
// Reviews
// =======================================

export interface AdminReviewListItemDto {
  reviewId: number;
  companyId: number;
  companyName: string;
  userId: number;
  userName: string;
  rating: number;
  reviewText?: string | null;
  createdAt: string; // DateTime -> ISO
}

export interface AdminReviewFilter {
  companyId?: number | null;
  minRating?: number | null;
  createdAt?: DateRange | null;
}

export interface AdminReviewListRequest {
  filter: AdminReviewFilter;
  pagination: PaginationRequest;
  sort: SortRequest;
}

export interface AdminReviewListResponse {
  data: PagedResult<AdminReviewListItemDto>;
}


// admin.service.ts
export interface TimeSeriesPoint { date: string; count: number }
export interface AdminTimeSeriesResponse {
  users: TimeSeriesPoint[];
  jobs: TimeSeriesPoint[];
  orders: TimeSeriesPoint[];
}
