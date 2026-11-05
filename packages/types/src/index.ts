export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  PREPARING = 'PREPARING',
  READY = 'READY',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentMethod {
  ONLINE = 'ONLINE',
  POS = 'POS',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum TableStatus {
  EMPTY = 'EMPTY',
  OCCUPIED = 'OCCUPIED',
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  ingredients?: string;
  price: number;
  image?: string;
  imagePublicId?: string;
  categoryId: string;
  category?: Category;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  authority?: string;
  refId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  totalAmount: number;
  customerName?: string;
  customerPhone?: string;
  customerNote?: string;
  items: OrderItem[];
  payment?: Payment;
  tableId?: string;
  table?: RestaurantTable;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantTable {
  id: string;
  name?: string;
  code: string;
  isActive: boolean;
  allowOrders: boolean;
  status: TableStatus;
  activeOrder?: Order | null;
  orderCount?: number;
  activeOrderCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantSettings {
  id: string;
  restaurantName: string;
  logo?: string;
  description?: string;
  phone?: string;
  address?: string;
  workingHours: WorkingHoursDay[];
  orderingEnabled: boolean;
  onlinePaymentEnabled: boolean;
  posPaymentEnabled: boolean;
  updatedAt: string;
}

export interface WorkingHoursDay {
  day: number;
  open: string;
  close: string;
  isClosed: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * اطلاعات کاربر بدون داده‌های حساس (بدون passwordHash).
 * تنها شکل مجاز بازگرداندن کاربر از API است.
 */
export interface StaffUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * حداقل طول رمز عبور، مطابق با LoginDto و سیاست فعلی پروژه.
 * در بک‌اند و داشبورد از همین مقدار استفاده می‌شود تا اعتبارسنجی یکسان بماند.
 */
export const PASSWORD_MIN_LENGTH = 6;

export const PASSWORD_MIN_LENGTH_MESSAGE = `رمز عبور باید حداقل ${PASSWORD_MIN_LENGTH} کاراکتر باشد`;

export const OTP_LENGTH = 5;

export interface AnalyticsOverview {
  todayRevenue: number;
  todayOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
  weekRevenue: number;
  monthRevenue: number;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopSellingItem {
  menuItemId: string;
  name: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface PaymentMethodStats {
  method: PaymentMethod;
  count: number;
  revenue: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  };
}

export interface CreateOrderRequest {
  items: { menuItemId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
  customerNote?: string;
  tableCode?: string;
}

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]: [OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  [OrderStatus.COMPLETED]: [],
  [OrderStatus.CANCELLED]: [],
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'در انتظار',
  [OrderStatus.CONFIRMED]: 'تأیید شده',
  [OrderStatus.PREPARING]: 'در حال آماده‌سازی',
  [OrderStatus.READY]: 'آماده',
  [OrderStatus.COMPLETED]: 'تکمیل شده',
  [OrderStatus.CANCELLED]: 'لغو شده',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.ONLINE]: 'آنلاین',
  [PaymentMethod.POS]: 'کارت‌خوان',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDING]: 'در انتظار پرداخت',
  [PaymentStatus.PAID]: 'پرداخت شده',
  [PaymentStatus.FAILED]: 'ناموفق',
  [PaymentStatus.CANCELLED]: 'لغو شده',
};
