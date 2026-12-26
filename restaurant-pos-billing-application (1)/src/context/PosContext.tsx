"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  BillCalculation,
  CartItem,
  DiscountType,
  MenuItem,
  Order,
  OrderLineItem,
  PaymentMode,
  StaffUser,
} from "@/lib/types";
import {
  calculateBill,
  cartToLineItems,
  formatINR,
  generateOrderNumber,
  roundMoney,
} from "@/lib/format";
import { offlineStorage } from "@/lib/offline-storage";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info" | "warning";
}

export interface CreateMenuInput {
  name: string;
  category: string;
  price: number;
  description?: string;
  imageUrl?: string;
  isVeg?: boolean;
  isHidden?: boolean;
}

export interface UpdateMenuInput {
  name?: string;
  category?: string;
  price?: number;
  description?: string;
  imageUrl?: string;
  isVeg?: boolean;
  isHidden?: boolean;
}

export interface UpdateOrderInput {
  items?: Array<{
    menuItemId: number;
    name: string;
    category: string;
    unitPrice: number;
    quantity: number;
  }>;
  taxPercent?: number;
  discountType?: DiscountType;
  discountValue?: number;
  paymentMode?: PaymentMode;
  amountPaid?: number;
  status?: "COMPLETED" | "EDITED" | "VOIDED";
  notes?: string;
  auditNote?: string;
}

interface PosContextValue {
  // Auth
  user: StaffUser | null;
  authLoading: boolean;
  setUser: React.Dispatch<React.SetStateAction<StaffUser | null>>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;

  // Online / offline status
  isOnline: boolean;
  pendingSyncCount: number;
  syncPendingOrders: () => Promise<void>;

  // Menu
  menuItems: MenuItem[];
  menuLoading: boolean;
  refreshMenu: () => Promise<void>;
  createMenuItem: (input: CreateMenuInput) => Promise<MenuItem>;
  updateMenuItem: (id: number, input: UpdateMenuInput) => Promise<MenuItem>;
  deleteMenuItem: (id: number) => Promise<void>;

  // Cart & Billing
  cart: CartItem[];
  addToCart: (item: MenuItem) => void;
  updateCartQty: (menuItemId: number, delta: number) => void;
  setCartQty: (menuItemId: number, qty: number) => void;
  removeFromCart: (menuItemId: number) => void;
  clearCart: () => void;

  taxPercent: number;
  setTaxPercent: (val: number) => void;
  discountType: DiscountType;
  setDiscountType: (val: DiscountType) => void;
  discountValue: number;
  setDiscountValue: (val: number) => void;
  paymentMode: PaymentMode;
  setPaymentMode: (val: PaymentMode) => void;
  amountPaidInput: string;
  setAmountPaidInput: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  bill: BillCalculation;

  // Orders
  orders: Order[];
  ordersLoading: boolean;
  refreshOrders: () => Promise<void>;
  confirmAndSaveOrder: () => Promise<Order | null>;
  editOrder: (id: number, input: UpdateOrderInput) => Promise<Order>;
  voidOrder: (id: number, reason: string) => Promise<Order>;
  deleteOrder: (id: number) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const PosContext = createContext<PosContextValue | null>(null);

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [isOnline, setIsOnline] = useState(true);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [taxPercent, setTaxPercentState] = useState<number>(5);
  const [discountType, setDiscountTypeState] = useState<DiscountType>("flat");
  const [discountValue, setDiscountValueState] = useState<number>(0);
  const [paymentMode, setPaymentModeState] = useState<PaymentMode>("CASH");
  const [amountPaidInput, setAmountPaidInputState] = useState<string>("");
  const [notes, setNotesState] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate offline-first state from localStorage immediately on mount
  useEffect(() => {
    const cachedMenu = offlineStorage.getMenu();
    const cachedOrders = offlineStorage.getOrders();
    const cachedCart = offlineStorage.getCart();
    const cachedDraft = offlineStorage.getDraft();
    const pending = offlineStorage.getPendingOrders();

    if (cachedMenu.length > 0) setMenuItems(cachedMenu);
    if (cachedOrders.length > 0) setOrders(cachedOrders);
    if (cachedCart.length > 0) setCart(cachedCart);
    setTaxPercentState(cachedDraft.taxPercent);
    setDiscountTypeState(cachedDraft.discountType);
    setDiscountValueState(cachedDraft.discountValue);
    setPaymentModeState(cachedDraft.paymentMode);
    setAmountPaidInputState(cachedDraft.amountPaidInput);
    setNotesState(cachedDraft.notes);
    setPendingSyncCount(pending.length);
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setHydrated(true);
  }, []);

  // Persist cart & draft whenever changed after hydration
  useEffect(() => {
    if (!hydrated) return;
    offlineStorage.setCart(cart);
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    offlineStorage.setDraft({
      taxPercent,
      discountType,
      discountValue,
      paymentMode,
      amountPaidInput,
      notes,
    });
  }, [
    taxPercent,
    discountType,
    discountValue,
    paymentMode,
    amountPaidInput,
    notes,
    hydrated,
  ]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      }
    } catch {
      // Offline fallback: keep current user state
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network error
    }
    setUser(null);
    pushToast({
      title: "Signed out",
      description: "You are now in Counter Guest mode.",
      variant: "info",
    });
  }, [pushToast]);

  const refreshMenu = useCallback(async () => {
    try {
      const res = await fetch("/api/menu", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch menu");
      const data = await res.json();
      if (Array.isArray(data.items)) {
        setMenuItems(data.items);
        offlineStorage.setMenu(data.items);
      }
    } catch {
      // Keep localStorage menu when offline
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      const data = await res.json();
      if (Array.isArray(data.orders)) {
        const pending = offlineStorage.getPendingOrders();
        const serverOrderNumbers = new Set(
          data.orders.map((o: Order) => o.orderNumber)
        );
        const stillPending = pending.filter(
          (p) => !serverOrderNumbers.has(p.orderNumber)
        );
        const merged = [...stillPending, ...data.orders];
        setOrders(merged);
        offlineStorage.setOrders(merged);
        setPendingSyncCount(stillPending.length);
      }
    } catch {
      // Keep localStorage orders when offline
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const syncPendingOrders = useCallback(async () => {
    const pending = offlineStorage.getPendingOrders();
    if (pending.length === 0) return;

    let synced = 0;
    for (const order of pending) {
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: order.orderNumber,
            items: order.items.map((i) => ({
              menuItemId: i.menuItemId,
              name: i.name,
              category: i.category,
              unitPrice: i.unitPrice,
              quantity: i.quantity,
            })),
            taxPercent: order.taxPercent,
            discountType: order.discountType,
            discountValue: order.discountValue,
            paymentMode: order.paymentMode,
            amountPaid: order.amountPaid,
            notes: order.notes,
            createdAt: order.createdAt,
          }),
        });
        if (res.ok) {
          offlineStorage.removePendingOrder(order.orderNumber);
          synced++;
        }
      } catch {
        // Still offline, stop trying
        break;
      }
    }

    if (synced > 0) {
      await refreshOrders();
      pushToast({
        title: `Synced ${synced} offline order${synced > 1 ? "s" : ""}`,
        description: "Local queue synced safely to PostgreSQL.",
        variant: "success",
      });
    }
  }, [pushToast, refreshOrders]);

  // Initial data load & network status listeners
  useEffect(() => {
    refreshUser();
    refreshMenu();
    refreshOrders();

    const handleOnline = () => {
      setIsOnline(true);
      syncPendingOrders();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshUser, refreshMenu, refreshOrders, syncPendingOrders]);

  // --- MENU CRUD ---
  const createMenuItem = useCallback(
    async (input: CreateMenuInput): Promise<MenuItem> => {
      try {
        const res = await fetch("/api/menu", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not create menu item");
        }
        const created: MenuItem = data.item;
        setMenuItems((prev) => {
          const next = [...prev, created];
          offlineStorage.setMenu(next);
          return next;
        });
        pushToast({
          title: "Dish added to menu",
          description: `${created.name} (${formatINR(created.price)}) is live.`,
          variant: "success",
        });
        return created;
      } catch (err) {
        if (!navigator.onLine) {
          const localItem: MenuItem = {
            id: -Date.now(),
            name: input.name.trim(),
            category: input.category,
            price: roundMoney(input.price),
            description: input.description?.trim() ?? "",
            imageUrl: input.imageUrl?.trim() || "/images/burger.jpg",
            isVeg: input.isVeg ?? true,
            isHidden: input.isHidden ?? false,
            sortOrder: 999,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setMenuItems((prev) => {
            const next = [...prev, localItem];
            offlineStorage.setMenu(next);
            return next;
          });
          pushToast({
            title: "Saved dish offline",
            description: `${localItem.name} stored in local storage.`,
            variant: "warning",
          });
          return localItem;
        }
        throw err;
      }
    },
    [pushToast]
  );

  const updateMenuItem = useCallback(
    async (id: number, input: UpdateMenuInput): Promise<MenuItem> => {
      const res = await fetch(`/api/menu/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update menu item");
      }
      const updated: MenuItem = data.item;
      setMenuItems((prev) => {
        const next = prev.map((m) => (m.id === id ? updated : m));
        offlineStorage.setMenu(next);
        return next;
      });
      // Sync price/name in active cart if present
      setCart((prev) =>
        prev.map((c) =>
          c.menuItemId === id
            ? {
                ...c,
                name: updated.name,
                category: updated.category,
                unitPrice: updated.price,
                imageUrl: updated.imageUrl,
                isVeg: updated.isVeg,
              }
            : c
        )
      );
      return updated;
    },
    []
  );

  const deleteMenuItem = useCallback(
    async (id: number): Promise<void> => {
      const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete dish");
      }
      setMenuItems((prev) => {
        const next = prev.filter((m) => m.id !== id);
        offlineStorage.setMenu(next);
        return next;
      });
      setCart((prev) => prev.filter((c) => c.menuItemId !== id));
      pushToast({
        title: "Dish removed",
        description: "Item deleted from menu catalog.",
        variant: "info",
      });
    },
    [pushToast]
  );

  // --- CART OPERATIONS ---
  const addToCart = useCallback((item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === item.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          unitPrice: item.price,
          quantity: 1,
          imageUrl: item.imageUrl,
          isVeg: item.isVeg,
        },
      ];
    });
  }, []);

  const updateCartQty = useCallback((menuItemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const setCartQty = useCallback((menuItemId: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.menuItemId === menuItemId ? { ...i, quantity: Math.floor(qty) } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((menuItemId: number) => {
    setCart((prev) => prev.filter((i) => i.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAmountPaidInputState("");
    setDiscountValueState(0);
    setNotesState("");
    offlineStorage.clearCart();
  }, []);

  // Derived real-time bill calculation
  const parsedAmountPaid = useMemo(() => {
    const val = parseFloat(amountPaidInput);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [amountPaidInput]);

  const bill = useMemo(
    () =>
      calculateBill({
        items: cart,
        taxPercent,
        discountType,
        discountValue,
        amountPaid: parsedAmountPaid,
      }),
    [cart, taxPercent, discountType, discountValue, parsedAmountPaid]
  );

  // Auto-fill exact amount when switching to ONLINE / UPI mode
  const setPaymentMode = useCallback(
    (mode: PaymentMode) => {
      setPaymentModeState(mode);
      if (mode === "ONLINE" && bill.totalAmount > 0) {
        setAmountPaidInputState(String(bill.totalAmount));
      }
    },
    [bill.totalAmount]
  );

  // Keep ONLINE payment exact if cart changes while ONLINE is selected and paid was previously matching
  useEffect(() => {
    if (paymentMode === "ONLINE" && cart.length > 0) {
      setAmountPaidInputState(String(bill.totalAmount));
    }
  }, [paymentMode, bill.totalAmount, cart.length]);

  // --- CONFIRM & SAVE ORDER ---
  const confirmAndSaveOrder = useCallback(async (): Promise<Order | null> => {
    if (cart.length === 0) {
      pushToast({
        title: "Cart is empty",
        description: "Tap dishes on the menu to add items before billing.",
        variant: "warning",
      });
      return null;
    }

    const effectivePaid =
      paymentMode === "ONLINE" && parsedAmountPaid === 0
        ? bill.totalAmount
        : parsedAmountPaid;

    const finalBill = calculateBill({
      items: cart,
      taxPercent,
      discountType,
      discountValue,
      amountPaid: effectivePaid,
    });

    if (!finalBill.isPaidEnough) {
      pushToast({
        title: "Insufficient payment amount",
        description: `Pending amount: ${formatINR(finalBill.pendingAmount)}`,
        variant: "error",
      });
      return null;
    }

    const lineItems: OrderLineItem[] = cartToLineItems(cart);
    const now = new Date();
    const orderNumber = generateOrderNumber(now);
    const cashierName = user?.name ?? "Counter Staff";

    const payload = {
      orderNumber,
      items: lineItems.map((i) => ({
        menuItemId: i.menuItemId,
        name: i.name,
        category: i.category,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
      })),
      taxPercent,
      discountType,
      discountValue,
      paymentMode,
      amountPaid: effectivePaid,
      notes,
      createdAt: now.toISOString(),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Server rejected order");
      }

      const savedOrder: Order = data.order;
      setOrders((prev) => {
        const next = [savedOrder, ...prev];
        offlineStorage.setOrders(next);
        return next;
      });

      clearCart();
      setPaymentModeState("CASH");

      pushToast({
        title: `Order ${savedOrder.orderNumber} Confirmed`,
        description:
          savedOrder.changeReturned > 0
            ? `Total ${formatINR(savedOrder.totalAmount)} • Return ${formatINR(savedOrder.changeReturned)} to Customer`
            : `Total ${formatINR(savedOrder.totalAmount)} • Settled via ${savedOrder.paymentMode === "CASH" ? "Cash" : "Online / UPI"} (Exact)`,
        variant: "success",
      });

      return savedOrder;
    } catch {
      // Offline-first fallback: save cleanly in localStorage & queue for sync
      const localOrder: Order = {
        id: -Date.now(),
        orderNumber,
        items: lineItems,
        subtotal: finalBill.subtotal,
        taxPercent,
        taxAmount: finalBill.taxAmount,
        discountType,
        discountValue,
        discountAmount: finalBill.discountAmount,
        totalAmount: finalBill.totalAmount,
        paymentMode,
        amountPaid: roundMoney(effectivePaid),
        changeReturned: finalBill.changeToReturn,
        status: "COMPLETED",
        notes,
        auditLog: [
          {
            timestamp: now.toISOString(),
            actor: cashierName,
            action: "CREATED",
            note: "Recorded offline in local storage (pending cloud sync)",
          },
        ],
        cashierId: user?.id ?? null,
        cashierName,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        pendingSync: true,
      };

      offlineStorage.addPendingOrder(localOrder);
      setPendingSyncCount((c) => c + 1);
      setOrders((prev) => {
        const next = [localOrder, ...prev];
        offlineStorage.setOrders(next);
        return next;
      });

      clearCart();
      setPaymentModeState("CASH");

      pushToast({
        title: `Order ${localOrder.orderNumber} Saved Offline`,
        description:
          localOrder.changeReturned > 0
            ? `Return ${formatINR(localOrder.changeReturned)} to Customer • Will auto-sync online`
            : `Settled offline • Will auto-sync once connected`,
        variant: "warning",
      });

      return localOrder;
    }
  }, [
    cart,
    paymentMode,
    parsedAmountPaid,
    bill.totalAmount,
    taxPercent,
    discountType,
    discountValue,
    notes,
    user,
    clearCart,
    pushToast,
  ]);

  const editOrder = useCallback(
    async (id: number, input: UpdateOrderInput): Promise<Order> => {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update order");
      }
      const updated: Order = data.order;
      setOrders((prev) => {
        const next = prev.map((o) => (o.id === id ? updated : o));
        offlineStorage.setOrders(next);
        return next;
      });
      pushToast({
        title: `Order ${updated.orderNumber} updated`,
        description: `New total ${formatINR(updated.totalAmount)} • Audit trail recorded.`,
        variant: "success",
      });
      return updated;
    },
    [pushToast]
  );

  const voidOrder = useCallback(
    async (id: number, reason: string): Promise<Order> => {
      return editOrder(id, {
        status: "VOIDED",
        auditNote: reason || "Voided by cashier",
      });
    },
    [editOrder]
  );

  const deleteOrder = useCallback(
    async (id: number): Promise<void> => {
      // Handle offline-only negative IDs cleanly
      if (id < 0) {
        setOrders((prev) => {
          const target = prev.find((o) => o.id === id);
          if (target) {
            offlineStorage.removePendingOrder(target.orderNumber);
          }
          const next = prev.filter((o) => o.id !== id);
          offlineStorage.setOrders(next);
          return next;
        });
        pushToast({
          title: "Offline order removed",
          variant: "info",
        });
        return;
      }

      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete order");
      }
      setOrders((prev) => {
        const next = prev.filter((o) => o.id !== id);
        offlineStorage.setOrders(next);
        return next;
      });
      pushToast({
        title: "Order permanently deleted",
        description: "Audit removal completed.",
        variant: "warning",
      });
    },
    [pushToast]
  );

  const value: PosContextValue = {
    user,
    authLoading,
    setUser,
    refreshUser,
    logout,
    isOnline,
    pendingSyncCount,
    syncPendingOrders,
    menuItems,
    menuLoading,
    refreshMenu,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    cart,
    addToCart,
    updateCartQty,
    setCartQty,
    removeFromCart,
    clearCart,
    taxPercent,
    setTaxPercent: setTaxPercentState,
    discountType,
    setDiscountType: setDiscountTypeState,
    discountValue,
    setDiscountValue: setDiscountValueState,
    paymentMode,
    setPaymentMode,
    amountPaidInput,
    setAmountPaidInput: setAmountPaidInputState,
    notes,
    setNotes: setNotesState,
    bill,
    orders,
    ordersLoading,
    refreshOrders,
    confirmAndSaveOrder,
    editOrder,
    voidOrder,
    deleteOrder,
    toasts,
    pushToast,
    dismissToast,
  };

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) {
    throw new Error("usePos must be used within PosProvider");
  }
  return ctx;
}
