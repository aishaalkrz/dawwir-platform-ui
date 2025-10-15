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

export type ProfileCompletenessDto = {
  userId: number;
  canApply: boolean;
  percent: number;  
  missing: string[];   
};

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

