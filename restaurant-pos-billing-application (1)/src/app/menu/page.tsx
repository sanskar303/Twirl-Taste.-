"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  UtensilsCrossed,
  ArrowLeft,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { MENU_CATEGORIES, type MenuItem } from "@/lib/types";
import { formatINR } from "@/lib/format";

export default function MenuCatalogPage() {
  const { menuItems, menuLoading, updateMenuItem, deleteMenuItem, pushToast } =
    usePos();

  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [showHiddenOnly, setShowHiddenOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (showHiddenOnly && !item.isHidden) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, category, query, showHiddenOnly]);

  const hiddenCount = menuItems.filter((m) => m.isHidden).length;

  const handleToggleVisibility = async (item: MenuItem) => {
    try {
      await updateMenuItem(item.id, { isHidden: !item.isHidden });
      pushToast({
        title: item.isHidden ? "Dish published to POS" : "Dish hidden from POS",
        description: item.name,
        variant: "info",
      });
    } catch {
      pushToast({ title: "Could not update visibility", variant: "error" });
    }
  };

  const handleDelete = async (item: MenuItem) => {
    if (
      !window.confirm(
        `Delete "${item.name}" permanently from the menu catalog?`
      )
    ) {
      return;
    }
    try {
      await deleteMenuItem(item.id);
    } catch {
      pushToast({ title: "Delete failed", variant: "error" });
    }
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
            <UtensilsCrossed className="h-6 w-6 text-indigo-600" />
            Menu & Dish Management
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create, edit, hide, or permanently delete menu items stored in PostgreSQL and synced to counter terminals.
          </p>
        </div>

        <Link
          href="/menu/new"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Create New Dish
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {["All", ...MENU_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                category === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowHiddenOnly((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              showHiddenOnly
                ? "border-amber-400 bg-amber-50 text-amber-900"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            Hidden ({hiddenCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu items..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Menu Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Dish</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Dietary</th>
                <th className="px-4 py-3.5 text-right">Price (₹)</th>
                <th className="px-4 py-3.5 text-center">POS Visibility</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menuLoading && menuItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading menu catalog...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No menu items matched your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className={`transition hover:bg-slate-50/70 ${
                      item.isHidden ? "bg-amber-50/30" : ""
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl || "/images/burger.jpg"}
                          alt={item.name}
                          className="h-11 w-11 shrink-0 rounded-xl object-cover"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          {item.description && (
                            <p className="max-w-md truncate text-xs text-slate-500">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.isVeg
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            item.isVeg ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                        />
                        {item.isVeg ? "Veg" : "Non-Veg"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                      {formatINR(item.price)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(item)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                          item.isHidden
                            ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                            : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        }`}
                      >
                        {item.isHidden ? (
                          <>
                            <EyeOff className="h-3 w-3" /> Hidden
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" /> Visible
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/menu/${item.id}/edit`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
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
