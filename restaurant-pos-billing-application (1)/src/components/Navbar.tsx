"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coffee,
  LayoutGrid,
  UtensilsCrossed,
  ClipboardList,
  BarChart3,
  FileSpreadsheet,
  Wifi,
  WifiOff,
  LogIn,
  LogOut,
  UserCheck,
  RefreshCw,
  Menu as MenuIcon,
  X,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { ExcelExporterModal } from "./ExcelExporterModal";

const NAV_ITEMS = [
  { href: "/", label: "Counter POS", icon: LayoutGrid },
  { href: "/menu", label: "Menu Catalog", icon: UtensilsCrossed },
  { href: "/orders", label: "Order History", icon: ClipboardList },
  { href: "/reports", label: "Sales Reports", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, isOnline, pendingSyncCount, syncPendingOrders, logout } = usePos();
  const [excelOpen, setExcelOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white shadow-sm">
        <div className="mx-auto flex h-15 max-w-[1680px] items-center justify-between gap-3 px-3 sm:px-5">
          {/* Brand + Nav */}
          <div className="flex items-center gap-4 lg:gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-inner">
                <Coffee className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tracking-tight text-white sm:text-base">
                  CafeFlow <span className="text-indigo-400">POS</span>
                </span>
                <span className="hidden text-[10px] font-medium tracking-wider text-slate-400 uppercase sm:block">
                  Counter Billing Terminal
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition lg:text-sm ${
                      active
                        ? "bg-slate-800 text-white ring-1 ring-slate-700"
                        : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? "text-indigo-400" : "text-slate-400"}`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Status + Excel Export + Auth */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Offline-first Sync Pill */}
            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold lg:flex ${
                isOnline
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
              }`}
              title={
                isOnline
                  ? "Connected to PostgreSQL + LocalStorage offline backup active"
                  : "Offline mode — billing continues via LocalStorage"
              }
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>{isOnline ? "Synced" : "Offline Mode"}</span>
              {pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={() => syncPendingOrders()}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-400/30"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  {pendingSyncCount}
                </button>
              )}
            </div>

            {/* Prominent Download Sales Report (Excel) Button */}
            <button
              type="button"
              onClick={() => setExcelOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="hidden sm:inline">Excel Report</span>
            </button>

            {/* Staff Auth Pill */}
            {user ? (
              <div className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 pl-2.5 pr-1.5 py-1 sm:flex">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-white">{user.name}</p>
                  <p className="text-[10px] text-slate-400 capitalize">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign out"
                  className="ml-1 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-indigo-500 hover:bg-slate-700"
              >
                <LogIn className="h-3.5 w-3.5 text-indigo-400" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <MenuIcon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      active
                        ? "bg-slate-800 text-white"
                        : "text-slate-300 hover:bg-slate-800/60"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-indigo-400" />
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-2.5">
                {user ? (
                  <>
                    <div className="text-xs text-slate-300">
                      Signed in as <strong>{user.name}</strong> ({user.role})
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-rose-300"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    <LogIn className="h-4 w-4" /> Staff Sign In / Switch Cashier
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <ExcelExporterModal open={excelOpen} onClose={() => setExcelOpen(false)} />
    </>
  );
}
