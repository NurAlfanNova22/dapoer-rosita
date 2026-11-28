"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { formatRupiah } from "@/lib/whatsapp";
import type { Category, MenuItem } from "@/types/menu";

interface MenuFormModalProps {
  open: boolean;
  editingMenu: MenuItem | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (item: MenuItem, isNew: boolean) => void;
}

export default function MenuFormModal({
  open,
  editingMenu,
  categories,
  onClose,
  onSaved,
}: MenuFormModalProps) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [variantLabel, setVariantLabel] = useState("");
  const [variants, setVariants] = useState<string[]>([]);
  const [variantInput, setVariantInput] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingMenu) {
      setName(editingMenu.name);
      setCategoryId(editingMenu.categoryId);
      setPrice(String(editingMenu.price));
      setDescription(editingMenu.description);
      setImageUrl(editingMenu.imageUrl);
      setVariantLabel(editingMenu.variantLabel);
      setVariants([...editingMenu.variants]);
      setIsAvailable(editingMenu.isAvailable);
      setIsFeatured(editingMenu.isFeatured);
    } else {
      setName("");
      setCategoryId(categories[0]?.id || "");
      setPrice("");
      setDescription("");
      setImageUrl(null);
      setVariantLabel("");
      setVariants([]);
      setIsAvailable(true);
      setIsFeatured(false);
    }
    setVariantInput("");
    setError("");
  }, [open, editingMenu, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddVariant = () => {
    const cleaned = variantInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cleaned.length === 0) return;

    setVariants((prev) => {
      const next = [...prev];
      for (const item of cleaned) {
        if (!next.some((v) => v.toLowerCase() === item.toLowerCase())) {
          next.push(item);
        }
      }
      return next;
    });
    setVariantInput("");
  };

  const handleRemoveVariant = (target: string) => {
    setVariants((prev) => prev.filter((v) => v !== target));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        setError(data.error || "Gagal mengunggah foto.");
      } else {
        setImageUrl(data.imageUrl);
      }
    } catch {
      setError("Gagal menghubungi server saat upload foto.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const numericPrice = Number(price);
    if (!name.trim()) {
      setError("Nama menu wajib diisi.");
      return;
    }
    if (!categoryId) {
      setError("Pilih kategori menu.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Harga harus berupa angka valid.");
      return;
    }

    // Include any un-added text sitting in variantInput
    const finalVariants = [...variants];
    if (variantInput.trim()) {
      for (const part of variantInput.split(",").map((s) => s.trim()).filter(Boolean)) {
        if (!finalVariants.some((v) => v.toLowerCase() === part.toLowerCase())) {
          finalVariants.push(part);
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        categoryId,
        price: Math.round(numericPrice),
        description: description.trim(),
        imageUrl,
        variantLabel: variantLabel.trim() || (finalVariants.length > 0 ? "Pilihan" : ""),
        variants: finalVariants,
        isAvailable,
        isFeatured,
      };

      const url = editingMenu
        ? `/api/admin/menus/${editingMenu.id}`
        : "/api/admin/menus";
      const method = editingMenu ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { item?: MenuItem; error?: string };
      if (!res.ok || !data.item) {
        setError(data.error || "Gagal menyimpan menu.");
        setSaving(false);
        return;
      }

      onSaved(data.item, !editingMenu);
      onClose();
    } catch {
      setError("Terjadi kesalahan saat menyimpan menu.");
    } finally {
      setSaving(false);
    }
  };

  const parsedPrice = Number(price);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 id="menu-form-title" className="font-display text-lg font-extrabold text-[#1C1412]">
            {editingMenu ? "Edit Menu" : "Tambah Menu Baru"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="menu-item-form" onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Upload Foto */}
          <div>
            <p className="mb-2 text-sm font-semibold text-[#1C1412]">
              Foto Menu <span className="font-normal text-stone-500">(opsional, JPG/PNG/WebP)</span>
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            {imageUrl ? (
              <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3">
                <img
                  src={imageUrl}
                  alt={name || "Preview foto menu"}
                  className="h-24 w-24 shrink-0 rounded-xl border border-stone-200 object-cover"
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>{uploading ? "Mengunggah..." : "Ganti Foto"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center transition hover:border-red-400 hover:bg-red-50/40"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-red-700" />
                    <span className="text-sm font-semibold text-stone-700">
                      Mengunggah foto...
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-7 w-7 text-stone-400" />
                    <span className="text-sm font-semibold text-[#1C1412]">
                      Klik untuk pilih foto dari HP / komputer
                    </span>
                    <span className="text-xs text-stone-500">
                      Mendukung JPG, PNG, WebP (maks. 10 MB)
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="menu-name"
                className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
              >
                Nama Menu <span className="text-red-600">*</span>
              </label>
              <input
                id="menu-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Paket Paha Bakar"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="menu-category"
                className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
              >
                Kategori <span className="text-red-600">*</span>
              </label>
              <select
                id="menu-category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="menu-price"
                className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
              >
                Harga (Rp) <span className="text-red-600">*</span>
              </label>
              <input
                id="menu-price"
                type="number"
                min={0}
                step={500}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="17000"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
              {price && Number.isFinite(parsedPrice) && parsedPrice >= 0 && (
                <p className="mt-1 text-xs font-medium text-stone-500">
                  Tampil: {formatRupiah(parsedPrice)}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="menu-desc"
              className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
            >
              Deskripsi / Isi Menu
            </label>
            <textarea
              id="menu-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Nasi, paha atas/bawah, tempe, sambal lalapan + es teh"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
            />
          </div>

          {/* Variants Editor */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
            <p className="text-sm font-semibold text-[#1C1412]">
              Pilihan Varian <span className="font-normal text-stone-500">(opsional)</span>
            </p>
            <p className="mt-0.5 text-xs text-stone-500">
              Kosongkan jika menu tidak punya pilihan. Contoh: Paha Atas / Paha Bawah, atau Bakar / Goreng.
            </p>

            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                value={variantLabel}
                onChange={(e) => setVariantLabel(e.target.value)}
                placeholder="Judul pilihan (misal: Pilihan Bagian, Olahan, Suhu)"
                aria-label="Judul pilihan varian"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-[#1C1412] focus:border-red-700 focus:outline-none"
              />

              <div className="flex gap-2">
                <input
                  type="text"
                  value={variantInput}
                  onChange={(e) => setVariantInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddVariant();
                    }
                  }}
                  placeholder="Ketik opsi (misal: Paha Atas)"
                  aria-label="Tambah opsi varian"
                  className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1 rounded-xl bg-stone-800 px-3.5 text-xs font-bold text-white hover:bg-stone-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </button>
              </div>

              {variants.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {variants.map((v) => (
                    <span
                      key={v}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900"
                    >
                      {v}
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(v)}
                        aria-label={`Hapus varian ${v}`}
                        className="rounded p-0.5 hover:bg-amber-200"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#1C1412]">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 accent-red-700"
              />
              Menu Tersedia (bisa dipesan)
            </label>
            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#1C1412]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-amber-600"
              />
              Tandai sebagai Favorit
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
            >
              {error}
            </div>
          )}
        </form>

        <div className="flex items-center justify-end gap-2.5 border-t border-stone-200 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-100"
          >
            Batal
          </button>
          <button
            type="submit"
            form="menu-item-form"
            disabled={saving || uploading}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60 sm:flex-none"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? "Menyimpan..." : editingMenu ? "Simpan Perubahan" : "Tambah Menu"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
