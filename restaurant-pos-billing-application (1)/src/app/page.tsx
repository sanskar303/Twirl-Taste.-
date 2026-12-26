"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  History,
  Banknote,
  Smartphone,
  TrendingUp,
  ShoppingCart,
  Keyboard,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { MenuGrid } from "@/components/MenuGrid";
import { BillingCart } from "@/components/BillingCart";
import { OrderHistoryDrawer } from "@/components/OrderHistoryDrawer";
import { ExcelExporterModal } from "@/components/ExcelExporterModal";
import {
  filterOrdersByDateRange,
  formatINR,
  summarizeOrders,
} from "@/lib/format";

export default function PosTerminalPage() {
  const { orders, cart, bill } = usePos();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [excelOpen, setExcelOpen] = useState(false);

  const todaySummary = useMemo(() => {
    const todayOrders = filterOrdersByDateRange(orders, "today");
    return summarizeOrders(todayOrders);
  }, [orders]);

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="mx-auto max-w-[1680px] px-3 py-4 sm:px-5">
      {/* Compact Live Counter Shift KPI Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Today&apos;s Revenue
              </p>
              <p className="font-mono text-base font-black text-slate-900 tabular-nums">
                {formatINR(todaySummary.netRevenue)}
              </p>
            </div>
          </div>

          <div className="hidden h-7 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-emerald-600" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Cash Drawer
              </p>
              <p className="font-mono text-sm font-extrabold text-slate-800 tabular-nums">
                {formatINR(todaySummary.totalCash)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-indigo-600" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Online / UPI
              </p>
              <p className="font-mono text-sm font-extrabold text-slate-800 tabular-nums">
                {formatINR(todaySummary.totalOnline)}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 xl:flex">
            <Keyboard className="h-3.5 w-3.5 text-slate-400" />
            <span>
              <strong className="text-slate-700">/</strong> Search •{" "}
              <strong className="text-slate-700">F1</strong> Cash •{" "}
              <strong className="text-slate-700">F2</strong> UPI •{" "}
              <strong className="text-slate-700">F9</strong> Confirm
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <History className="h-4 w-4 text-indigo-600" />
            <span>Recent Orders ({todaySummary.totalOrdersCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setExcelOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Sales Report (Excel)</span>
          </button>
        </div>
      </div>

      {/* Main 60% / 40% Counter POS Split */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left 60% (7 of 12 cols) — Menu & Dish Management */}
        <div className="lg:col-span-7 xl:col-span-7">
          <MenuGrid />
        </div>

        {/* Right 40% (5 of 12 cols) — Sticky Billing Cart & Smart Change Calculator */}
        <div id="pos-billing-cart" className="lg:col-span-5 xl:col-span-5">
          <BillingCart onOpenHistory={() => setHistoryOpen(true)} />
        </div>
      </div>

      {/* Mobile Sticky Bottom Jump-to-Bill Bar when cart has items */}
      {totalCartItems > 0 && (
        <div className="fixed right-3 bottom-3 left-3 z-30 lg:hidden">
          <a
            href="#pos-billing-cart"
            className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-xl ring-1 ring-slate-700"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 font-mono text-xs font-black">
                {totalCartItems}
              </span>
              <div>
                <p className="text-xs font-bold">View Active Bill</p>
                <p className="text-[11px] text-slate-400">
                  Tap to jump to payment & change calculator
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-base font-black text-emerald-400 tabular-nums">
              <ShoppingCart className="h-4 w-4" />
              {formatINR(bill.totalAmount)}
            </div>
          </a>
        </div>
      )}

      {/* Quick Footer Utility Links */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 pb-16 text-xs text-slate-500 lg:pb-4">
        <p>
          CafeFlow POS — Offline-first LocalStorage cache synchronized with PostgreSQL.
        </p>
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <Link href="/menu/new" className="text-indigo-600 hover:underline">
            + Create Menu Item
          </Link>
          <Link href="/orders" className="text-slate-600 hover:text-slate-900">
            Order Audit Log
          </Link>
          <Link href="/reports" className="text-slate-600 hover:text-slate-900">
            Detailed Sales Analytics
          </Link>
        </div>
      </footer>

      <OrderHistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
      />
      <ExcelExporterModal
        open={excelOpen}
        onClose={() => setExcelOpen(false)}
      />
    </div>
  );
}
