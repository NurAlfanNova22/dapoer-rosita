"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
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
import {
  buildMapsEmbedUrl,
  buildMapsLinkFromCoords,
  parseMapsInput,
} from "@/lib/location";
import type { CartItem, CheckoutFormData, StoreSettings } from "@/types/menu";

const MIN_HOUSE_MARKER_LENGTH = 10;

type LocationStatus = { type: "info" | "success" | "error"; message: string } | null;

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
    houseMarker: "",
    deliveryMapsLink: "",
    paymentMethod: "Cash",
    notes: "",
  });
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [mapsInput, setMapsInput] = useState<string>("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [waUrl, setWaUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setWaUrl(null);
      setIsSubmitting(false);
    }
  }, [open]);

  useEffect(() => {
    // Pesanan berubah setelah disimpan -> URL WhatsApp lama tidak valid lagi.
    setWaUrl(null);
  }, [items, form]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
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
              ? form.deliveryAddress || "(Nama jalan / gang / RT RW / patokan)"
              : "-",
          houseMarker: form.houseMarker || "(Ciri-ciri rumah)",
        },
        settings.storeName
      ),
    [items, form, settings.storeName]
  );

  const handleUseCurrentLocation = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocationStatus({
        type: "error",
        message: "Browser ini tidak mendukung lokasi. Tempel link Google Maps saja.",
      });
      return;
    }
    if (!window.isSecureContext) {
      setLocationStatus({
        type: "error",
        message: "Lokasi HP hanya bisa dipakai di alamat https. Tempel link Google Maps saja.",
      });
      return;
    }

    setLocating(true);
    setLocationStatus({ type: "info", message: "Mengambil lokasi HP kamu..." });

    const onSuccess = (position: GeolocationPosition) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const link = buildMapsLinkFromCoords(lat, lng);
      setCoords({ lat, lng });
      setMapsInput(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      setForm((prev) => ({ ...prev, deliveryMapsLink: link }));
      setLocating(false);
      setLocationStatus({
        type: "success",
        message: `Koordinat terisi otomatis dari lokasi HP (akurasi sekitar ${Math.round(
          position.coords.accuracy
        )} m). Cek peta di bawah, pastikan titiknya pas di rumah kamu.`,
      });
    };

    const onFinalError = (error: GeolocationPositionError) => {
      setLocating(false);
      const message =
        error.code === error.PERMISSION_DENIED
          ? "Izin lokasi ditolak. Buka pengaturan situs di browser, izinkan Lokasi, lalu tekan Ambil Lokasi HP. Atau tempel link Google Maps."
          : error.code === error.TIMEOUT
            ? "Lokasi terlalu lama ditemukan. Tekan Ambil Lokasi HP lagi, atau tempel link Google Maps."
            : "Lokasi HP belum bisa ditemukan. Pastikan GPS/Lokasi HP aktif, lalu tekan Ambil Lokasi HP. Atau tempel link Google Maps.";
      setLocationStatus({ type: "error", message });
    };

    // Coba GPS akurat dulu; kalau gagal karena lambat/tidak tersedia, ulangi dengan mode biasa.
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          onFinalError(error);
          return;
        }
        navigator.geolocation.getCurrentPosition(onSuccess, onFinalError, {
          enableHighAccuracy: false,
          timeout: 20000,
          maximumAge: 120000,
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, []);

  // Ambil lokasi HP otomatis sekali saat checkout dibuka dengan pilihan Diantar
  const autoLocateTried = useRef(false);
  useEffect(() => {
    if (!open || form.orderType !== "Diantar") return;
    if (autoLocateTried.current || form.deliveryMapsLink || items.length === 0) return;
    autoLocateTried.current = true;
    handleUseCurrentLocation();
  }, [open, form.orderType, form.deliveryMapsLink, items.length, handleUseCurrentLocation]);

  if (!open) return null;

  const applyMapsInput = (value: string) => {
    setMapsInput(value);
    if (!value.trim()) {
      setForm((prev) => ({ ...prev, deliveryMapsLink: "" }));
      setCoords(null);
      setLocationStatus(null);
      return;
    }

    const parsed = parseMapsInput(value);
    if (!parsed) {
      setForm((prev) => ({ ...prev, deliveryMapsLink: "" }));
      setCoords(null);
      setLocationStatus({
        type: "error",
        message:
          "Format belum dikenali. Tempel link dari Google Maps atau koordinat seperti -8.0954, 112.1609.",
      });
      return;
    }

    setForm((prev) => ({ ...prev, deliveryMapsLink: parsed.link }));
    if (parsed.lat !== null && parsed.lng !== null) {
      setCoords({ lat: parsed.lat, lng: parsed.lng });
      setLocationStatus({ type: "success", message: "Titik lokasi tersimpan dari Google Maps." });
    } else {
      setCoords(null);
      setLocationStatus({
        type: "success",
        message: "Link Google Maps tersimpan dan akan dikirim ke WhatsApp.",
      });
    }
  };

  const handleClearLocation = () => {
    setMapsInput("");
    setCoords(null);
    setLocationStatus(null);
    setForm((prev) => ({ ...prev, deliveryMapsLink: "" }));
  };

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
      setErrorMsg("Alamat pengantaran wajib diisi untuk pesan antar.");
      return false;
    }
    if (form.orderType === "Diantar" && form.houseMarker.trim().length < MIN_HOUSE_MARKER_LENGTH) {
      setErrorMsg(
        "Ciri-ciri rumah wajib diisi dengan jelas (contoh: warna cat/pagar, nomor rumah, atau patokan terdekat) agar kurir tidak salah antar."
      );
      return false;
    }
    if (form.orderType === "Diantar" && mapsInput.trim() && !form.deliveryMapsLink) {
      setErrorMsg("Link titik lokasi belum valid. Perbaiki atau kosongkan kolom titik lokasi.");
      return false;
    }
    // Hapus validasi ketat lokasi untuk memungkinkan link manual/format teks
    /*
    if (form.orderType === "Diantar" && !form.deliveryMapsLink) {
      if (locating) {
        setErrorMsg("Lokasi HP masih diambil. Tunggu sebentar sampai koordinat terisi, lalu kirim lagi.");
      } else {
        setErrorMsg(
          "Titik lokasi rumah belum terisi. Tekan Ambil Lokasi HP dan izinkan akses lokasi, atau tempel link Google Maps."
        );
        handleUseCurrentLocation();
      }
      document.getElementById("checkout-maps")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    */
    setErrorMsg("");
    return true;
  };

  const handleCheckoutWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting || waUrl) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.customerName,
          orderType: form.orderType,
          address: form.orderType === "Diantar" ? form.deliveryAddress : null,
          mapsLink: form.orderType === "Diantar" ? form.deliveryMapsLink : null,
          houseMarker: form.orderType === "Diantar" ? form.houseMarker : null,
          items,
          totalAmount: subtotal,
          paymentMethod: form.paymentMethod,
          notes: form.notes,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save order");
      }

      // Pesanan tersimpan. Jangan buka WhatsApp lewat window.open (diblokir popup
      // di Chrome Android / browser dalam WhatsApp). Tampilkan link asli dulu,
      // lalu pelanggan tap -> tidak mungkin diblokir.
      const finalMessage = buildWhatsAppOrderMessage(items, form, settings.storeName);
      setWaUrl(buildWhatsAppUrl(settings.whatsappNumber, finalMessage));
    } catch (err) {
      console.error("Error saving order:", err);
      setErrorMsg("Gagal menyimpan pesanan. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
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
      className="fixed inset-0 z-50 flex justify-end bg-black/55 touch-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[100dvh] w-full max-w-lg flex-col bg-[#FAF6F0] shadow-2xl overflow-hidden">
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
        <div className="flex-1 overflow-y-auto px-5 py-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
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
                    <p className="mb-1.5 text-sm font-semibold text-[#1C1412]">
                      Koordinat Lokasi Rumah <span className="text-red-600">*</span>{" "}
                      <span className="font-normal text-stone-500">(terisi otomatis dari HP)</span>
                    </p>

                    <label htmlFor="checkout-maps" className="sr-only">
                      Koordinat atau link Google Maps
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-red-700" />
                      <input
                        id="checkout-maps"
                        type="text"
                        inputMode="url"
                        value={mapsInput}
                        onChange={(e) => applyMapsInput(e.target.value)}
                        placeholder={
                          locating ? "Mengambil koordinat..." : "Koordinat atau link Google Maps"
                        }
                        className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-10 font-mono text-sm text-[#1C1412] placeholder:font-sans placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                      />
                      {mapsInput && (
                        <button
                          type="button"
                          onClick={handleClearLocation}
                          aria-label="Hapus koordinat lokasi"
                          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={locating}
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1A1210] px-2.5 text-xs font-bold text-white transition hover:bg-black disabled:opacity-60 sm:text-sm"
                      >
                        {locating ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                        ) : (
                          <Crosshair className="h-4 w-4 shrink-0 text-amber-300" />
                        )}
                        <span>
                          {locating ? "Mengambil..." : coords ? "Ambil Ulang Lokasi HP" : "Ambil Lokasi HP"}
                        </span>
                      </button>
                      <a
                        href="https://www.google.com/maps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-50 sm:text-sm"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0 text-red-700" />
                        <span>Pilih di Google Maps</span>
                      </a>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                      Kalau sedang tidak di rumah, pilih titik lewat Google Maps: tekan lama titik
                      rumah, salin koordinat atau link, lalu tempel di kolom di atas.
                    </p>

                    {locationStatus && (
                      <p
                        role={locationStatus.type === "error" ? "alert" : "status"}
                        className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium ${
                          locationStatus.type === "error"
                            ? "bg-red-50 text-red-800"
                            : locationStatus.type === "success"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {locationStatus.message}
                      </p>
                    )}

                    {coords && (
                      <div className="mt-2 overflow-hidden rounded-xl border border-stone-200">
                        <iframe
                          title="Pratinjau titik lokasi pengantaran"
                          src={buildMapsEmbedUrl(coords.lat, coords.lng)}
                          width={600}
                          height={180}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          className="block h-44 w-full border-0"
                        />
                      </div>
                    )}

                    {form.deliveryMapsLink && (
                      <a
                        href={form.deliveryMapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-red-700 hover:underline bg-red-50 px-3 py-1 rounded-lg border border-red-200"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Buka titik ini di Google Maps
                      </a>
                    )}
                  </div>
                )}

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
                      placeholder="Nama jalan, gang, RT/RW, desa, patokan terdekat"
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                    />
                  </div>
                )}

                {form.orderType === "Diantar" && (
                  <div>
                    <label
                      htmlFor="checkout-house"
                      className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
                    >
                      Ciri-ciri Rumah <span className="text-red-600">* Wajib</span>
                    </label>
                    <div className="mb-2 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        <strong>Tulis sejelas mungkin</strong> supaya kurir tidak salah antar:
                        warna cat dan pagar, nomor rumah, serta bangunan atau toko di sebelahnya.
                      </span>
                    </div>
                    <textarea
                      id="checkout-house"
                      rows={2}
                      required
                      value={form.houseMarker}
                      onChange={(e) => setForm({ ...form, houseMarker: e.target.value })}
                      placeholder="Contoh: rumah cat hijau, pagar hitam, sebelah toko Bu Sri, ada pohon mangga di depan"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:outline-none focus:ring-2 ${
                        form.houseMarker.trim().length > 0 &&
                        form.houseMarker.trim().length < MIN_HOUSE_MARKER_LENGTH
                          ? "border-amber-500 focus:border-amber-600 focus:ring-amber-500/20"
                          : "border-stone-300 focus:border-red-700 focus:ring-red-700/20"
                      }`}
                    />
                    {form.houseMarker.trim().length > 0 &&
                      form.houseMarker.trim().length < MIN_HOUSE_MARKER_LENGTH && (
                        <p className="mt-1 text-xs font-medium text-amber-700">
                          Masih terlalu singkat, tambahkan warna rumah atau patokan.
                        </p>
                      )}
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

              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    onClearCart();
                    onClose();
                  }}
                  className="flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534] active:scale-[0.99] sm:gap-2 sm:px-4 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                  <span className="truncate">
                    <span className="sm:hidden">
                      Buka WhatsApp
                    </span>
                    <span className="hidden sm:inline">
                      Buka WhatsApp &amp; Kirim Pesanan
                    </span>
                  </span>
                </a>
              ) : (
                <button
                  type="submit"
                  form="wa-checkout-form"
                  disabled={isSubmitting}
                  className="flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534] active:scale-[0.99] disabled:opacity-70 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                  )}
                  <span className="truncate">
                    <span className="sm:hidden">
                      {isSubmitting ? "Menyimpan..." : `Kirim WA (${formatRupiah(subtotal)})`}
                    </span>
                    <span className="hidden sm:inline">
                      {isSubmitting ? "Menyimpan pesanan..." : `Pesan via WhatsApp (${formatRupiah(subtotal)})`}
                    </span>
                  </span>
                </button>
              )}
            </div>

            {waUrl && (
              <p className="mt-2 text-center text-[11px] font-semibold text-emerald-700">
                Pesanan sudah tersimpan. Tap tombol hijau untuk membuka WhatsApp.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
