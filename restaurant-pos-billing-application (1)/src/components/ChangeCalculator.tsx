"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { formatINR, roundMoney } from "@/lib/format";

const QUICK_CASH_DENOMINATIONS = [100, 200, 500, 2000];

export function ChangeCalculator() {
  const {
    cart,
    paymentMode,
    setPaymentMode,
    amountPaidInput,
    setAmountPaidInput,
    bill,
    confirmAndSaveOrder,
  } = usePos();

  const [submitting, setSubmitting] = useState(false);

  const hasItems = cart.length > 0;
  const currentPaid = parseFloat(amountPaidInput) || 0;

  const handleConfirm = async () => {
    if (!hasItems || submitting) return;
    setSubmitting(true);
    try {
      await confirmAndSaveOrder();
    } finally {
      setSubmitting(false);
    }
  };

  // Fast counter keyboard shortcuts: F1 = Cash, F2 = Online/UPI, Ctrl+Enter / F9 = Confirm Order
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F1") {
        e.preventDefault();
        setPaymentMode("CASH");
      } else if (e.key === "F2") {
        e.preventDefault();
        setPaymentMode("ONLINE");
      } else if ((e.ctrlKey && e.key === "Enter") || e.key === "F9") {
        if (cart.length > 0 && bill.isPaidEnough) {
          e.preventDefault();
          handleConfirm();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleExact = () => {
    if (bill.totalAmount <= 0) return;
    setAmountPaidInput(String(roundMoney(bill.totalAmount)));
  };

  const handleAddCash = (amount: number) => {
    const next = roundMoney(currentPaid + amount);
    setAmountPaidInput(String(next));
  };

  return (
    <div className="space-y-3 border-t border-slate-200 bg-slate-50/90 p-4">
      {/* Payment Mode Segmented Toggle */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Payment Mode
          </span>
          <span className="text-[10px] font-medium text-slate-400">
            F1 Cash • F2 UPI
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPaymentMode("CASH")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
              paymentMode === "CASH"
                ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <Banknote className="h-4 w-4" />
            CASH
          </button>
          <button
            type="button"
            onClick={() => setPaymentMode("ONLINE")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
              paymentMode === "ONLINE"
                ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <Smartphone className="h-4 w-4" />
            ONLINE / UPI
          </button>
        </div>
      </div>

      {/* Amount Paid by Customer Input */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="amount-paid-input"
            className="text-[11px] font-bold tracking-wider text-slate-600 uppercase"
          >
            Amount Paid by Customer (₹)
          </label>
          {amountPaidInput && (
            <button
              type="button"
              onClick={() => setAmountPaidInput("")}
              className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-lg font-extrabold text-slate-400">
            ₹
          </span>
          <input
            id="amount-paid-input"
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            value={amountPaidInput}
            onChange={(e) => setAmountPaidInput(e.target.value)}
            placeholder={hasItems ? String(bill.totalAmount) : "0"}
            disabled={!hasItems}
            className="w-full rounded-xl border-2 border-slate-300 bg-white py-2.5 pr-4 pl-9 font-mono text-xl font-extrabold text-slate-900 tabular-nums transition placeholder:text-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        {/* Quick-Cash Shortcut Chips */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!hasItems}
            onClick={handleExact}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 active:scale-95 disabled:opacity-40"
          >
            Exact {hasItems ? formatINR(bill.totalAmount) : ""}
          </button>
          {QUICK_CASH_DENOMINATIONS.map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={!hasItems}
              onClick={() => handleAddCash(amt)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-700 tabular-nums shadow-2xs transition hover:border-slate-300 hover:bg-slate-100 active:scale-95 disabled:opacity-40"
            >
              +₹{amt}
            </button>
          ))}
        </div>
      </div>

      {/* Live Color-Coded Balance Feedback Banner */}
      {hasItems && (
        <div
          className={`flex items-center justify-between rounded-xl border-2 px-3.5 py-3 transition ${
            bill.isPaidEnough
              ? "border-emerald-400 bg-emerald-50 text-emerald-950"
              : "border-rose-300 bg-rose-50 text-rose-950"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {bill.isPaidEnough ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div>
              <p className="text-[11px] font-bold tracking-wider uppercase opacity-80">
                {bill.isPaidEnough ? "Payment Ready" : "Balance Due"}
              </p>
              <p className="text-sm font-extrabold">
                {bill.isPaidEnough
                  ? bill.changeToReturn > 0
                    ? `Return ${formatINR(bill.changeToReturn)} to Customer`
                    : "Exact Amount — No Change Due"
                  : `Pending Amount: ${formatINR(bill.pendingAmount)}`}
              </p>
            </div>
          </div>

          <span
            className={`font-mono text-lg font-black tabular-nums ${
              bill.isPaidEnough ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {bill.isPaidEnough
              ? formatINR(bill.changeToReturn)
              : `-${formatINR(bill.pendingAmount)}`}
          </span>
        </div>
      )}

      {/* Explicit Confirm & Save Order CTA */}
      <button
        type="button"
        disabled={!hasItems || !bill.isPaidEnough || submitting}
        onClick={handleConfirm}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold text-white shadow-md transition active:scale-[0.99] ${
          hasItems && bill.isPaidEnough
            ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25"
            : "cursor-not-allowed bg-slate-300 text-slate-500 shadow-none"
        }`}
      >
        <Sparkles className="h-4 w-4" />
        <span>
          {submitting
            ? "Confirming Order..."
            : hasItems
            ? `Confirm & Save Order • ${formatINR(bill.totalAmount)}`
            : "Add Items to Start Billing"}
        </span>
      </button>
    </div>
  );
}
