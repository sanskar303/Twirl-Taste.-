"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  FileSpreadsheet,
  Banknote,
  Smartphone,
  ReceiptText,
  TrendingUp,
  Calendar,
  ArrowLeft,
  Download,
  Award,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { DateRangePreset } from "@/lib/types";
import {
  filterOrdersByDateRange,
  formatDateTime,
  formatINR,
  formatItemsBreakdown,
  getDateRangeBounds,
  roundMoney,
  summarizeOrders,
} from "@/lib/format";
import { exportSalesReportToExcel } from "@/lib/excel-exporter";

const PRESETS: Array<{ id: DateRangePreset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week (7 Days)" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom Range" },
];

export default function SalesReportsPage() {
  const { orders, pushToast } = usePos();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [preset, setPreset] = useState<DateRangePreset>("week");
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);

  const filtered = useMemo(
    () => filterOrdersByDateRange(orders, preset, customStart, customEnd),
    [orders, preset, customStart, customEnd]
  );

  const summary = useMemo(() => summarizeOrders(filtered), [filtered]);
  const { label: rangeLabel } = getDateRangeBounds(preset, customStart, customEnd);

  const cashShare =
    summary.netRevenue > 0
      ? Math.round((summary.totalCash / summary.netRevenue) * 100)
      : 0;
  const onlineShare = summary.netRevenue > 0 ? 100 - cashShare : 0;

  // Top dishes & category breakdown
  const { topDishes, categoryTotals } = useMemo(() => {
    const dishMap = new Map<
      string,
      { name: string; category: string; qty: number; revenue: number }
    >();
    const catMap = new Map<string, number>();

    for (const order of filtered) {
      if (order.status === "VOIDED") continue;
      for (const item of order.items) {
        const existing = dishMap.get(item.name) ?? {
          name: item.name,
          category: item.category,
          qty: 0,
          revenue: 0,
        };
        existing.qty += item.quantity;
        existing.revenue = roundMoney(existing.revenue + item.lineTotal);
        dishMap.set(item.name, existing);

        catMap.set(
          item.category,
          roundMoney((catMap.get(item.category) ?? 0) + item.lineTotal)
        );
      }
    }

    return {
      topDishes: Array.from(dishMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8),
      categoryTotals: Array.from(catMap.entries())
        .map(([category, revenue]) => ({ category, revenue }))
        .sort((a, b) => b.revenue - a.revenue),
    };
  }, [filtered]);

  const handleDownloadExcel = () => {
    const res = exportSalesReportToExcel({
      orders,
      preset,
      customStart,
      customEnd,
    });
    pushToast({
      title: "Excel Sales Report Downloaded",
      description: `${res.filename} (${res.rowCount} order rows + Financial Summary sheet)`,
      variant: "success",
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Counter POS
          </Link>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            <BarChart3 className="h-6 w-6 text-indigo-600" />
            Sales Reports & Excel Exporter
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Filter daily or weekly revenue splits and download professionally structured multi-sheet `.xlsx` accounting workbooks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadExcel}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98]"
        >
          <Download className="h-4 w-4" />
          Download Sales Report (Excel)
        </button>
      </div>

      {/* Date Range Filter Bar */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  preset === p.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Calendar className="h-3.5 w-3.5" /> Period: {rangeLabel}
          </span>
        </div>

        {preset === "custom" && (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              Start Date:
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              End Date:
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </label>
          </div>
        )}
      </div>

      {/* Top Financial KPI Row */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-bold uppercase">Net Total Revenue</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-3xl font-black text-emerald-950 tabular-nums">
            {formatINR(summary.netRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            GST Collected: {formatINR(summary.totalTax)} • Discounts:{" "}
            {formatINR(summary.totalDiscount)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase">Cash Collected</span>
            <Banknote className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-black text-slate-900 tabular-nums">
            {formatINR(summary.totalCash)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.cashOrdersCount} cash orders ({cashShare}% share)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase">Online / UPI</span>
            <Smartphone className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-black text-slate-900 tabular-nums">
            {formatINR(summary.totalOnline)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.onlineOrdersCount} UPI orders ({onlineShare}% share)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase">Orders Count</span>
            <ReceiptText className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-mono text-3xl font-black text-slate-900 tabular-nums">
            {summary.activeOrdersCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Avg Ticket: {formatINR(summary.avgOrderValue)} •{" "}
            {summary.voidedOrdersCount} voided
          </p>
        </div>
      </div>

      {/* Payment Mix & Top Items Split */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Payment Mix + Category Breakdown */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Payment Mode Split (Cash vs Online / UPI)
            </h2>
            <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="flex h-full">
                <div
                  style={{ width: `${cashShare}%` }}
                  className="bg-emerald-500 transition-all"
                />
                <div
                  style={{ width: `${onlineShare}%` }}
                  className="bg-indigo-600 transition-all"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-bold">
              <span className="text-emerald-700">
                Cash: {cashShare}% ({formatINR(summary.totalCash)})
              </span>
              <span className="text-indigo-700">
                Online / UPI: {onlineShare}% ({formatINR(summary.totalOnline)})
              </span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-3 text-sm font-extrabold text-slate-900">
              Revenue by Category
            </h3>
            {categoryTotals.length === 0 ? (
              <p className="text-xs text-slate-400">No active sales in period.</p>
            ) : (
              <div className="space-y-2.5">
                {categoryTotals.map((cat) => {
                  const pct =
                    summary.netRevenue > 0
                      ? Math.min(100, Math.round((cat.revenue / summary.netRevenue) * 100))
                      : 0;
                  return (
                    <div key={cat.category}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">
                          {cat.category}
                        </span>
                        <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                          {formatINR(cat.revenue)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-slate-800"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Top Selling Dishes */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Award className="h-4 w-4 text-amber-500" />
            Top Selling Dishes ({rangeLabel})
          </h2>
          {topDishes.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No dish sales recorded for this period.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Dish</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Qty Sold</th>
                    <th className="py-2 pl-3 text-right">Gross Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topDishes.map((dish) => (
                    <tr key={dish.name}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">
                        {dish.name}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        {dish.category}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700 tabular-nums">
                        {dish.qty}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono font-extrabold text-emerald-700 tabular-nums">
                        {formatINR(dish.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Live Preview of Excel Sheet 1: Order Details */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Excel Sheet 1 Preview — Order Details ({filtered.length} rows)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" /> Export .xlsx Now
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-white text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Items Breakdown</th>
                <th className="px-4 py-3 text-right">Total Bill (₹)</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3 text-right">Customer Paid (₹)</th>
                <th className="px-4 py-3 text-right">Change Returned (₹)</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No orders in this date range.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.orderNumber} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-800">
                      {formatItemsBreakdown(order.items)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {order.paymentMode === "CASH" ? "Cash" : "Online / UPI"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {formatINR(order.amountPaid)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatINR(order.changeReturned)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          order.status === "VOIDED"
                            ? "bg-rose-100 text-rose-700"
                            : order.status === "EDITED"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
