"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatRupiah } from "@/lib/whatsapp";
import type { MenuItem } from "@/types/menu";

interface VariantModalProps {
  menu: MenuItem | null;
  onClose: () => void;
  onConfirm: (menu: MenuItem, variant: string, quantity: number, itemNote: string) => void;
}

export default function VariantModal({ menu, onClose, onConfirm }: VariantModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [itemNote, setItemNote] = useState<string>("");

  useEffect(() => {
    if (menu) {
      setSelectedVariant(menu.variants[0] || "");
      setQuantity(1);
      setItemNote("");
    }
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menu, onClose]);

  if (!menu) return null;

  const totalPrice = menu.price * quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (menu.variants.length > 0 && !selectedVariant) return;
    onConfirm(menu, selectedVariant, quantity, itemNote.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="variant-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 py-4">
          <div>
            <h3 id="variant-modal-title" className="text-lg font-bold text-[#1C1412]">
              {menu.name}
            </h3>
            <p className="mt-0.5 text-sm font-semibold text-red-700">
              {formatRupiah(menu.price)}
            </p>
            {menu.description && (
              <p className="mt-1 text-xs text-stone-600">{menu.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pilihan varian"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-5">
          {menu.variants.length > 0 && (
            <div>
              <p className="mb-2.5 text-sm font-semibold text-[#1C1412]">
                {menu.variantLabel || "Pilih Varian"}{" "}
                <span className="text-xs font-normal text-red-700">(Wajib pilih 1)</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {menu.variants.map((variant) => {
                  const active = selectedVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`flex min-h-[46px] items-center justify-center rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "border-red-700 bg-red-50 text-red-800"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="variant-item-note"
              className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
            >
              Catatan menu ini <span className="font-normal text-stone-500">(opsional)</span>
            </label>
            <input
              id="variant-item-note"
              type="text"
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
              placeholder="Contoh: sambal dipisah, tidak pakai lalapan"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-stone-200 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 text-stone-700 transition hover:bg-stone-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-base font-bold text-[#1C1412]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 text-stone-700 transition hover:bg-stone-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="submit"
              className="flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-800 active:scale-[0.99]"
            >
              Tambah ({formatRupiah(totalPrice)})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
