"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  FileSpreadsheet,
  X,
  Banknote,
  Smartphone,
  ReceiptText,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import type { DateRangePreset } from "@/lib/types";
import {
  filterOrdersByDateRange,
  formatINR,
  summarizeOrders,
} from "@/lib/format";
import { exportSalesReportToExcel } from "@/lib/excel-exporter";

interface ExcelExporterModalProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS: Array<{ id: DateRangePreset; label: string }> = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week (7d)" },
  { id: "all", label: "All Records" },
  { id: "custom", label: "Custom Range" },
];

export function ExcelExporterModal({ open, onClose }: ExcelExporterModalProps) {
  const { orders, pushToast } = usePos();
  const [preset, setPreset] = useState<DateRangePreset>("today");
  const todayStr = new Date().toISOString().slice(0, 10);
  const [customStart, setCustomStart] = useState<string>(todayStr);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);

  const filteredOrders = useMemo(
    () => filterOrdersByDateRange(orders, preset, customStart, customEnd),
    [orders, preset, customStart, customEnd]
  );

  const summary = useMemo(() => summarizeOrders(filteredOrders), [filteredOrders]);

  if (!open) return null;

  const handleDownload = () => {
    const result = exportSalesReportToExcel({
      orders,
      preset,
      customStart,
      customEnd,
    });
    pushToast({
      title: "Excel Sales Report Downloaded",
      description: `${result.filename} (${result.rowCount} order${result.rowCount === 1 ? "" : "s"} exported)`,
      variant: "success",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Download Sales Report (Excel)</h2>
              <p className="text-xs text-slate-300">
                Generates multi-sheet .xlsx workbook (Order Details + Financial Summary)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Select Date Range
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    preset === p.id
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {preset === "custom" && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Calendar className="h-3.5 w-3.5" /> Start Date
                </label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Calendar className="h-3.5 w-3.5" /> End Date
                </label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Live Summary Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Workbook Preview
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 tabular-nums">
                {summary.totalOrdersCount} order{summary.totalOrdersCount === 1 ? "" : "s"} matched
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                  Cash Collected
                </div>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {formatINR(summary.totalCash)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
                  Online / UPI
                </div>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {formatINR(summary.totalOnline)}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <ReceiptText className="h-3.5 w-3.5" />
                  Net Revenue
                </div>
                <p className="mt-1 font-mono text-base font-bold text-emerald-900 tabular-nums">
                  {formatINR(summary.netRevenue)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              Includes <strong>Sheet 1: Order Details</strong> (Order ID, Date & Time, Items Breakdown, Total Bill, Payment Method, Paid, Change Returned, Status) and <strong>Sheet 2: Sales Summary</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            Download .xlsx Report
          </button>
        </div>
      </div>
    </div>
  );
}
