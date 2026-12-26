"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  X,
  Search,
  Banknote,
  Smartphone,
  Pencil,
  ExternalLink,
  Clock,
  CloudOff,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { Order } from "@/lib/types";
import {
  formatDateTime,
  formatINR,
  formatItemsBreakdown,
  summarizeOrders,
} from "@/lib/format";
import { OrderEditModal } from "./OrderEditModal";

interface OrderHistoryDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function OrderHistoryDrawer({ open, onClose }: OrderHistoryDrawerProps) {
  const { orders } = usePos();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.cashierName.toLowerCase().includes(q) ||
        formatItemsBreakdown(order.items).toLowerCase().includes(q)
      );
    });
  }, [orders, query, statusFilter]);

  const summary = useMemo(() => summarizeOrders(filtered), [filtered]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-xs">
        <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
            <div>
              <h2 className="text-base font-extrabold">Recent Orders & History</h2>
              <p className="text-xs text-slate-400">
                Inspect receipts, correct billing mistakes, or void orders
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/orders"
                onClick={onClose}
                className="flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-indigo-300 hover:bg-slate-700"
              >
                Full Page <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Mini KPI Strip */}
          <div className="grid grid-cols-3 gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Orders
              </span>
              <p className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                {summary.activeOrdersCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Cash / UPI
              </span>
              <p className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                {formatINR(summary.totalCash)} / {formatINR(summary.totalOnline)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
              <span className="text-[10px] font-bold text-emerald-700 uppercase">
                Net Sales
              </span>
              <p className="font-mono text-base font-extrabold text-emerald-900 tabular-nums">
                {formatINR(summary.netRevenue)}
              </p>
            </div>
          </div>

          {/* Search + Status Filter */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order ID, dish, or cashier..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex gap-1">
              {["ALL", "COMPLETED", "EDITED", "VOIDED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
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

          {/* Orders List */}
          <div className="flex-1 overflow-y-auto px-5 py-3">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">
                No matching orders found.
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((order) => (
                  <div
                    key={order.orderNumber}
                    className={`rounded-2xl border p-4 transition ${
                      order.status === "VOIDED"
                        ? "border-rose-200 bg-rose-50/40 opacity-80"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-sm font-extrabold text-slate-900">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                              order.status === "VOIDED"
                                ? "bg-rose-100 text-rose-700"
                                : order.status === "EDITED"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {order.status}
                          </span>
                          {order.pendingSync && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <CloudOff className="h-3 w-3" /> Local
                            </span>
                          )}
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" />
                          {formatDateTime(order.createdAt)} • {order.cashierName}
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className={`font-mono text-base font-black tabular-nums ${
                            order.status === "VOIDED"
                              ? "text-rose-500 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {formatINR(order.totalAmount)}
                        </p>
                        <span
                          className={`mt-0.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            order.paymentMode === "CASH"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {order.paymentMode === "CASH" ? (
                            <Banknote className="h-3 w-3" />
                          ) : (
                            <Smartphone className="h-3 w-3" />
                          )}
                          {order.paymentMode === "CASH" ? "Cash" : "Online / UPI"}
                        </span>
                      </div>
                    </div>

                    {/* Items Summary */}
                    <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                      {formatItemsBreakdown(order.items)}
                    </p>

                    {/* Paid / Change + Edit Actions */}
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500 tabular-nums">
                        <span>Paid: {formatINR(order.amountPaid)}</span>
                        <span>Change: {formatINR(order.changeReturned)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingOrder(order)}
                        className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Pencil className="h-3 w-3" /> Edit / Void
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <OrderEditModal
        order={editingOrder}
        onClose={() => setEditingOrder(null)}
      />
    </>
  );
}
