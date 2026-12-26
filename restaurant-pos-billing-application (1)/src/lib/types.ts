export type MenuCategory =
  | "Fast Food"
  | "Drinks"
  | "Main Course"
  | "Desserts";

export const MENU_CATEGORIES: MenuCategory[] = [
  "Fast Food",
  "Drinks",
  "Main Course",
  "Desserts",
];

export type PaymentMode = "CASH" | "ONLINE";
export type DiscountType = "flat" | "percent";
export type OrderStatus = "COMPLETED" | "EDITED" | "VOIDED";

export interface MenuItem {
  id: number;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  isVeg: boolean;
  isHidden: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  menuItemId: number;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  isVeg?: boolean;
}

export interface OrderLineItem {
  menuItemId: number;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderAuditEntry {
  timestamp: string;
  actor: string;
  action: "CREATED" | "EDITED" | "VOIDED" | "RESTORED";
  note: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  items: OrderLineItem[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  totalAmount: number;
  paymentMode: PaymentMode;
  amountPaid: number;
  changeReturned: number;
  status: OrderStatus;
  notes: string;
  auditLog: OrderAuditEntry[];
  cashierId: number | null;
  cashierName: string;
  createdAt: string;
  updatedAt: string;
  /** True when created offline and awaiting background server sync */
  pendingSync?: boolean;
}

export interface StaffUser {
  id: number;
  name: string;
  email: string;
  role: "manager" | "cashier";
  pin?: string;
}

export type DateRangePreset = "today" | "yesterday" | "week" | "all" | "custom";

export interface BillCalculation {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  balance: number; // amountPaid - totalAmount
  isPaidEnough: boolean;
  changeToReturn: number;
  pendingAmount: number;
}
