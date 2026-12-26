"use client";

import { useEffect, useState } from "react";
import { X, Trash2, Save, PlusCircle, Eye, EyeOff } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { MENU_CATEGORIES, type MenuItem } from "@/lib/types";

const PRESET_IMAGES = [
  { label: "Burger / Fries", url: "/images/burger.jpg" },
  { label: "Wood-Fired Pizza", url: "/images/pizza.jpg" },
  { label: "Cafe Drinks", url: "/images/coffee.jpg" },
  { label: "Indian Main", url: "/images/biryani.jpg" },
  { label: "Club Sandwich", url: "/images/sandwich.jpg" },
  { label: "Dessert / Brownie", url: "/images/dessert.jpg" },
];

interface AdminModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
}

export function AdminModal({ open, editingItem, onClose }: AdminModalProps) {
  const { createMenuItem, updateMenuItem, deleteMenuItem, pushToast } = usePos();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("Fast Food");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/burger.jpg");
  const [isVeg, setIsVeg] = useState(true);
  const [isHidden, setIsHidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPrice(String(editingItem.price));
      setDescription(editingItem.description || "");
      setImageUrl(editingItem.imageUrl || "/images/burger.jpg");
      setIsVeg(editingItem.isVeg);
      setIsHidden(editingItem.isHidden);
    } else {
      setName("");
      setCategory("Fast Food");
      setPrice("");
      setDescription("");
      setImageUrl("/images/burger.jpg");
      setIsVeg(true);
      setIsHidden(false);
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numPrice = parseFloat(price);
    if (!name.trim()) {
      setError("Please enter a dish name.");
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError("Please enter a valid price greater than ₹0.");
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateMenuItem(editingItem.id, {
          name: name.trim(),
          category,
          price: numPrice,
          description: description.trim(),
          imageUrl,
          isVeg,
          isHidden,
        });
        pushToast({
          title: "Dish updated",
          description: `${name.trim()} saved at ₹${numPrice}.`,
          variant: "success",
        });
      } else {
        await createMenuItem({
          name: name.trim(),
          category,
          price: numPrice,
          description: description.trim(),
          imageUrl,
          isVeg,
          isHidden,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save dish");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      await deleteMenuItem(editingItem.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete dish");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div>
            <h2 className="text-base font-bold">
              {editingItem ? "Edit Menu Dish" : "Add New Dish to Menu"}
            </h2>
            <p className="text-xs text-slate-400">
              Changes sync immediately to PostgreSQL and counter local cache
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Dish Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Smoked Paneer Tikka Wrap"
              required
              autoFocus
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {MENU_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Price (₹) *
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="149"
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Short Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional subtitle shown on menu card"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Dish Thumbnail Photo
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`flex items-center gap-2 rounded-xl border p-1.5 text-left transition ${
                    imageUrl === preset.url
                      ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/20"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                  <span className="truncate text-[11px] font-semibold text-slate-700">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsVeg(true)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  isVeg
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-300 bg-white text-slate-600"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                Veg
              </button>
              <button
                type="button"
                onClick={() => setIsVeg(false)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  !isVeg
                    ? "bg-rose-600 text-white"
                    : "border border-slate-300 bg-white text-slate-600"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                Non-Veg
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsHidden((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isHidden
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {isHidden ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Hidden from POS
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Visible on POS
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
            {editingItem ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Dish
                </button>
              )
            ) : (
              <span className="text-xs text-slate-400">Fields with * are required</span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {editingItem ? (
                  <>
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-4 w-4" />
                    {saving ? "Adding..." : "Add Dish"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
