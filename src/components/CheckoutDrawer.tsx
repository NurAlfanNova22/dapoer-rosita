"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatRupiah,
} from "@/lib/whatsapp";
import type { CartItem, CheckoutFormData, StoreSettings } from "@/types/menu";

interface CheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
}

export default function CheckoutDrawer({
  open,
  onClose,
  items,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CheckoutDrawerProps) {
  const [form, setForm] = useState<CheckoutFormData>({
    customerName: "",
    orderType: "Diantar",
    deliveryAddress: "",
    paymentMethod: "Cash",
    notes: "",
  });
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const previewMessage = useMemo(
    () =>
      buildWhatsAppOrderMessage(
        items,
        {
          ...form,
          customerName: form.customerName || "(Nama Pemesan)",
          deliveryAddress:
            form.orderType === "Diantar"
              ? form.deliveryAddress || "(Jl / patokan / ciri-ciri rumah)"
              : "-",
        },
        settings.storeName
      ),
    [items, form, settings.storeName]
  );

  if (!open) return null;

  const validate = (): boolean => {
    if (items.length === 0) {
      setErrorMsg("Keranjang masih kosong. Pilih menu terlebih dahulu.");
      return false;
    }
    if (!form.customerName.trim()) {
      setErrorMsg("Nama pemesan wajib diisi.");
      return false;
    }
    if (form.orderType === "Diantar" && !form.deliveryAddress.trim()) {
      setErrorMsg("Alamat pengantaran (jl / patokan / ciri-ciri rumah) wajib diisi untuk pesan antar.");
      return false;
    }
    setErrorMsg("");
    return true;
  };

  const handleCheckoutWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const finalMessage = buildWhatsAppOrderMessage(items, form, settings.storeName);
    const url = buildWhatsAppUrl(settings.whatsappNumber, finalMessage);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyText = async () => {
    if (!validate()) return;
    const finalMessage = buildWhatsAppOrderMessage(items, form, settings.storeName);
    try {
      await navigator.clipboard.writeText(finalMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMsg("Gagal menyalin teks otomatis. Gunakan tombol Kirim ke WhatsApp.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[100dvh] w-full max-w-lg flex-col bg-[#FAF6F0] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 id="checkout-drawer-title" className="text-lg font-bold text-[#1C1412]">
                Checkout Pesanan
              </h2>
              <p className="text-xs text-stone-500">
                Langsung diteruskan ke WhatsApp {settings.storeName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-stone-300" />
              <p className="mt-3 text-base font-semibold text-[#1C1412]">
                Keranjang pesanan masih kosong
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Pilih makanan atau minuman dari daftar menu untuk mulai memesan.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
              >
                Lihat Daftar Menu
              </button>
            </div>
          ) : (
            <form id="wa-checkout-form" onSubmit={handleCheckoutWhatsApp} className="space-y-5">
              {/* Item list */}
              <section className="rounded-2xl border border-[#E8DFD3] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1C1412]">
                    Daftar Pesanan ({items.reduce((acc, i) => acc + i.quantity, 0)} item)
                  </h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-semibold text-stone-500 hover:text-red-700"
                  >
                    Kosongkan
                  </button>
                </div>

                <ul className="divide-y divide-stone-100">
                  {items.map((item) => (
                    <li key={item.cartKey} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#1C1412]">{item.name}</p>
                        {item.variant && (
                          <span className="mt-0.5 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                            {item.variant}
                          </span>
                        )}
                        {item.itemNote && (
                          <p className="mt-0.5 text-xs text-stone-500">
                            Catatan: {item.itemNote}
                          </p>
                        )}
                        <p className="mt-1 text-xs font-semibold text-red-700">
                          {formatRupiah(item.price * item.quantity)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, -1)}
                          aria-label={`Kurangi ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-[#1C1412]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, 1)}
                          aria-label={`Tambah ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey)}
                          aria-label={`Hapus ${item.name}`}
                          className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-3.5 flex items-center justify-between border-t border-stone-200 pt-3">
                  <div>
                    <span className="text-sm font-semibold text-stone-700">Subtotal Menu</span>
                    <p className="text-xs text-stone-500">Harga belum termasuk ongkir</p>
                  </div>
                  <span className="text-lg font-extrabold text-red-700">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
              </section>

              {/* Form Data Pemesan */}
              <section className="space-y-4 rounded-2xl border border-[#E8DFD3] bg-white p-4">
                <h3 className="text-sm font-bold text-[#1C1412]">Data Pemesan</h3>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
                  >
                    Nama Pemesan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Masukkan nama kamu"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-[#1C1412]">
                    Diantar / Diambil <span className="text-red-600">*</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, orderType: "Diantar" })}
                      className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-3 py-2 text-center transition ${
                        form.orderType === "Diantar"
                          ? "border-red-700 bg-red-50 text-red-800"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                        <Bike className="h-4 w-4 shrink-0" />
                        Diantar
                      </span>
                      <span className="text-[11px] font-medium opacity-80">
                        Delivery ke alamat
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, orderType: "Diambil" })}
                      className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-3 py-2 text-center transition ${
                        form.orderType === "Diambil"
                          ? "border-red-700 bg-red-50 text-red-800"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                        <Store className="h-4 w-4 shrink-0" />
                        Diambil
                      </span>
                      <span className="text-[11px] font-medium opacity-80">
                        Ambil di warung
                      </span>
                    </button>
                  </div>
                </div>

                {form.orderType === "Diantar" && (
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
                    >
                      Alamat Pengantaran <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={2}
                      required
                      value={form.deliveryAddress}
                      onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                      placeholder="Jl / patokan / ciri-ciri rumah"
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                    />
                  </div>
                )}

                <div>
                  <p className="mb-2 text-sm font-semibold text-[#1C1412]">
                    Jenis Pembayaran <span className="text-red-600">*</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["Cash", "QRIS"] as const).map((method) => {
                      const active = form.paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setForm({ ...form, paymentMethod: method })}
                          className={`flex min-h-[46px] items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-bold transition ${
                            active
                              ? "border-red-700 bg-red-50 text-red-800"
                              : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-stone-500">
                    Pembayaran dilakukan setelah pesanan dikonfirmasi melalui WhatsApp.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
                  >
                    Catatan <span className="font-normal text-stone-500">(opsional)</span>
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Contoh: sambal pisah, level pedas sedang, dll."
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                </div>
              </section>

              {/* Preview Template WA */}
              <section className="overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white">
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <span>Lihat Preview Pesan WhatsApp</span>
                  {showPreview ? (
                    <ChevronUp className="h-4 w-4 text-stone-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-stone-500" />
                  )}
                </button>
                {showPreview && (
                  <pre className="whitespace-pre-wrap border-t border-stone-200 bg-stone-50 px-4 py-3 font-sans text-xs leading-relaxed text-stone-700">
                    {previewMessage}
                  </pre>
                )}
              </section>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                >
                  {errorMsg}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 sm:px-3.5 sm:text-sm"
                title="Salin format pesan WhatsApp"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-700" />
                    <span className="text-green-700">Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin</span>
                  </>
                )}
              </button>

              <button
                type="submit"
                form="wa-checkout-form"
                className="flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534] active:scale-[0.99] sm:gap-2 sm:px-4 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                <span className="truncate">
                  <span className="sm:hidden">Kirim WA ({formatRupiah(subtotal)})</span>
                  <span className="hidden sm:inline">
                    Pesan via WhatsApp ({formatRupiah(subtotal)})
                  </span>
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
