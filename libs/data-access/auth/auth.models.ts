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
