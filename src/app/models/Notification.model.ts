export type NotificationType =
  | 'JobApplied'
  | 'OrderStatusChanged'
  | 'InterviewScheduled'
  | string; // احتياط لأي أنواع أخرى
 
  
export interface NotificationDto {
  notificationId: number;
  userId: number;
  notificationType: NotificationType;
  message: string;
  isRead: boolean;
  sentAt: string;

  actorUserId?: number | null;
  actorName?: string | null;
  jobId?: number | null;
  jobTitle?: string | null;
  orderId?: number | null;
  companyId?: number | null;
}
