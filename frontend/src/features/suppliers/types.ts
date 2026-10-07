export interface SupplierDto {
  id: number;
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateSupplierRequest {
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface UpdateSupplierRequest {
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface SupplierListQuery {
  searchTerm?: string;
  isActive?: boolean;
}
