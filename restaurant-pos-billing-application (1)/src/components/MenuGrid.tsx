"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Pencil,
  Eye,
  EyeOff,
  Trash2,
  LayoutGrid,
  List,
  Settings2,
  Check,
  Sparkles,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { MENU_CATEGORIES, type MenuItem } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { AdminModal } from "./AdminModal";

export function MenuGrid() {
  const {
    menuItems,
    menuLoading,
    cart,
    addToCart,
    updateMenuItem,
    deleteMenuItem,
    pushToast,
  } = usePos();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [adminMode, setAdminMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fast keyboard shortcut: '/' focuses menu search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");
      if (e.key === "/" && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const cartQtyMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of cart) {
      map.set(c.menuItemId, c.quantity);
    }
    return map;
  }, [cart]);

  const categoriesWithCounts = useMemo(() => {
    const baseItems = adminMode
      ? menuItems
      : menuItems.filter((item) => !item.isHidden);
    const counts: Record<string, number> = { All: baseItems.length };
    for (const cat of MENU_CATEGORIES) counts[cat] = 0;
    for (const item of baseItems) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [menuItems, adminMode]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!adminMode && item.isHidden) return false;
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, adminMode, selectedCategory, searchQuery]);

  const handleToggleHidden = async (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    try {
      await updateMenuItem(item.id, { isHidden: !item.isHidden });
      pushToast({
        title: item.isHidden ? "Dish restored to POS" : "Dish hidden from POS",
        description: item.name,
        variant: "info",
      });
    } catch {
      pushToast({
        title: "Update failed",
        variant: "error",
      });
    }
  };

  const handleQuickDelete = async (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    if (!window.confirm(`Permanently delete "${item.name}" from the menu?`)) {
      return;
    }
    try {
      await deleteMenuItem(item.id);
    } catch {
      pushToast({
        title: "Delete failed",
        variant: "error",
      });
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    setEditingItem(item);
    setModalOpen(true);
  };

  return (
    <section className="flex h-full flex-col">
      {/* Top Controls Bar */}
      <div className="mb-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search dishes... (Press "/" to focus)'
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-sm font-medium text-slate-900 shadow-2xs transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700"
              >
                ESC
              </button>
            )}
          </div>

          {/* Grid / List Toggle */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Visual Grid View"
              aria-label="Visual Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "list"
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Compact List View"
              aria-label="Compact List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {/* Admin / Edit Mode Toggle */}
          <button
            type="button"
            onClick={() => setAdminMode((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-2xs transition ${
              adminMode
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <Settings2 className="h-4 w-4" />
            <span>{adminMode ? "Done Editing" : "Admin Menu Mode"}</span>
          </button>

          {/* Add Dish Button */}
          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-600 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Dish</span>
          </button>
        </div>

        {/* Admin Mode Context Banner */}
        {adminMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs text-indigo-900">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span>
                Admin Mode Active — Click Edit, Hide/Show, or Delete on any dish card. Hidden dishes are also displayed below.
              </span>
            </div>
            <Link
              href="/menu"
              className="font-bold text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
            >
              Open Full Catalog Page →
            </Link>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {["All", ...MENU_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    active
                      ? "bg-white/15 text-slate-100"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {categoriesWithCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Grid / List */}
      {menuLoading && menuItems.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-3"
            >
              <div className="h-24 rounded-xl bg-slate-200" />
              <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-1/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-bold text-slate-700">No dishes matched your filter</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search or add a new item to the menu.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add New Dish
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
          {visibleItems.map((item) => {
            const qty = cartQtyMap.get(item.id) ?? 0;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!adminMode && !item.isHidden) addToCart(item);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!adminMode && !item.isHidden) addToCart(item);
                  }
                }}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition select-none ${
                  item.isHidden
                    ? "border-dashed border-amber-300 opacity-70"
                    : qty > 0
                    ? "border-indigo-500 shadow-md ring-2 ring-indigo-500/20"
                    : "border-slate-200 shadow-2xs hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                } ${!adminMode ? "cursor-pointer active:scale-[0.98]" : ""}`}
              >
                {/* Dish Image Banner */}
                <div className="relative h-28 w-full overflow-hidden bg-slate-100 sm:h-30">
                  <img
                    src={item.imageUrl || "/images/burger.jpg"}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

                  {/* Veg / Non-Veg Badge */}
                  <span
                    title={item.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                    className="absolute top-2.5 left-2.5 flex h-5 w-5 items-center justify-center rounded-md bg-white/95 shadow-xs"
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                      }`}
                    />
                  </span>

                  {/* Active Cart Quantity Badge */}
                  {qty > 0 && (
                    <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 font-mono text-xs font-extrabold text-white shadow-md tabular-nums">
                      <Check className="h-3 w-3" />
                      {qty}
                    </span>
                  )}

                  {/* Hidden Indicator */}
                  {item.isHidden && (
                    <span className="absolute right-2.5 bottom-2 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white uppercase">
                      Hidden
                    </span>
                  )}

                  {/* Category Pill on Bottom Left */}
                  <span className="absolute bottom-2 left-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-xs">
                    {item.category}
                  </span>
                </div>

                {/* Dish Details */}
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3 className="line-clamp-1 text-sm font-bold text-slate-900">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                      {formatINR(item.price)}
                    </span>

                    {adminMode ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => openEditModal(e, item)}
                          title="Edit Dish"
                          className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleToggleHidden(e, item)}
                          title={item.isHidden ? "Show Dish" : "Hide Dish"}
                          className="rounded-lg bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                        >
                          {item.isHidden ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleQuickDelete(e, item)}
                          title="Delete Dish"
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition group-hover:bg-indigo-600 group-hover:text-white">
                        <Plus className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* High-Density List View for rapid counter scanning */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="divide-y divide-slate-100">
            {visibleItems.map((item) => {
              const qty = cartQtyMap.get(item.id) ?? 0;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!adminMode && !item.isHidden) addToCart(item);
                  }}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                    item.isHidden ? "bg-amber-50/40 opacity-70" : ""
                  } ${
                    !adminMode
                      ? "cursor-pointer hover:bg-indigo-50/40 active:bg-indigo-50"
                      : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.imageUrl || "/images/burger.jpg"}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                        />
                        <p className="truncate text-sm font-bold text-slate-900">
                          {item.name}
                        </p>
                        {qty > 0 && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                            x{qty}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {item.category}
                        {item.description ? ` • ${item.description}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                      {formatINR(item.price)}
                    </span>

                    {adminMode ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => openEditModal(e, item)}
                          className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleToggleHidden(e, item)}
                          className="rounded-lg bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                        >
                          {item.isHidden ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleQuickDelete(e, item)}
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                        <Plus className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => setModalOpen(false)}
      />
    </section>
  );
}
