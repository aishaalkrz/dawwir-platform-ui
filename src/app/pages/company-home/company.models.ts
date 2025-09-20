export interface ApiResponse<T> {
  success?: boolean;       // حسب ApiResponse عندك، أحيانًا Success/Message/Data
  message?: string;
  data?: T;
  // احتياط لو السيرفر يرجّع camelCase:
  Success?: boolean;
  Message?: string;
  Data?: T;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}

export interface CompanyTeamMemberDto {
  companyUserId: number;
  userId: number;
  fullName: string;
  email: string;
  roleId: number;
  roleName: string;
  joinedAt: string;
}

export interface AddCompanyUserDto {
  email?: string;   
  userId?: number;  
  roleId: number;
}
export interface CompanyDetailDto {
  companyId: number;
  companyName: string;
  email: string;
  logoUrl?: string | null;

  industry?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;
  sizeRange: string;
  foundedYear?: number | null;
  description?: string | null;
}
