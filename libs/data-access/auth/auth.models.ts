export interface Role {
  roleName: string;
  roleScope: string;
  companyId?: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  userId: number;
  fullName: string;
  email: string;
  token: string;
  roles: Role[];
}
