"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatRupiah, normalizeWhatsAppNumber } from "@/lib/whatsapp";
import type { CartItem, MenuItem, PublicStoreData } from "@/types/menu";
import VariantModal from "./VariantModal";
import CheckoutDrawer from "./CheckoutDrawer";

const CART_STORAGE_KEY = "dapoer_rosita_cart_v1";

interface StorefrontClientProps {
  initialData: PublicStoreData;
}

export default function StorefrontClient({ initialData }: StorefrontClientProps) {
  const { settings, categories, menus } = initialData;

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [activeVariantMenu, setActiveVariantMenu] = useState<MenuItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  // Restore cart from localStorage on client
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) {
          // Keep only items that still exist and are available, with latest prices
          const menuMap = new Map(menus.map((m) => [m.id, m]));
          const synced = parsed
            .filter((item) => {
              const latest = menuMap.get(item.menuId);
              return latest && latest.isAvailable;
            })
            .map((item) => {
              const latest = menuMap.get(item.menuId)!;
              return {
                ...item,
                name: latest.name,
                price: latest.price,
                imageUrl: latest.imageUrl,
              };
            });
          setCart(synced);
        }
      }
    } catch {
      // ignore storage read error
    }
    setHydrated(true);
  }, [menus]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage write error
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxImage]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const totalPrice = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const countByMenuId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.menuId, (map.get(item.menuId) || 0) + item.quantity);
    }
    return map;
  }, [cart]);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((menu) => {
      if (selectedCategory !== "all" && menu.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        menu.name.toLowerCase().includes(q) ||
        menu.description.toLowerCase().includes(q) ||
        menu.variants.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [menus, selectedCategory, searchQuery]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const menu of filteredMenus) {
      const list = map.get(menu.categoryId) || [];
      list.push(menu);
      map.set(menu.categoryId, list);
    }
    return categories
      .map((cat) => ({
        category: cat,
        items: map.get(cat.id) || [],
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, filteredMenus]);

  const addSimpleItem = (menu: MenuItem) => {
    if (!settings.isOpen || !menu.isAvailable) return;
    if (menu.variants.length > 0) {
      setActiveVariantMenu(menu);
      return;
    }
    const cartKey = `${menu.id}::default`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          cartKey,
          menuId: menu.id,
          name: menu.name,
          price: menu.price,
          variant: null,
          quantity: 1,
          imageUrl: menu.imageUrl,
        },
      ];
    });
  };

  const decrementSimpleItem = (menu: MenuItem) => {
    const cartKey = `${menu.id}::default`;
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const addVariantItem = (
    menu: MenuItem,
    variant: string,
    quantity: number,
    itemNote: string
  ) => {
    const normalizedNote = itemNote.trim();
    const cartKey = `${menu.id}::${variant}::${normalizedNote}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          cartKey,
          menuId: menu.id,
          name: menu.name,
          price: menu.price,
          variant: variant || null,
          quantity,
          itemNote: normalizedNote || undefined,
          imageUrl: menu.imageUrl,
        },
      ];
    });
  };

  const updateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const clearCart = () => setCart([]);

  return (
    <div className={`min-h-screen ${totalItems > 0 ? "pb-28" : "pb-12"}`}>
      {/* Top Navbar */}
      <header className="bg-[#1A1210] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt={`Logo ${settings.storeName}`}
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 object-contain drop-shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold tracking-tight text-white">
                  {settings.storeName}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    settings.isOpen
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-red-500/25 text-red-200"
                  }`}
                >
                  {settings.isOpen ? "Buka" : "Tutup"}
                </span>
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            {settings.mapsUrl && (
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-stone-100 transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">Lokasi Maps</span>
              </a>
            )}
            <a
              href={`https://wa.me/${normalizeWhatsAppNumber(settings.whatsappNumber)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-stone-100 transition hover:bg-white/20"
            >
              <Phone className="h-4 w-4 text-emerald-400" />
              <span className="hidden sm:inline">{settings.whatsappNumber}</span>
            </a>
            <Link
              href="/admin"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 px-3 text-xs font-semibold text-stone-300 transition hover:bg-white/10 hover:text-white"
              title="Halaman Admin Warung"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </nav>
        </div>

        {/* Hero Banner */}
        <div className="border-t border-white/10 bg-gradient-to-br from-[#241411] via-[#5A1412] to-[#991B1B]">
          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
              <img
                src="/logo.png"
                alt={`Logo ${settings.storeName}`}
                width={120}
                height={120}
                fetchPriority="high"
                className="h-24 w-24 shrink-0 object-contain drop-shadow-lg sm:h-32 sm:w-32"
              />
              <div className="max-w-2xl">
                <h1 className="font-display text-2xl font-extrabold leading-tight text-white sm:text-4xl">
                  {settings.storeName}
                </h1>
                <p className="mt-1.5 text-sm font-semibold text-amber-300 sm:text-base">
                  {settings.tagline}
                </p>
                <p className="mt-2 text-sm text-stone-200/90">
                  Pilih menu dan jumlah pesanan di bawah ini, lalu kirim pesanan rapi langsung ke WhatsApp kami.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium text-stone-100">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/30 px-3 py-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-300" />
                    {settings.openHours}
                  </span>
                  {settings.mapsUrl && (
                    <a
                      href={settings.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/20 px-3 py-1.5 text-amber-200 underline-offset-2 hover:bg-amber-400/30 hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      Buka Google Maps
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Closed Banner */}
      {!settings.isOpen && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-semibold text-red-800">
          Maaf, {settings.storeName} sedang tutup sementara. Silakan kembali saat jam buka.
        </div>
      )}

      {/* Sticky Search & Category Tabs */}
      <div className="sticky top-0 z-30 border-b border-[#E8DFD3] bg-[#FAF6F0]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ayam bakar, lele, sate, es teh..."
                aria-label="Cari menu makanan atau minuman"
                className="w-full rounded-xl border border-[#DFD5C7] bg-white py-2.5 pl-10 pr-9 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-stone-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Category Tabs */}
            <div
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
              role="tablist"
              aria-label="Kategori menu"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  selectedCategory === "all"
                    ? "bg-red-700 text-white shadow-sm"
                    : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300 hover:text-red-700"
                }`}
              >
                Semua ({menus.length})
              </button>
              {categories.map((cat) => {
                const count = menus.filter((m) => m.categoryId === cat.id).length;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                      active
                        ? "bg-red-700 text-white shadow-sm"
                        : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300 hover:text-red-700"
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Catalog */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {groupedSections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
            <UtensilsCrossed className="mx-auto h-10 w-10 text-stone-300" />
            <p className="mt-3 text-base font-bold text-[#1C1412]">
              Menu tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Coba kata kunci lain atau pilih kategori &quot;Semua&quot;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              Tampilkan Semua Menu
            </button>
          </div>
        ) : (
          <div className="space-y-9">
            {groupedSections.map(({ category, items }) => (
              <section key={category.id} aria-labelledby={`heading-${category.id}`}>
                <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-[#E8DFD3] pb-2.5">
                  <div>
                    <h2
                      id={`heading-${category.id}`}
                      className="font-display text-xl font-extrabold text-[#1C1412] sm:text-2xl"
                    >
                      {category.name}
                    </h2>
                    {category.subtitle && (
                      <p className="mt-0.5 text-xs text-stone-600 sm:text-sm">
                        {category.subtitle}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-stone-500">
                    {items.length} menu
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((menu) => {
                    const qtyInCart = countByMenuId.get(menu.id) || 0;
                    const hasVariants = menu.variants.length > 0;
                    const disabled = !settings.isOpen || !menu.isAvailable;

                    return (
                      <article
                        key={menu.id}
                        className={`flex flex-col justify-between rounded-2xl border bg-white p-4 transition ${
                          !menu.isAvailable
                            ? "border-stone-200 opacity-65"
                            : qtyInCart > 0
                              ? "border-red-600/70 ring-1 ring-red-600/15"
                              : "border-[#E8DFD3] hover:border-amber-400/80"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-base font-bold leading-snug text-[#1C1412]">
                                {menu.name}
                              </h3>
                              {menu.isFeatured && menu.isAvailable && (
                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                                  Favorit
                                </span>
                              )}
                              {!menu.isAvailable && (
                                <span className="rounded-md bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-600">
                                  Habis
                                </span>
                              )}
                            </div>

                            {menu.description && (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600">
                                {menu.description}
                              </p>
                            )}

                            {hasVariants && (
                              <p className="mt-1.5 text-[11px] font-semibold text-amber-800">
                                Pilih: {menu.variants.join(" / ")}
                              </p>
                            )}
                          </div>

                          {menu.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({ src: menu.imageUrl!, alt: menu.name })
                              }
                              className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
                              aria-label={`Perbesar foto ${menu.name}`}
                            >
                              <img
                                src={menu.imageUrl}
                                alt={menu.name}
                                width={96}
                                height={96}
                                loading="lazy"
                                className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                              />
                            </button>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-3">
                          <span className="text-base font-extrabold text-red-700">
                            {formatRupiah(menu.price)}
                          </span>

                          {disabled ? (
                            <span className="rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-500">
                              {!menu.isAvailable ? "Stok Habis" : "Warung Tutup"}
                            </span>
                          ) : hasVariants ? (
                            <div className="flex items-center gap-2">
                              {qtyInCart > 0 && (
                                <span className="rounded-lg bg-red-50 px-2 py-1 text-xs font-bold text-red-700">
                                  {qtyInCart} di keranjang
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveVariantMenu(menu)}
                                className="flex min-h-[40px] items-center gap-1 rounded-xl bg-red-700 px-3.5 text-xs font-bold text-white transition hover:bg-red-800 active:scale-[0.98]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{qtyInCart > 0 ? "Tambah" : "Pilih"}</span>
                              </button>
                            </div>
                          ) : qtyInCart > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => decrementSimpleItem(menu)}
                                aria-label={`Kurangi ${menu.name}`}
                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition hover:bg-red-100"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="w-7 text-center text-sm font-bold text-[#1C1412]">
                                {qtyInCart}
                              </span>
                              <button
                                type="button"
                                onClick={() => addSimpleItem(menu)}
                                aria-label={`Tambah ${menu.name}`}
                                className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-700 text-white transition hover:bg-red-800"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addSimpleItem(menu)}
                              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-red-700 bg-white px-3.5 text-xs font-bold text-red-700 transition hover:bg-red-700 hover:text-white active:scale-[0.98]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Tambah</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-10 border-t border-[#E8DFD3] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={`Logo ${settings.storeName}`}
              width={40}
              height={40}
              loading="lazy"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div>
              <p className="font-display text-sm font-bold text-[#1C1412]">
                {settings.storeName}
              </p>
              <p className="mt-0.5">{settings.tagline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {settings.mapsUrl && (
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-red-700 hover:underline"
              >
                Google Maps
              </a>
            )}
            <a
              href={`https://wa.me/${normalizeWhatsAppNumber(settings.whatsappNumber)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-700 hover:underline"
            >
              WhatsApp {settings.whatsappNumber}
            </a>
            <Link href="/admin" className="font-semibold text-stone-500 hover:text-[#1C1412]">
              Login Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl bg-[#15803D] px-4 py-3 text-white shadow-xl shadow-black/20 transition hover:bg-[#166534] active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 font-extrabold">
                  {totalItems}
                </span>
                <div className="text-left">
                  <p className="text-xs font-medium text-emerald-100">
                    Total Pesanan (belum ongkir)
                  </p>
                  <p className="text-base font-extrabold">{formatRupiah(totalPrice)}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#15803D] sm:text-sm">
                <ShoppingBag className="h-4 w-4" />
                Checkout WA
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Variant Picker Modal */}
      <VariantModal
        menu={activeVariantMenu}
        onClose={() => setActiveVariantMenu(null)}
        onConfirm={addVariantItem}
      />

      {/* Checkout Drawer */}
      <CheckoutDrawer
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cart}
        settings={settings}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
      />

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-h-[85vh] max-w-xl overflow-hidden rounded-2xl bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Tutup pratinjau foto"
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[80vh] w-auto object-contain"
            />
            <p className="bg-black/75 px-4 py-2.5 text-center text-sm font-semibold text-white">
              {lightboxImage.alt}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
