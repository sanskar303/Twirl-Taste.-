import type { CartItem, DiscountType, MenuItem, Order, PaymentMode } from "./types";

const KEYS = {
  MENU: "cafeflow_pos_menu_v1",
  ORDERS: "cafeflow_pos_orders_v1",
  CART: "cafeflow_pos_cart_v1",
  DRAFT: "cafeflow_pos_billing_draft_v1",
  PENDING_ORDERS: "cafeflow_pos_pending_orders_v1",
} as const;

export interface BillingDraft {
  taxPercent: number;
  discountType: DiscountType;
  discountValue: number;
  paymentMode: PaymentMode;
  amountPaidInput: string;
  notes: string;
}

const DEFAULT_DRAFT: BillingDraft = {
  taxPercent: 5,
  discountType: "flat",
  discountValue: 0,
  paymentMode: "CASH",
  amountPaidInput: "",
  notes: "",
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const offlineStorage = {
  getMenu(): MenuItem[] {
    return readJson<MenuItem[]>(KEYS.MENU, []);
  },
  setMenu(items: MenuItem[]): void {
    writeJson(KEYS.MENU, items);
  },

  getOrders(): Order[] {
    return readJson<Order[]>(KEYS.ORDERS, []);
  },
  setOrders(orders: Order[]): void {
    writeJson(KEYS.ORDERS, orders);
  },

  getCart(): CartItem[] {
    return readJson<CartItem[]>(KEYS.CART, []);
  },
  setCart(cart: CartItem[]): void {
    writeJson(KEYS.CART, cart);
  },
  clearCart(): void {
    writeJson(KEYS.CART, []);
  },

  getDraft(): BillingDraft {
    return readJson<BillingDraft>(KEYS.DRAFT, DEFAULT_DRAFT);
  },
  setDraft(draft: BillingDraft): void {
    writeJson(KEYS.DRAFT, draft);
  },
  resetDraft(): void {
    writeJson(KEYS.DRAFT, DEFAULT_DRAFT);
  },

  getPendingOrders(): Order[] {
    return readJson<Order[]>(KEYS.PENDING_ORDERS, []);
  },
  addPendingOrder(order: Order): void {
    const existing = readJson<Order[]>(KEYS.PENDING_ORDERS, []);
    writeJson(KEYS.PENDING_ORDERS, [order, ...existing]);
  },
  removePendingOrder(orderNumber: string): void {
    const existing = readJson<Order[]>(KEYS.PENDING_ORDERS, []);
    writeJson(
      KEYS.PENDING_ORDERS,
      existing.filter((o) => o.orderNumber !== orderNumber)
    );
  },
};
