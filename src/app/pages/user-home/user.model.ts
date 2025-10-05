export interface UserSkillDto {
  skillId: number;
  skillName: string;
  proficiency: number;
  yearsExperience: number;
}

export interface UserProfileDto {
  userId: number;
  fullName: string;
  email: string;
  gender?: string | null;
  dateOfBirth?: string | null;  
  bio?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  profilePhoto?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  employmentStatus: string;
  educationLevel?: string | null;
  educationField?: string | null;
  resumePath?: string | null;
  resumeUploadedAt?: string | null;
  salaryMin?: number | null;
  skills: UserSkillDto[];
  languages: string[];
}

export interface UpdateUserProfileDto {
  gender?: string | null;
  dateOfBirth?: string | null;
  bio?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  employmentStatus?: string | null;
  educationLevel?: string | null;
  educationField?: string | null;
  salaryMin?: number | null;
}

export interface AddUserSkillDto {
  skillId: number;
  proficiency: number;
  yearsExperience: number;
}

// src/app/services/order.models.ts
export interface CreateOrderRequest {
  jobId: number;
  coverLetter?: string | null;
  // لو ما رح ترفع ملف، ممكن تمرر resumePath (اختياري حسب الباك)
  resumePath?: string | null;
}

export interface OrderDetailDto {
  orderId: number;
  jobId: number;
  jobTitle: string;
  userId: number;
  applicantFullName: string;
  resumePath?: string | null;
  submittedAt: string; // ISO
  orderStatus: string;
}

export interface OrderSummaryDto {
  orderId: number;
  jobId: number;
  userId: number;
  jobTitle: string;
  applicantFullName: string;
  resumePath?: string | null;
  submittedAt: string; // ISO
  orderStatus: string;
}

export interface UpdateOrderStatusRequest {
  orderStatus: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}
