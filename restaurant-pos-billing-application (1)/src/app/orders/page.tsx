"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Search,
  Banknote,
  Smartphone,
  Pencil,
  Trash2,
  Ban,
  FileSpreadsheet,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  History,
  ShieldAlert,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { DateRangePreset, Order } from "@/lib/types";
import {
  filterOrdersByDateRange,
  formatDateTime,
  formatINR,
  formatItemsBreakdown,
  summarizeOrders,
} from "@/lib/format";
import { exportSalesReportToExcel } from "@/lib/excel-exporter";

const DATE_PRESETS: Array<{ id: DateRangePreset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom Range" },
];

export default function OrdersHistoryPage() {
  const { orders, ordersLoading, voidOrder, deleteOrder, pushToast } = usePos();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [datePreset, setDatePreset] = useState<DateRangePreset>("all");
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "CASH" | "ONLINE">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const dateFiltered = useMemo(
    () => filterOrdersByDateRange(orders, datePreset, customStart, customEnd),
    [orders, datePreset, customStart, customEnd]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dateFiltered.filter((order) => {
      if (paymentFilter !== "ALL" && order.paymentMode !== paymentFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.cashierName.toLowerCase().includes(q) ||
        order.notes.toLowerCase().includes(q) ||
        formatItemsBreakdown(order.items).toLowerCase().includes(q)
      );
    });
  }, [dateFiltered, paymentFilter, statusFilter, query]);

  const summary = useMemo(() => summarizeOrders(filtered), [filtered]);

  const handleQuickVoid = async (order: Order) => {
    const reason = window.prompt(
      `AUDIT ALERT: Enter reason for voiding Order ${order.orderNumber}:`,
      "Customer cancelled / billing error"
    );
    if (reason === null) return;
    try {
      await voidOrder(order.id, reason || "Voided by cashier");
    } catch {
      pushToast({ title: "Failed to void order", variant: "error" });
    }
  };

  const handleQuickDelete = async (order: Order) => {
    if (
      !window.confirm(
        `CRITICAL AUDIT ALERT: Permanently delete Order ${order.orderNumber} (${formatINR(order.totalAmount)})? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await deleteOrder(order.id);
    } catch {
      pushToast({ title: "Failed to delete order", variant: "error" });
    }
  };

  const handleExportExcel = () => {
    const result = exportSalesReportToExcel({
      orders: filtered,
      preset: "all",
    });
    pushToast({
      title: "Excel Report Generated",
      description: `Exported ${result.rowCount} order(s) to ${result.filename}`,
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
            <ClipboardList className="h-6 w-6 text-indigo-600" />
            Order History & Data Correction
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Inspect full order logs, edit cashier mistakes, void transactions with audit reasons, or export to Excel.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Download Filtered Excel (.xlsx)
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase">Total Orders</p>
          <p className="mt-1 font-mono text-2xl font-black text-slate-900 tabular-nums">
            {summary.activeOrdersCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {summary.voidedOrdersCount} voided excluded
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase">Cash Collected</p>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-700 tabular-nums">
            {formatINR(summary.totalCash)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {summary.cashOrdersCount} cash bills
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase">Online / UPI</p>
          <p className="mt-1 font-mono text-2xl font-black text-indigo-700 tabular-nums">
            {formatINR(summary.totalOnline)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {summary.onlineOrdersCount} digital bills
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-2xs">
          <p className="text-xs font-bold text-emerald-800 uppercase">Net Revenue</p>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-950 tabular-nums">
            {formatINR(summary.netRevenue)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-700">
            Avg ticket {formatINR(summary.avgOrderValue)}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mb-5 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  datePreset === p.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order ID, dish, cashier..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              From:
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              To:
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Payment:
            </span>
            {(["ALL", "CASH", "ONLINE"] as const).map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setPaymentFilter(pm)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  paymentFilter === pm
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {pm === "ALL" ? "All" : pm === "CASH" ? "Cash" : "Online / UPI"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Status:
            </span>
            {["ALL", "COMPLETED", "EDITED", "VOIDED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL" ? "All" : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">Order ID & Time</th>
                <th className="px-4 py-3.5">Items Breakdown</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5 text-right">Total (₹)</th>
                <th className="px-4 py-3.5 text-right">Paid / Change</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ordersLoading && orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading order logs...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No orders matched the selected date range or filters.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const isExpanded = expandedId === order.id;
                  return (
                    <tr
                      key={order.orderNumber}
                      className={`transition hover:bg-slate-50/70 ${
                        order.status === "VOIDED" ? "bg-rose-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-mono text-xs font-extrabold text-slate-900">
                          {order.orderNumber}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(order.createdAt)}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                          Cashier: {order.cashierName}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 align-top">
                        <p className="text-xs font-medium text-slate-800">
                          {formatItemsBreakdown(order.items)}
                        </p>
                        {order.notes && (
                          <p className="mt-1 text-[11px] text-slate-500 italic">
                            Note: {order.notes}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : order.id)
                          }
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          <History className="h-3 w-3" />
                          Audit Trail ({order.auditLog?.length ?? 0})
                          {isExpanded ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                        {isExpanded && (
                          <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                            {(order.auditLog ?? []).map((entry, idx) => (
                              <div key={idx} className="text-[11px] text-slate-600">
                                <span className="font-bold text-slate-800">
                                  [{entry.action}]
                                </span>{" "}
                                {entry.note} —{" "}
                                <span className="text-slate-400">
                                  {entry.actor}, {formatDateTime(entry.timestamp)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                            order.paymentMode === "CASH"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {order.paymentMode === "CASH" ? (
                            <Banknote className="h-3.5 w-3.5" />
                          ) : (
                            <Smartphone className="h-3.5 w-3.5" />
                          )}
                          {order.paymentMode === "CASH" ? "Cash" : "Online / UPI"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <p
                          className={`font-mono text-sm font-black tabular-nums ${
                            order.status === "VOIDED"
                              ? "text-rose-500 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {formatINR(order.totalAmount)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                          Tax {formatINR(order.taxAmount)}
                          {order.discountAmount > 0
                            ? ` • Disc -${formatINR(order.discountAmount)}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right align-top font-mono text-xs tabular-nums">
                        <p className="font-bold text-slate-800">
                          Paid {formatINR(order.amountPaid)}
                        </p>
                        <p className="text-emerald-700">
                          Chg {formatINR(order.changeReturned)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-center align-top">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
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
                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/orders/${order.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Link>
                          {order.status !== "VOIDED" && (
                            <button
                              type="button"
                              onClick={() => handleQuickVoid(order)}
                              title="Void Order"
                              className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleQuickDelete(order)}
                            title="Delete Order Permanently"
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Policy Notice */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
        <span>
          <strong>Cashier Audit Safeguard:</strong> Every order correction or void records a timestamped entry in the Audit Trail and excludes voided bills from Net Revenue calculations.
        </span>
      </div>
    </div>
  );
}
