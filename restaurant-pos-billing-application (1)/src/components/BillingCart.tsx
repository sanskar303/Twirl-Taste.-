"use client";

import { useState } from "react";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  History,
  Percent,
  Tag,
  StickyNote,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { formatINR } from "@/lib/format";
import { ChangeCalculator } from "./ChangeCalculator";

interface BillingCartProps {
  onOpenHistory: () => void;
}

const TAX_PRESETS = [0, 5, 12, 18];

export function BillingCart({ onOpenHistory }: BillingCartProps) {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    taxPercent,
    setTaxPercent,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    notes,
    setNotes,
    bill,
    orders,
  } = usePos();

  const [showAdjustments, setShowAdjustments] = useState(false);

  const totalUnits = cart.reduce((sum, i) => sum + i.quantity, 0);
  const todayOrderCount = orders.filter((o) => {
    const d = new Date(o.createdAt);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }).length;

  return (
    <aside className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-92px)]">
      {/* Cart Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold leading-tight">Active Bill</h2>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {totalUnits} item{totalUnits === 1 ? "" : "s"} in cart
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 hover:text-white"
          >
            <History className="h-3.5 w-3.5 text-indigo-400" />
            <span>Recent</span>
            <span className="rounded bg-indigo-500/30 px-1.5 py-0.2 font-mono text-[10px] text-indigo-200 tabular-nums">
              {todayOrderCount}
            </span>
          </button>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              title="Clear Active Cart"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Line Items */}
      <div className="min-h-[160px] flex-1 overflow-y-auto px-4 py-3">
        {cart.length === 0 ? (
          <div className="flex h-full min-h-[150px] flex-col items-center justify-center text-center">
            <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-700">No items added yet</p>
            <p className="mt-1 max-w-[240px] text-xs text-slate-400">
              Tap any dish on the left menu to instantly add it to the customer bill.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {cart.map((item) => (
              <li
                key={item.menuItemId}
                className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        item.isVeg === false ? "bg-rose-600" : "bg-emerald-600"
                      }`}
                    />
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.name}
                    </p>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatINR(item.unitPrice)} × {item.quantity}
                  </p>
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.menuItemId, -1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition hover:bg-slate-200 active:scale-90"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.menuItemId, 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white shadow-2xs transition hover:bg-indigo-600 active:scale-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Line Total + Remove */}
                <div className="flex min-w-[74px] items-center justify-end gap-1.5">
                  <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.menuItemId)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Tax / Discount / Note Collapsible Controls + Totals */}
      <div className="border-t border-slate-200 bg-white px-4 py-3">
        <button
          type="button"
          onClick={() => setShowAdjustments((v) => !v)}
          className="mb-2 flex w-full items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          <span className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-indigo-600" />
            Tax ({taxPercent}% GST) • Discount (
            {discountValue > 0
              ? discountType === "percent"
                ? `${discountValue}%`
                : formatINR(discountValue)
              : "None"}
            )
          </span>
          {showAdjustments ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showAdjustments && (
          <div className="mb-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {/* Tax Presets */}
            <div>
              <span className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                <Percent className="h-3 w-3" /> GST / Tax Rate
              </span>
              <div className="flex items-center gap-1.5">
                {TAX_PRESETS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setTaxPercent(rate)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${
                      taxPercent === rate
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) =>
                    setTaxPercent(Math.max(0, parseFloat(e.target.value) || 0))
                  }
                  aria-label="Custom tax percentage"
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Discount Control */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  Discount Type
                </span>
                <div className="grid grid-cols-2 rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setDiscountType("flat")}
                    className={`rounded-md py-1 text-xs font-bold ${
                      discountType === "flat"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    ₹ Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType("percent")}
                    className={`rounded-md py-1 text-xs font-bold ${
                      discountType === "percent"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    % Off
                  </button>
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  Discount Value
                </span>
                <input
                  type="number"
                  min="0"
                  value={discountValue || ""}
                  onChange={(e) =>
                    setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))
                  }
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Order Note */}
            <div>
              <span className="mb-1 flex items-center gap-1 text-[11px] font-bold text-slate-600">
                <StickyNote className="h-3 w-3" /> Counter / Table Note
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Table 5, less spicy, takeaway..."
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Financial Breakdown */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatINR(bill.subtotal)}
            </span>
          </div>
          {bill.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>
                Discount (
                {discountType === "percent"
                  ? `${discountValue}%`
                  : formatINR(discountValue)}
                )
              </span>
              <span className="font-mono font-semibold tabular-nums">
                -{formatINR(bill.discountAmount)}
              </span>
            </div>
          )}
          {bill.taxAmount > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Tax ({taxPercent}% GST)</span>
              <span className="font-mono font-semibold tabular-nums">
                +{formatINR(bill.taxAmount)}
              </span>
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
            <span className="text-sm font-extrabold text-slate-900">
              Final Payable
            </span>
            <span className="font-mono text-2xl font-black tracking-tight text-slate-900 tabular-nums">
              {formatINR(bill.totalAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Embedded Smart Change Calculator */}
      <ChangeCalculator />
    </aside>
  );
}
