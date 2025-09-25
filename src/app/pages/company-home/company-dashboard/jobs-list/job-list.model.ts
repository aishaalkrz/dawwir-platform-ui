// 🔹 ========== Common ==========

// نتيجة مقسمة صفحات
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// NamedId بسيط (للتصنيفات/المهارات)
export interface NamedId {
  id: number;
  name: string;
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

// ملخص وظيفة (للجداول/القوائم)
export interface JobSummaryDto {
  jobId: number;
  title: string;
  companyName: string;
  locationCity: string;
  jobType: string;
  experienceLevel: string;
  jobStatus: string;
  postedAt: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  isRemote: boolean;
  ordersCount : number;
}

// تفاصيل وظيفة كاملة
export interface JobDetailDto {
  jobId: number;
  title: string;
  companyName: string;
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
  salaryMin?: number | null;
  salaryMax?: number | null;
  description?: string;
JobDeadline?: string | null;
  benefits?: string;
  categories: string[];
  skills: string[];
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

// تغيير حالة الوظيفة فقط
export interface UpdateJobStatusDto {
  jobStatus: string;
}

// --- خيارات للواجهات (قوائم اختيار) ---
export const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Open',      label: 'متاحة' },
  { value: 'Paused',    label: 'موقوفة مؤقتاً' },
  { value: 'Closed',    label: 'مغلقة' },
  { value: 'Filled',    label: 'مكتملة' },
  { value: 'Cancelled', label: 'ملغاة' },
];

export const TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Full-Time',  label: 'دوام كامل' },
  { value: 'Part-Time',  label: 'دوام جزئي' },
  { value: 'Internship', label: 'تدريب' },
  { value: 'Freelance',  label: 'عمل حر' },
];

export const LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Any',    label: 'أي مستوى' },
  { value: 'Entry',  label: 'مبتدئ' },
  { value: 'Mid',    label: 'متوسط' },
  { value: 'Senior', label: 'خبير' },
];

// --- خرائط عرض سريعة داخل الجدول (value -> label) ---
export const STATUS_LABELS: Record<string, string> = Object.fromEntries(STATUS_OPTIONS.map(x => [x.value, x.label]));
export const TYPE_LABELS:   Record<string, string> = Object.fromEntries(TYPE_OPTIONS.map(x => [x.value, x.label]));
export const LEVEL_LABELS:  Record<string, string> = Object.fromEntries(LEVEL_OPTIONS.map(x => [x.value, x.label]));

export const SORT_OPTIONS: Array<{value: JobQuery['sort'], label: string}> = [
  { value: 'newest',    label: 'الأحدث' },
  { value: 'oldest',    label: 'الأقدم' },
  { value: 'salaryDesc',label: 'الراتب (من الأعلى)' },
  { value: 'salaryAsc', label: 'الراتب (من الأدنى)' },
];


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
export const EDU_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(mapEdu).map(([ar, en]) => [en, ar])
);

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
  JobDeadline?: string | null;           // "YYYY-MM-DD" تكفي .NET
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

export interface UpdateJobFullDto extends UpdateJobRequestDto {
  skills?: JobSkillInputDto[];
  categoryId?: number[];
}

export interface EnsureNamesRequest { names: string[]; }
export interface NamedId { id: number; name: string; } // عام
