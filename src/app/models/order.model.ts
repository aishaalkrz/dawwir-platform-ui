export interface CreateOrderRequest {
  jobId: number;
  coverLetter?: string | null;
  resumePath?: string | null;
}

export interface OrderDetailDto {
  orderId: number;
  jobId: number;
  jobTitle: string;
  userId: number;
  applicantFullName: string;
  resumePath?: string | null;
  submittedAt: string;
  orderStatus: string;
}

export interface OrderSummaryDto {
  orderId: number;
  jobId: number;
  userId: number;
  jobTitle: string;
  applicantFullName: string;
  resumePath?: string | null;
  submittedAt: string;
  orderStatus: string;
}

export interface UpdateOrderStatusRequest {
  orderStatus: string;
}
