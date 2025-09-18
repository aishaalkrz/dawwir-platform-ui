export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface JobSummaryDto {
  jobId: number;
  title: string;
  companyName: string;
  locationCity?: string;
  jobType: string;
  experienceLevel: string;
  jobStatus: string;
  postedAt: string;      
  salaryMin?: number;
  salaryMax?: number;
  isRemote: boolean;
}