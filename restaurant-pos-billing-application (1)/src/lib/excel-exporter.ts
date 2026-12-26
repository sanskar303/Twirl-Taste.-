import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import type { DateRangePreset, Order } from "./types";
import {
  filterOrdersByDateRange,
  formatDateTime,
  formatItemsBreakdown,
  getDateRangeBounds,
  roundMoney,
  summarizeOrders,
} from "./format";

export interface ExportSalesOptions {
  orders: Order[];
  preset: DateRangePreset;
  customStart?: string;
  customEnd?: string;
  storeName?: string;
}

export function exportSalesReportToExcel(options: ExportSalesOptions): {
  filename: string;
  rowCount: number;
} {
  const {
    orders,
    preset,
    customStart,
    customEnd,
    storeName = "CafeFlow POS Counter",
  } = options;

  const filtered = filterOrdersByDateRange(orders, preset, customStart, customEnd);
  const { label } = getDateRangeBounds(preset, customStart, customEnd);
  const summary = summarizeOrders(filtered);

  // --- SHEET 1: ORDER DETAILS ---
  const detailRows: Record<string, string | number>[] = filtered.map((order) => ({
    "Order ID": order.orderNumber,
    "Date & Time": formatDateTime(order.createdAt),
    "Items Breakdown": formatItemsBreakdown(order.items),
    "Subtotal (₹)": roundMoney(order.subtotal),
    "Discount (₹)": roundMoney(order.discountAmount),
    "Tax (₹)": roundMoney(order.taxAmount),
    "Total Bill (₹)": roundMoney(order.totalAmount),
    "Payment Method": order.paymentMode === "CASH" ? "Cash" : "Online / UPI",
    "Customer Paid (₹)": roundMoney(order.amountPaid),
    "Change Returned (₹)": roundMoney(order.changeReturned),
    Status: order.status,
    Cashier: order.cashierName || "Counter Staff",
  }));

  const wsDetails = XLSX.utils.json_to_sheet(detailRows, {
    header: [
      "Order ID",
      "Date & Time",
      "Items Breakdown",
      "Subtotal (₹)",
      "Discount (₹)",
      "Tax (₹)",
      "Total Bill (₹)",
      "Payment Method",
      "Customer Paid (₹)",
      "Change Returned (₹)",
      "Status",
      "Cashier",
    ],
  });

  // Append clean summary footer at bottom of Sheet 1 as well
  const startRow = detailRows.length + 3;
  XLSX.utils.sheet_add_aoa(
    wsDetails,
    [
      ["SUMMARY METRICS (" + label + ")", ""],
      ["Total Orders Count (Active)", summary.activeOrdersCount],
      ["Voided / Cancelled Orders", summary.voidedOrdersCount],
      ["Total Cash Collected (₹)", summary.totalCash],
      ["Total Online / UPI Collected (₹)", summary.totalOnline],
      ["Net Total Revenue (₹)", summary.netRevenue],
    ],
    { origin: `A${startRow}` }
  );

  // Set generous, crisp column widths
  wsDetails["!cols"] = [
    { wch: 19 }, // Order ID
    { wch: 22 }, // Date & Time
    { wch: 44 }, // Items Breakdown
    { wch: 14 }, // Subtotal
    { wch: 14 }, // Discount
    { wch: 12 }, // Tax
    { wch: 15 }, // Total Bill
    { wch: 16 }, // Payment Method
    { wch: 18 }, // Customer Paid
    { wch: 20 }, // Change Returned
    { wch: 13 }, // Status
    { wch: 18 }, // Cashier
  ];

  // --- SHEET 2: FINANCIAL SUMMARY & TOP ITEMS ---
  const itemAgg = new Map<
    string,
    { name: string; category: string; qty: number; revenue: number }
  >();
  for (const order of filtered) {
    if (order.status === "VOIDED") continue;
    for (const item of order.items) {
      const key = `${item.name}__${item.category}`;
      const existing = itemAgg.get(key) ?? {
        name: item.name,
        category: item.category,
        qty: 0,
        revenue: 0,
      };
      existing.qty += item.quantity;
      existing.revenue = roundMoney(existing.revenue + item.lineTotal);
      itemAgg.set(key, existing);
    }
  }
  const topItems = Array.from(itemAgg.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  const summaryAoa: (string | number)[][] = [
    [`${storeName} — Sales Summary Report`],
    ["Report Period", label],
    ["Generated At", formatDateTime(new Date())],
    [],
    ["KPI Metric", "Value"],
    ["Total Orders Count (All)", summary.totalOrdersCount],
    ["Completed / Edited Orders", summary.activeOrdersCount],
    ["Voided / Cancelled Orders", summary.voidedOrdersCount],
    ["Cash Orders Count", summary.cashOrdersCount],
    ["Online / UPI Orders Count", summary.onlineOrdersCount],
    ["Total Cash Collected (₹)", summary.totalCash],
    ["Total Online / UPI Collected (₹)", summary.totalOnline],
    ["Total Tax Collected (₹)", summary.totalTax],
    ["Total Discounts Given (₹)", summary.totalDiscount],
    ["Net Total Revenue (₹)", summary.netRevenue],
    ["Average Order Value (₹)", summary.avgOrderValue],
    [],
    ["Top Selling Dishes Breakdown", "", "", ""],
    ["Dish Name", "Category", "Quantity Sold", "Gross Revenue (₹)"],
    ...topItems.map((it) => [it.name, it.category, it.qty, it.revenue]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  wsSummary["!cols"] = [
    { wch: 32 },
    { wch: 22 },
    { wch: 16 },
    { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsDetails, "Order Details");
  XLSX.utils.book_append_sheet(wb, wsSummary, "Sales Summary");

  const excelBuffer = XLSX.write(wb, {
    bookType: "xlsx",
    type: "array",
  });

  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
  });

  const safeDate = new Date().toISOString().slice(0, 10);
  const safeLabel = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const filename = `CafeFlow-Sales-${safeLabel}-${safeDate}.xlsx`;

  saveAs(blob, filename);
  return { filename, rowCount: filtered.length };
}
