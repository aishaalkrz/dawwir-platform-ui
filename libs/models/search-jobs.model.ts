export interface JobSearchDto {
  keyword?: string;
  city?: string;
  jobType?: string;
  minSalary?: number;
  isRemote?: boolean;
}