export interface Role {
  roleName: string;
  roleScope: string;
  companyId?: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginData {
  userId: number;
  fullName: string;
  email: string;
  token: string;
  roles: Role[];
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: LoginData;
}

// auth.models.ts
export interface ForgotPasswordRequest 
{ email: string; }
export interface ForgotPasswordResponse 
{ message: string; }

export interface ResetPasswordRequest 
{ token: string; newPassword: string; }
export interface ResetPasswordResponse 
{ message: string; }

export interface RegisterUserRequest {
  fullName: string;
  email: string;
  nationalNumber: string;
  password: string;
}


export interface RegisterCompanyRequest {
  // بيانات المستخدم
  fullName: string;
  email: string;
  nationalNumber: string;
  password: string;

  // بيانات الشركة
  companyName: string;
  industry: string;
  city: string;
  state: string;
  country: string;
  website: string;
  sizeRange: string;
}


export interface DeactivateAccountRequest {
  reason?: string | null;
}
export interface DeleteAccountRequest {
  reason?: string | null;
}
