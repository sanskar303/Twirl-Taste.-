import type {
  BillCalculation,
  CartItem,
  DateRangePreset,
  DiscountType,
  Order,
  OrderLineItem,
} from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrExactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  if (showDecimals || rounded % 1 !== 0) {
    return inrExactFormatter.format(rounded);
  }
  return inrFormatter.format(rounded);
}

export function roundMoney(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val * 100) / 100;
}

export function calculateBill(params: {
  items: Array<{ unitPrice: number; quantity: number }>;
  taxPercent: number;
  discountType: DiscountType;
  discountValue: number;
  amountPaid: number;
}): BillCalculation {
  const subtotal = roundMoney(
    params.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  const safeDiscountVal = Math.max(0, Number(params.discountValue) || 0);
  let discountAmount = 0;
  if (params.discountType === "percent") {
    const pct = Math.min(100, safeDiscountVal);
    discountAmount = roundMoney((subtotal * pct) / 100);
  } else {
    discountAmount = roundMoney(Math.min(subtotal, safeDiscountVal));
  }

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const safeTaxPct = Math.max(0, Math.min(100, Number(params.taxPercent) || 0));
  const taxAmount = roundMoney((taxableAmount * safeTaxPct) / 100);
  const totalAmount = roundMoney(taxableAmount + taxAmount);

  const paid = Math.max(0, Number(params.amountPaid) || 0);
  const balance = roundMoney(paid - totalAmount);
  const isPaidEnough = totalAmount > 0 ? balance >= -0.001 : false;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    totalAmount,
    balance,
    isPaidEnough,
    changeToReturn: balance > 0 ? roundMoney(balance) : 0,
    pendingAmount: balance < 0 ? roundMoney(Math.abs(balance)) : 0,
  };
}

export function cartToLineItems(cart: CartItem[]): OrderLineItem[] {
  return cart.map((item) => ({
    menuItemId: item.menuItemId,
    name: item.name,
    category: item.category,
    unitPrice: roundMoney(item.unitPrice),
    quantity: Math.max(1, Math.floor(item.quantity)),
    lineTotal: roundMoney(item.unitPrice * Math.max(1, Math.floor(item.quantity))),
  }));
}

export function formatItemsBreakdown(items: OrderLineItem[]): string {
  return items.map((i) => `${i.name} x${i.quantity}`).join(", ");
}

export function generateOrderNumber(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `CF-${y}${m}${d}-${rand}`;
}

export function formatDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatTimeOnly(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function getDateRangeBounds(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): { start: Date | null; end: Date | null; label: string } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (preset === "today") {
    return { start: startOfToday, end: endOfToday, label: "Today" };
  }

  if (preset === "yesterday") {
    const yStart = new Date(startOfToday);
    yStart.setDate(yStart.getDate() - 1);
    const yEnd = new Date(endOfToday);
    yEnd.setDate(yEnd.getDate() - 1);
    return { start: yStart, end: yEnd, label: "Yesterday" };
  }

  if (preset === "week") {
    const wStart = new Date(startOfToday);
    wStart.setDate(wStart.getDate() - 6);
    return { start: wStart, end: endOfToday, label: "Last 7 Days" };
  }

  if (preset === "custom") {
    const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
    const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;
    const label =
      customStart && customEnd
        ? `${customStart} to ${customEnd}`
        : customStart
        ? `From ${customStart}`
        : customEnd
        ? `Until ${customEnd}`
        : "Custom Range";
    return { start, end, label };
  }

  return { start: null, end: null, label: "All Time" };
}

export function filterOrdersByDateRange(
  orders: Order[],
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): Order[] {
  const { start, end } = getDateRangeBounds(preset, customStart, customEnd);
  return orders.filter((order) => {
    const created = new Date(order.createdAt);
    if (start && created < start) return false;
    if (end && created > end) return false;
    return true;
  });
}

export function summarizeOrders(orders: Order[]) {
  const activeOrders = orders.filter((o) => o.status !== "VOIDED");
  const voidedOrders = orders.filter((o) => o.status === "VOIDED");

  const cashOrders = activeOrders.filter((o) => o.paymentMode === "CASH");
  const onlineOrders = activeOrders.filter((o) => o.paymentMode === "ONLINE");

  const totalCash = roundMoney(
    cashOrders.reduce((sum, o) => sum + o.totalAmount, 0)
  );
  const totalOnline = roundMoney(
    onlineOrders.reduce((sum, o) => sum + o.totalAmount, 0)
  );
  const netRevenue = roundMoney(totalCash + totalOnline);
  const totalTax = roundMoney(
    activeOrders.reduce((sum, o) => sum + o.taxAmount, 0)
  );
  const totalDiscount = roundMoney(
    activeOrders.reduce((sum, o) => sum + o.discountAmount, 0)
  );
  const avgOrderValue =
    activeOrders.length > 0 ? roundMoney(netRevenue / activeOrders.length) : 0;

  return {
    totalOrdersCount: orders.length,
    activeOrdersCount: activeOrders.length,
    voidedOrdersCount: voidedOrders.length,
    cashOrdersCount: cashOrders.length,
    onlineOrdersCount: onlineOrders.length,
    totalCash,
    totalOnline,
    netRevenue,
    totalTax,
    totalDiscount,
    avgOrderValue,
  };
}
