"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  AlertTriangle,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { MENU_CATEGORIES, type MenuItem } from "@/lib/types";
import { formatINR } from "@/lib/format";

const PRESET_IMAGES = [
  { label: "Burger / Fries", url: "/images/burger.jpg" },
  { label: "Wood-Fired Pizza", url: "/images/pizza.jpg" },
  { label: "Cafe Drinks", url: "/images/coffee.jpg" },
  { label: "Indian Main", url: "/images/biryani.jpg" },
  { label: "Club Sandwich", url: "/images/sandwich.jpg" },
  { label: "Dessert / Brownie", url: "/images/dessert.jpg" },
];

export default function EditMenuItemPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { menuItems, updateMenuItem, deleteMenuItem, pushToast } = usePos();

  const itemId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("Fast Food");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/burger.jpg");
  const [isVeg, setIsVeg] = useState(true);
  const [isHidden, setIsHidden] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hydrate = (item: MenuItem) => {
      setName(item.name);
      setCategory(item.category);
      setPrice(String(item.price));
      setDescription(item.description || "");
      setImageUrl(item.imageUrl || "/images/burger.jpg");
      setIsVeg(item.isVeg);
      setIsHidden(item.isHidden);
      setLoading(false);
    };

    const existing = menuItems.find((m) => m.id === itemId);
    if (existing) {
      hydrate(existing);
      return;
    }

    fetch(`/api/menu/${itemId}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (data.item) hydrate(data.item);
        else setNotFound(true);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [itemId, menuItems]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numPrice = parseFloat(price);
    if (!name.trim()) {
      setError("Dish name is required.");
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError("Enter a valid price greater than ₹0.");
      return;
    }

    setSaving(true);
    try {
      await updateMenuItem(itemId, {
        name: name.trim(),
        category,
        price: numPrice,
        description: description.trim(),
        imageUrl,
        isVeg,
        isHidden,
      });
      pushToast({
        title: "Menu item updated",
        description: `${name.trim()} updated to ${formatINR(numPrice)}.`,
        variant: "success",
      });
      router.push("/menu");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${name}" from the menu catalog?`)) {
      return;
    }
    setDeleting(true);
    try {
      await deleteMenuItem(itemId);
      router.push("/menu");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        Loading dish details...
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-extrabold text-slate-900">Dish Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">
          This menu item may have been deleted.
        </p>
        <Link
          href="/menu"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Menu Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6">
        <Link
          href="/menu"
          className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Menu Catalog
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Edit Menu Dish
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Modify pricing, category, or visibility — updates reflect instantly on the Counter POS terminal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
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
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-700">
                Dish Thumbnail Photo
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setImageUrl(preset.url)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                      imageUrl === preset.url
                        ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/20"
                        : "border-slate-200 bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <span className="truncate text-xs font-bold text-slate-700">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                <span className="mr-1 text-xs font-bold text-slate-600">
                  Dietary:
                </span>
                <button
                  type="button"
                  onClick={() => setIsVeg(true)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                    isVeg
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => setIsVeg(false)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                    !isVeg
                      ? "bg-rose-600 text-white"
                      : "border border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  Non-Veg
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsHidden((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-bold ${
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

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <Link
                href="/menu"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>

          {/* Danger Zone Delete Section */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h2 className="text-sm font-extrabold text-rose-900">
                  Delete This Menu Dish
                </h2>
                <p className="mt-0.5 text-xs text-rose-700">
                  Permanently removes this item from PostgreSQL. Historical orders containing this dish keep their saved snapshot intact.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Deleting..." : "Delete Permanently"}
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-100/70 p-5">
            <p className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Live POS Card Preview
            </p>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative h-36 w-full overflow-hidden bg-slate-200">
                <img
                  src={imageUrl}
                  alt={name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-3 left-3 flex h-5 w-5 items-center justify-center rounded-md bg-white/95 shadow-xs">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isVeg ? "bg-emerald-600" : "bg-rose-600"
                    }`}
                  />
                </span>
                <span className="absolute bottom-2.5 left-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {category}
                </span>
              </div>
              <div className="p-4">
                <h3 className="text-base font-bold text-slate-900">{name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {description}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums">
                    {formatINR(parseFloat(price) || 0)}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <Plus className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
