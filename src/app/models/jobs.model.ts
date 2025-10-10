export interface JobSearchDto {
  keyword?: string;
  city?: string;
  jobType?: string;
  minSalary?: number;
  isRemote?: boolean;
}


export interface JobSummaryDto {
  jobId: number;
  title: string;
  companyName: string;
  locationCity: string;
  jobType: string;
  experienceLevel: string;
  jobStatus: string;
  postedAt: string;
  salaryMin?: number;
  salaryMax?: number;
  isRemote: boolean;
  ordersCount: number;
  isSaved?: boolean;
}

export interface JobDetailDto {
  jobId: number;
  title: string;
  companyName: string;
  companyId : number;
  locationCity: string;
  locationState: string;
  locationCountry: string;
  languagesRequired?: string;
  isRemote: boolean;
  jobType: string;
  experienceLevel: string;
  educationLevel: string;
  jobStatus: string;
  postedAt: string;
  salaryMin?: number;
  salaryMax?: number;
  description?: string;
  JobDeadline?: string | null;
  benefits?: string;
  categories: string[];
  skills: string[];
  isOwnerOfCompany : boolean;
  isSaved?: boolean;
}


export interface CreateJobRequestDto {
  title: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  JobDeadline?: string | null;
  languagesRequired?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  locationCountry?: string | null;
  isRemote: boolean;
  experienceLevel: string;
  benefits?: string | null;
  description: string;
  jobType: string;
  jobStatus: string;
  educationLevel: string;
  skills?: JobSkillInputDto[];
  categoryId?: number[];
}


export interface UpdateJobStatusDto {
  jobStatus: string;
}

export interface JobQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  type?: string;
  level?: string;
  city?: string;
  isRemote?: boolean | null;
  sort?: 'newest' | 'oldest' | 'salaryDesc' | 'salaryAsc';
  includeOrdersCount?: boolean;
}

export interface JobSearchDto {
  keyword?: string;
  city?: string;
  jobType?: string;
  minSalary?: number;
  isRemote?: boolean;
}


// استعلام صفحة وظائف الشركة
export interface JobQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  type?: string;
  level?: string;
  city?: string;
  isRemote?: boolean | null;
  sort?: 'newest'|'oldest'|'salaryDesc'|'salaryAsc';
  includeOrdersCount?: boolean; // <- لعرض عدد المتقدمين
}

// 🔹 ========== Jobs ==========


// المهارات المرسلة مع الوظيفة
export interface JobSkillInputDto {
  skillId: number;
  requiredProficiency: number;
  isMandatory: boolean;
}


// تحديث وظيفة
export interface UpdateJobRequestDto {
  jobId: number;
  title: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  JobDeadline?: string | null;
  languagesRequired?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  locationCountry?: string | null;
  isRemote: boolean;
  experienceLevel: string;
  benefits?: string | null;
  description?: string | null;
  jobType: string;
  jobStatus: string;
  educationLevel: string;
}


export interface UpdateJobFullDto extends UpdateJobRequestDto {
  skills?: JobSkillInputDto[];
  categoryId?: number[];
}


