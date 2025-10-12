

export interface AddCompanyUserDto {
  email?: string;   
  userId?: number;  
  roleId: number;
}




export interface Role {
  roleName: string;
  roleScope: string;
  companyId?: number | null;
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

  sizeRange: string;         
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




export interface UpdateCompanyUserRoleDto {
  roleId: number;
}




export interface CompanyListDto {
  companyId: number;
  companyName: string;
  industry: string;
  addressCity: string;
  addressState: string;
  addressCountry: string;
  logoUrl: string;
  sizeRange: string;
  foundedYear?: number;
  averageRating: number;
  totalReviews: number;
  activeJobsCount: number;
}

export interface CompanyDetailsDto {
  companyId: number;
  companyName: string;
  industry: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  addressCity: string;
  addressState: string;
  addressCountry: string;
  logoUrl: string;
  sizeRange: string;
  foundedYear?: number;
  ratingStats: CompanyRatingStatsDto;
  reviews: CompanyReviewDto[];
  activeJobs: CompanyJobDto[];
}

export interface CompanyRatingStatsDto {
  averageRating: number;
  totalReviews: number;
  fiveStarsCount: number;
  fourStarsCount: number;
  threeStarsCount: number;
  twoStarsCount: number;
  oneStarCount: number;
  fiveStarsPercentage: number;
  fourStarsPercentage: number;
  threeStarsPercentage: number;
  twoStarsPercentage: number;
  oneStarPercentage: number;
}

export interface CompanyReviewDto {
  reviewId: number;
  rating: number;
  reviewText: string;
  createdAt: string;
  userId: number;
  userFullName: string;
  userProfilePhoto?: string;
}

export interface CompanyJobDto {
  jobId: number;
  title: string;
  jobType: string;
  experienceLevel: string;
  isRemote: boolean;
  salaryMin?: number;
  salaryMax?: number;
  addressCity: string;
  addressState: string;
  postedAt: string;
  jobDeadline?: string;
  applicantsCount: number;
}

export interface CreateReviewDto {
  companyId: number;
  rating: number;
  reviewText?: string;
}

export interface UpdateReviewDto {
  reviewId: number;
  rating: number;
  reviewText?: string;
}

export interface CompanySearchParams {
  searchTerm?: string;
  industry?: string;
  addressCity?: string;
  sizeRange?: string;
  sortBy?: string;
  isDescending?: boolean;
  pageNumber: number;
  pageSize: number;
}

export interface CompanyListResponse {
  companies: CompanyListDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
}