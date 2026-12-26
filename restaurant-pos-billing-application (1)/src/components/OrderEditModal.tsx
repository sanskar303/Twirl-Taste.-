"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Smartphone,
  ShieldAlert,
  Save,
  Ban,
  RotateCcw,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { DiscountType, Order, OrderLineItem, PaymentMode } from "@/lib/types";
import { calculateBill, formatDateTime, formatINR } from "@/lib/format";

interface OrderEditModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderEditModal({ order, onClose }: OrderEditModalProps) {
  const { editOrder, voidOrder, deleteOrder } = usePos();

  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [taxPercent, setTaxPercent] = useState(5);
  const [discountType, setDiscountType] = useState<DiscountType>("flat");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("CASH");
  const [amountPaid, setAmountPaid] = useState("");
  const [notes, setNotes] = useState("");
  const [auditNote, setAuditNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [showVoidConfirm, setShowVoidConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!order) return;
    setItems(order.items.map((i) => ({ ...i })));
    setTaxPercent(order.taxPercent);
    setDiscountType(order.discountType);
    setDiscountValue(order.discountValue);
    setPaymentMode(order.paymentMode);
    setAmountPaid(String(order.amountPaid));
    setNotes(order.notes || "");
    setAuditNote("");
    setShowVoidConfirm(false);
    setShowDeleteConfirm(false);
    setError(null);
  }, [order]);

  const paidNum = parseFloat(amountPaid) || 0;

  const bill = useMemo(
    () =>
      calculateBill({
        items,
        taxPercent,
        discountType,
        discountValue,
        amountPaid: paidNum,
      }),
    [items, taxPercent, discountType, discountValue, paidNum]
  );

  if (!order) return null;

  const updateItemQty = (idx: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((it, i) =>
          i === idx
            ? {
                ...it,
                quantity: it.quantity + delta,
                lineTotal: Math.round(it.unitPrice * (it.quantity + delta) * 100) / 100,
              }
            : it
        )
        .filter((it) => it.quantity > 0)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("An order must have at least one item. Use Void or Delete instead.");
      return;
    }
    if (!bill.isPaidEnough) {
      setError(
        `Amount paid (${formatINR(paidNum)}) is less than new total (${formatINR(bill.totalAmount)}).`
      );
      return;
    }

    setSaving(true);
    try {
      await editOrder(order.id, {
        items: items.map((i) => ({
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
        amountPaid: paidNum,
        notes,
        auditNote:
          auditNote.trim() ||
          `Cashier edited order (${paymentMode}, Total ${formatINR(bill.totalAmount)})`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save edits");
    } finally {
      setSaving(false);
    }
  };

  const handleVoid = async () => {
    setSaving(true);
    try {
      await voidOrder(
        order.id,
        auditNote.trim() || "Order voided by cashier from Order History"
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to void order");
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    setSaving(true);
    try {
      await editOrder(order.id, {
        status: "COMPLETED",
        auditNote: auditNote.trim() || "Order restored by cashier",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore order");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteOrder(order.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-base font-extrabold">
                Edit Order {order.orderNumber}
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  order.status === "VOIDED"
                    ? "bg-rose-500/20 text-rose-300"
                    : order.status === "EDITED"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                {order.status}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Recorded {formatDateTime(order.createdAt)} • Cashier: {order.cashierName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Items Adjustment */}
          <div>
            <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Adjust Item Quantities
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
              {items.map((item, idx) => (
                <div
                  key={`${item.menuItemId}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.name}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {formatINR(item.unitPrice)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateItemQty(idx, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono text-sm font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(idx, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-indigo-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="min-w-[74px] text-right font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Mode & Amounts */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode("CASH")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold ${
                    paymentMode === "CASH"
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <Banknote className="h-4 w-4" /> CASH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMode("ONLINE");
                    setAmountPaid(String(bill.totalAmount));
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold ${
                    paymentMode === "ONLINE"
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <Smartphone className="h-4 w-4" /> ONLINE / UPI
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Amount Paid by Customer (₹)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm font-extrabold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setAmountPaid(String(bill.totalAmount))}
                  className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  Exact
                </button>
              </div>
            </div>
          </div>

          {/* Tax & Discount Row */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Tax (% GST)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={taxPercent}
                onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value === "percent" ? "percent" : "flat")
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                <option value="flat">₹ Flat</option>
                <option value="percent">% Off</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Discount Value
              </label>
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) =>
                  setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          {/* Recalculated Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">New Total</p>
              <p className="font-mono text-base font-black text-slate-900 tabular-nums">
                {formatINR(bill.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Customer Paid</p>
              <p className="font-mono text-base font-black text-indigo-700 tabular-nums">
                {formatINR(paidNum)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                {bill.isPaidEnough ? "Change Returned" : "Pending"}
              </p>
              <p
                className={`font-mono text-base font-black tabular-nums ${
                  bill.isPaidEnough ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {bill.isPaidEnough
                  ? formatINR(bill.changeToReturn)
                  : `-${formatINR(bill.pendingAmount)}`}
              </p>
            </div>
          </div>

          {/* Audit Correction Reason */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Audit Correction Reason (Logged in Order History)
            </label>
            <input
              type="text"
              value={auditNote}
              onChange={(e) => setAuditNote(e.target.value)}
              placeholder="e.g. Customer paid via UPI instead of Cash / corrected burger qty"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Audit Alert Panels for Void / Delete */}
          {showVoidConfirm && (
            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div className="flex-1">
                  <p className="text-xs font-extrabold text-amber-900">
                    Audit Alert: Void Order {order.orderNumber}?
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    Voiding excludes this order from Net Revenue totals while keeping a permanent audit trail for accounting reconciliation.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleVoid}
                      className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                    >
                      Confirm Void Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowVoidConfirm(false)}
                      className="text-xs font-semibold text-amber-900 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {showDeleteConfirm && (
            <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                <div className="flex-1">
                  <p className="text-xs font-extrabold text-rose-900">
                    Critical Audit Alert: Permanently Delete {order.orderNumber}?
                  </p>
                  <p className="mt-1 text-xs text-rose-800">
                    This completely erases the record from PostgreSQL and Excel reports. Recommended only for accidental test entries.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleDelete}
                      className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      Permanently Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="text-xs font-semibold text-rose-900 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2">
              {order.status === "VOIDED" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRestore}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restore Order
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setShowVoidConfirm(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  <Ban className="h-3.5 w-3.5" /> Void Order
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowVoidConfirm(false);
                  setShowDeleteConfirm(true);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Corrections"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
