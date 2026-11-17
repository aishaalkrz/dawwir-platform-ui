/* ===========================
   🧩 Shared Models & Options
   =========================== */

export interface NamedId {
  id: number;
  name: string;
}

export interface EnsureNamesRequest {
  names: string[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}

export interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
  // دعم لحالات PascalCase من الباك
  Success?: boolean;
  Message?: string;
  Data?: T;
}

/* ===========================
   🔹 القوائم الثابتة (Options)
   =========================== */

// حالة الوظيفة
export const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Open',      label: 'متاحة' },
  { value: 'Paused',    label: 'موقوفة مؤقتاً' },
  { value: 'Closed',    label: 'مغلقة' },
  { value: 'Filled',    label: 'مكتملة' },
  { value: 'Cancelled', label: 'ملغاة' },
];

// نوع الوظيفة
export const TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Full-Time',  label: 'دوام كامل' },
  { value: 'Part-Time',  label: 'دوام جزئي' },
  { value: 'Internship', label: 'تدريب' },
  { value: 'Freelance',  label: 'عمل حر' },
];

// مستوى الخبرة
export const LEVEL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Any',    label: 'أي مستوى' },
  { value: 'Entry',  label: 'مبتدئ' },
  { value: 'Mid',    label: 'متوسط' },
  { value: 'Senior', label: 'خبير' },
];

// أنواع الفرز في واجهة البحث أو الجدول
export const SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'newest',     label: 'الأحدث' },
  { value: 'oldest',     label: 'الأقدم' },
  { value: 'salaryDesc', label: 'الراتب (من الأعلى)' },
  { value: 'salaryAsc',  label: 'الراتب (من الأدنى)' },
];

/* ===========================
   🔹 خرائط العرض (Labels Maps)
   =========================== */
export const STATUS_LABELS: Record<string, string> =
  Object.fromEntries(STATUS_OPTIONS.map(x => [x.value, x.label]));

export const TYPE_LABELS: Record<string, string> =
  Object.fromEntries(TYPE_OPTIONS.map(x => [x.value, x.label]));

export const LEVEL_LABELS: Record<string, string> =
  Object.fromEntries(LEVEL_OPTIONS.map(x => [x.value, x.label]));

/* ===========================
   🔹 الخرائط اللغوية (عربي ⇆ إنجليزي)
   =========================== */

// تحويل نوع الوظيفة (عربي ⇆ إنجليزي)
export const mapJobType: Record<string, string> = {
  'دوام كامل': 'Full-Time',
  'دوام جزئي': 'Part-Time',
  'تدريب': 'Internship',
  'حر': 'Freelance',
};

// تحويل مستوى الخبرة (عربي ⇆ إنجليزي)
export const mapExp: Record<string, string> = {
  'مبتدئ': 'Entry',
  'متوسط': 'Mid',
  'متقدم': 'Senior',
  'أي': 'Any',
};

// تحويل المستوى التعليمي (عربي ⇆ إنجليزي)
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

// عكس الخريطة السابقة (إنجليزي ⇆ عربي)
export const EDU_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(mapEdu).map(([ar, en]) => [en, ar])
);

// تحويل حالة الوظيفة (عربي ⇆ إنجليزي)
export const mapStatus: Record<string, string> = {
  'مفتوحة': 'Open',
  'مغلقة': 'Closed',
  'متوقفة': 'Paused',
  'مكتملة': 'Filled',
  'ملغاة': 'Cancelled',
};



export type EmploymentStatus = 'OpenToWork' | 'NotLooking' | 'Employed' | 'Not Set';

export const EMPLOYMENT_STATUS_OPTIONS: Array<{ value: EmploymentStatus; label: string }> = [
  { value: 'OpenToWork', label: 'متاح للعمل' },
  { value: 'NotLooking', label: 'غير باحث عن عمل' },
  { value: 'Employed',   label: 'على رأس العمل' },
  { value: 'Not Set',    label: 'غير محددة' },
];

export const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> =
  Object.fromEntries(EMPLOYMENT_STATUS_OPTIONS.map(x => [x.value, x.label])) as
  Record<EmploymentStatus, string>;

/* عربي → إنجليزي (للحفظ) */
export const mapEmploymentStatusArToEn: Record<string, EmploymentStatus> = {
  'متاح للعمل':      'OpenToWork',
  'غير باحث عن عمل': 'NotLooking',
  'على رأس العمل':   'Employed',
  'غير محددة':       'Not Set',
};

export const mapEmploymentStatusEnToAr: Record<EmploymentStatus, string> = EMPLOYMENT_STATUS_LABELS;

export function employmentStatusToAr(v?: string | null): string {
  const key = (v ?? 'Not Set') as EmploymentStatus;
  return mapEmploymentStatusEnToAr[key] ?? 'غير محددة';
}

export function employmentStatusToEn(labelAr?: string | null): EmploymentStatus {
  const k = (labelAr ?? '').trim();
  return mapEmploymentStatusArToEn[k] ?? 'Not Set';
}
