export const mapJobType: Record<string, string> = {
  'دوام كامل': 'Full-Time',
  'دوام جزئي': 'Part-Time',
  'تدريب': 'Internship',
  'حر': 'Freelance',
};

export const mapExp: Record<string, string> = {
  'مبتدئ': 'Entry',
  'متوسط': 'Mid',
  'متقدم': 'Senior',
  'أي': 'Any',
};

export const mapEdu: Record<string, string> = {
  'ثانوي': 'High School',
  'دبلوم': 'Diploma',
  'شهادة': 'Certificate',
  'بكالوريوس': "Bachelor's Degree",
  'ماجستير': "Master's Degree",
  'دكتوراه': 'Doctorate (PhD)',
  'مهني': 'Vocational',
  'أخرى': 'Other',
};

export const mapStatus: Record<string, string> = {
  'مفتوحة': 'Open',
  'مغلقة': 'Closed',
  'متوقفة': 'Paused',
  'مكتملة': 'Filled',
  'ملغاة': 'Cancelled',
};


// job.models.ts
export interface CreateJobRequestDto {
  title: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  jobDeadline?: string | null;           // "YYYY-MM-DD" تكفي .NET
  languagesRequired?: string | null;
  locationCity?: string | null;
  locationState?: string | null;
  locationCountry?: string | null;
  isRemote: boolean;
  experienceLevel: string;               // Entry/Mid/Senior/Any
  benefits?: string | null;
  description: string;
  jobType: string;                       // Full-Time/Part-Time/...
  jobStatus: string;                     // Open/Closed/Paused/...
  educationLevel: string;                // High School/...
  skills?: JobSkillInputDto[];           // IDs بعد ensure
  categoryId?: number[];                 // IDs
}

export interface JobSkillInputDto {
  skillId: number;
  requiredProficiency: number; // default 60
  isMandatory: boolean;        // default false
}

// للـ ensure (skills/categories) – طلب/رد بسيط بالأسماء
export interface EnsureNamesRequest { names: string[]; }
export interface NamedId { id: number; name: string; } // عام
