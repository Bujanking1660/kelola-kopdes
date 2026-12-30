export type UserRole = 'anggota' | 'pengurus';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  total_amount: number;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export type HarvestStatus = 'Menunggu' | 'Diterima' | 'Ditolak';

export interface HarvestOffer {
  id: string;
  user_id: string;
  commodity: string;
  quantity_kg: number;
  offer_price: number;
  status: HarvestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  profiles?: { full_name: string } | null;
}

export type SavingType = 'pokok' | 'wajib' | 'sukarela';

export interface Saving {
  id: string;
  user_id: string;
  type: SavingType;
  amount: number;
  note: string;
  recorded_by: string | null;
  created_at: string;
  profiles?: { full_name: string } | null;
}

export interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number;
  recorded_by: string | null;
  created_at: string;
}

export interface DashboardSummary {
  total_members: number;
  total_products: number;
  total_orders: number;
}

export interface MonthlySummary {
  month: string;
  income: number;
  expense: number;
}

export interface OpenReport {
  total_income: number;
  total_harvest_expense: number;
  total_operational_expense: number;
  total_expense: number;
  balance: number;
  estimated_shu: number;
  monthly: MonthlySummary[];
}
