"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Smartphone,
  Save,
  Ban,
  RotateCcw,
  ShieldAlert,
  History,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { DiscountType, Order, OrderLineItem, PaymentMode } from "@/lib/types";
import { calculateBill, formatDateTime, formatINR, roundMoney } from "@/lib/format";

export default function EditOrderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { orders, menuItems, editOrder, voidOrder, deleteOrder } = usePos();

  const orderId = Number(params.id);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [taxPercent, setTaxPercent] = useState(5);
  const [discountType, setDiscountType] = useState<DiscountType>("flat");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("CASH");
  const [amountPaid, setAmountPaid] = useState("");
  const [notes, setNotes] = useState("");
  const [auditNote, setAuditNote] = useState("");
  const [addDishId, setAddDishId] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hydrate = (o: Order) => {
      setOrder(o);
      setItems(o.items.map((i) => ({ ...i })));
      setTaxPercent(o.taxPercent);
      setDiscountType(o.discountType);
      setDiscountValue(o.discountValue);
      setPaymentMode(o.paymentMode);
      setAmountPaid(String(o.amountPaid));
      setNotes(o.notes || "");
      setLoading(false);
    };

    const existing = orders.find((o) => o.id === orderId);
    if (existing) {
      hydrate(existing);
      return;
    }

    fetch(`/api/orders/${orderId}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (data.order) hydrate(data.order);
        else setNotFound(true);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [orderId, orders]);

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

  const handleQtyChange = (idx: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((it, i) =>
          i === idx
            ? {
                ...it,
                quantity: it.quantity + delta,
                lineTotal: roundMoney(it.unitPrice * (it.quantity + delta)),
              }
            : it
        )
        .filter((it) => it.quantity > 0)
    );
  };

  const handleAddMenuDish = () => {
    const idNum = Number(addDishId);
    const dish = menuItems.find((m) => m.id === idNum);
    if (!dish) return;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === dish.id);
      if (idx >= 0) {
        return prev.map((it, i) =>
          i === idx
            ? {
                ...it,
                quantity: it.quantity + 1,
                lineTotal: roundMoney(it.unitPrice * (it.quantity + 1)),
              }
            : it
        );
      }
      return [
        ...prev,
        {
          menuItemId: dish.id,
          name: dish.name,
          category: dish.category,
          unitPrice: dish.price,
          quantity: 1,
          lineTotal: dish.price,
        },
      ];
    });
    setAddDishId("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setError(null);

    if (items.length === 0) {
      setError("Add at least one item or Void / Delete this order.");
      return;
    }
    if (!bill.isPaidEnough) {
      setError(
        `Amount paid (${formatINR(paidNum)}) is less than bill total (${formatINR(bill.totalAmount)}).`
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
          `Updated order (${paymentMode}, Total ${formatINR(bill.totalAmount)}, Paid ${formatINR(paidNum)})`,
      });
      router.push("/orders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save order");
    } finally {
      setSaving(false);
    }
  };

  const handleVoid = async () => {
    if (!order) return;
    const reason =
      auditNote.trim() ||
      window.prompt("Enter audit reason for voiding this order:", "Cashier error") ||
      "Voided by cashier";
    setSaving(true);
    try {
      await voidOrder(order.id, reason);
      router.push("/orders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Void failed");
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (!order) return;
    setSaving(true);
    try {
      await editOrder(order.id, {
        status: "COMPLETED",
        auditNote: auditNote.trim() || "Order restored from voided state",
      });
      router.push("/orders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!order) return;
    if (
      !window.confirm(
        `CRITICAL AUDIT ALERT: Permanently delete Order ${order.orderNumber}? This erases the bill from the database.`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      await deleteOrder(order.id);
      router.push("/orders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        Loading order record...
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-extrabold text-slate-900">Order Not Found</h1>
        <Link
          href="/orders"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Order History
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/orders"
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Order History
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-2xl font-extrabold tracking-tight text-slate-900">
              {order.orderNumber}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${
                order.status === "VOIDED"
                  ? "bg-rose-100 text-rose-700"
                  : order.status === "EDITED"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {order.status}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Created {formatDateTime(order.createdAt)} • Recorded by {order.cashierName}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Edit Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-8"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Items Editor */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Order Line Items
              </h2>
              <span className="text-xs text-slate-400">
                Adjust quantities or add missing dishes
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
              {items.map((item, idx) => (
                <div
                  key={`${item.menuItemId}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.name}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {formatINR(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(idx, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono text-sm font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(idx, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-indigo-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="min-w-[78px] text-right font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Add Additional Menu Dish */}
            <div className="mt-3 flex gap-2">
              <select
                value={addDishId}
                onChange={(e) => setAddDishId(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="">+ Add another dish from menu...</option>
                {menuItems.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({formatINR(m.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!addDishId}
                onClick={handleAddMenuDish}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-40"
              >
                Add Item
              </button>
            </div>
          </div>

          {/* Payment & Tax Controls */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Payment Mode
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm font-extrabold text-slate-900 tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setAmountPaid(String(bill.totalAmount))}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  Exact
                </button>
              </div>
            </div>
          </div>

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Order Note
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Table or parcel reference..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Audit Reason for This Edit
              </label>
              <input
                type="text"
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
                placeholder="Why is this bill being corrected?"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800"
              />
            </div>
          </div>

          {/* Recalculated Smart Change Banner */}
          <div
            className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 ${
              bill.isPaidEnough
                ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                : "border-rose-300 bg-rose-50 text-rose-950"
            }`}
          >
            <div>
              <p className="text-xs font-bold uppercase opacity-75">
                Recalculated Settlement
              </p>
              <p className="text-sm font-extrabold">
                Total {formatINR(bill.totalAmount)} •{" "}
                {bill.isPaidEnough
                  ? `Return ${formatINR(bill.changeToReturn)} to Customer`
                  : `Pending Amount: ${formatINR(bill.pendingAmount)}`}
              </p>
            </div>
            <span className="font-mono text-xl font-black tabular-nums">
              {formatINR(bill.totalAmount)}
            </span>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2">
              {order.status === "VOIDED" ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRestore}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Restore Order
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleVoid}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  <Ban className="h-3.5 w-3.5" /> Void Order
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" /> Permanently Delete
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Order Changes"}
            </button>
          </div>
        </form>

        {/* Right Audit Trail Timeline */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <History className="h-4 w-4 text-indigo-600" />
              Order Audit Log
            </h2>
            <div className="space-y-3">
              {(order.auditLog ?? []).map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800">
                      {entry.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{entry.note}</p>
                  <p className="mt-1 text-[11px] font-semibold text-indigo-600">
                    By {entry.actor}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <strong>Audit Notice:</strong> Prefer <em>Voiding</em> cancelled customer bills over permanent deletion so daily cash drawer reconciliation stays transparent.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
