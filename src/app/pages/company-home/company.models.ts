export interface ApiResponse<T> {
  success?: boolean;       // حسب ApiResponse عندك، أحيانًا Success/Message/Data
  message?: string;
  data?: T;
  // احتياط لو السيرفر يرجّع camelCase:
  Success?: boolean;
  Message?: string;
  Data?: T;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}

export interface CompanyTeamMemberDto {
  companyUserId: number;
  userId: number;
  fullName: string;
  email: string;
  roleId: number;
  roleName: string;
  joinedAt: string;
   profilePhoto?: string | null;
}

export interface AddCompanyUserDto {
  email?: string;   
  userId?: number;  
  roleId: number;
}
export interface CompanyDetailDto {
  companyId: number;
  companyName: string;
  email: string;
  logoUrl?: string | null;

  industry?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  sizeRange: string;
  foundedYear?: number | null;
  description?: string | null;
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

  skills: { name: string }[];
  languages: string[];
}
export interface UpdateCompanyUserRoleDto { roleId: number; }

export interface Role {
  roleName: string;
  roleScope: string;
  companyId?: number | null;
}

export interface UserSkillDto {
  skillId: number;
  skillName: string;
  proficiency: number;
  yearsExperience: number;
}


export interface CompanyDetailDto {
  companyId: number;
  companyName: string;
  industry?: string | null;

  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;

  email: string;
  phone?: string | null;
  website?: string | null;
  logoUrl?: string | null;

  sizeRange: string;          // مثال: "1-10" / "11-50" ...
  foundedYear?: number | null;
  description?: string | null;

  jobsCount: number;
  teamCount: number;
  avgRating?: number | null;
}

export interface UpdateCompanyDto {
  industry?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;

  phone?: string | null;
  website?: string | null;
  logoUrl?: string | null;

  sizeRange?: string | null;      
  foundedYear?: number | null;
  description?: string | null;
}