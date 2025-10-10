// ==================== 📦 Order DTOs ====================

// 🟢 إنشاء طلب جديد
export interface CreateOrderRequestDto {
  jobId: number;
  resumePath?: string | null;
  coverLetter?: string | null;
}

// 🟢 إنشاء طلب عبر نموذج (مع ملف مرفق)
export interface CreateOrderFormDto {
  jobId: number;
  resume?: File | null;
  resumePath?: string | null;
  coverLetter?: string | null;
}

// ==================== 📦 تحديث الطلب ====================

export interface UpdateOrderStatusRequestDto {
  orderStatus: string;
  interviewAt?: string | null; 
  note?: string | null;
}

// ✏️ تحديث الملاحظات فقط
export interface UpdateNoteDto {
  note?: string | null;
}

// 📅 جدولة مقابلة
export interface ScheduleInterviewDto {
  interviewAt: string; // DateTimeOffset → string
  note?: string | null;
}

// 👨‍💼 تعيين كموظف
export interface MarkHiredDto {
  hiredForJobId: number;
  note?: string | null;
}

// ==================== 📊 النماذج العامة ====================

// 🧾 ملخص الطلب (للقوائم)
export interface OrderSummaryDto {
  orderId: number;
  jobId: number;
  userId: number;
  jobTitle: string;
  applicantFullName: string;
  resumePath?: string | null;
  coverLetter?: string | null;
  submittedAt: string; // DateTimeOffset → string
  orderStatus: string;
}

// 🧩 تفاصيل الطلب الكاملة
export interface OrderDetailDto {
  orderId: number;
  jobId: number;
  jobTitle: string;
  companyId: number;
  userId: number;
  applicantFullName: string;
  resumePath?: string | null;
  coverLetter?: string | null;
  submittedAt: string; // DateTimeOffset → string
  orderStatus: string;
  interviewAt?: string | null;
  note?: string | null;
  hiredAt?: string | null;
  hiredForJobId?: number | null;
}

// ==================== 📈 الإحصائيات ====================

// إحصائيات طلبات المستخدم
export interface UserOrderStatsDto {
  total: number;
  submitted: number;
  underReview: number;
  interview: number;
  rejected: number;
  hired: number;
}

// إحصائيات طلبات الشركة
export interface CompanyOrderStatsDto {
  total: number;
  submitted: number;
  underReview: number;
  interview: number;
  rejected: number;
  hired: number;
}

// ==================== 📢 أنواع الحالة والإشعارات ====================

// 🏷️ حالات الطلب
export const OrderStatuses = {
  Submitted: 'Submitted',
  UnderReview: 'UnderReview',
  Interview: 'Interview',
  Rejected: 'Rejected',
  Hired: 'Hired',
} as const;

export type OrderStatus =
  | typeof OrderStatuses.Submitted
  | typeof OrderStatuses.UnderReview
  | typeof OrderStatuses.Interview
  | typeof OrderStatuses.Rejected
  | typeof OrderStatuses.Hired;

// 🔔 أنواع الإشعارات
export const NotificationTypes = {
  JobApplied: 'JobApplied',
  OrderStatusChanged: 'OrderStatusChanged',
  InterviewScheduled: 'InterviewScheduled',
} as const;

export type NotificationType =
  | typeof NotificationTypes.JobApplied
  | typeof NotificationTypes.OrderStatusChanged
  | typeof NotificationTypes.InterviewScheduled;


  // ==================== 🇸🇦 تسميات عربية ====================

// 🏷️ ترجمة حالات الطلب
export const ORDER_STATUS_AR: Record<string, string> = {
  Submitted: 'تم الإرسال',
  UnderReview: 'قيد المراجعة',
  Interview: 'مقابلة',
  Rejected: 'مرفوض',
  Hired: 'تم التوظيف',
};

// 🔔 ترجمة أنواع الإشعارات
export const NOTIFICATION_TYPE_AR: Record<string, string> = {
  JobApplied: 'تقديم جديد على وظيفة',
  OrderStatusChanged: 'تغيّر حالة الطلب',
  InterviewScheduled: 'تم تحديد موعد مقابلة',
};

// 🧾 دالة مساعدة لترجمة الحالة (لو لم توجد في القاموس)
export function translateOrderStatus(status: string | null | undefined): string {
  if (!status) return 'غير محدد';
  return ORDER_STATUS_AR[status] || status;
}

// 🔔 دالة مساعدة لترجمة نوع الإشعار
export function translateNotificationType(type: string | null | undefined): string {
  if (!type) return 'غير معروف';
  return NOTIFICATION_TYPE_AR[type] || type;
}
