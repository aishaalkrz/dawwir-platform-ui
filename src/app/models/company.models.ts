

export interface AddCompanyUserDto {
  email?: string;   
  userId?: number;  
  roleId: number;
}




export interface Role {
  roleName: string;
  roleScope: string;
  companyId?: number | null;
}



export interface CompanyDetailDto {
  companyId: number;
  companyName: string;
  industry?: string | null;

  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;

  email: string;
  phone?: string | null;
  website?: string | null;
  logoUrl?: string | null;

  sizeRange: string;         
  foundedYear?: number | null;
  description?: string | null;

  jobsCount: number;
  teamCount: number;
  avgRating?: number | null;
}

export interface UpdateCompanyDto {
  industry?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
  addressCountry?: string | null;

  phone?: string | null;
  website?: string | null;
  logoUrl?: string | null;

  sizeRange?: string | null;      
  foundedYear?: number | null;
  description?: string | null;
}






export interface CompanyTeamMemberDto {
  companyUserId: number;
  userId: number;
  fullName: string;
  email: string;
  roleId: number;
  roleName: string;
  joinedAt: string;
  profilePhoto?: string | null;
}




export interface UpdateCompanyUserRoleDto {
  roleId: number;
}
