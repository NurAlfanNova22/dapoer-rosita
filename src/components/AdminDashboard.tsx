"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { formatRupiah } from "@/lib/whatsapp";
import type {
  Category,
  MenuItem,
  Order,
  PublicStoreData,
  StoreSettings,
} from "@/types/menu";
import MenuFormModal from "./MenuFormModal";
import OrdersTab from "./OrdersTab";

interface AdminDashboardProps {
  initialData: PublicStoreData;
  initialOrders: Order[];
  username: string;
}

type AdminTab = "menus" | "orders" | "categories" | "settings";
type PhotoFilter = "all" | "with-photo" | "without-photo";

export default function AdminDashboard({
  initialData,
  initialOrders,
  username,
}: AdminDashboardProps) {
  const router = useRouter();
export default function AdminDashboard({
  initialData,
  initialOrders,
  username,
}: AdminDashboardProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<StoreSettings>(initialData.settings);
  const [categories, setCategories] = useState<Category[]>(initialData.categories);
  const [menus, setMenus] = useState<MenuItem[]>(initialData.menus);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  const [activeTab, setActiveTab] = useState<AdminTab>("menus");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<string>("");

  // Category state
  const [newCatName, setNewCatName] = useState("");
  const [newCatSubtitle, setNewCatSubtitle] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [editingCatSubtitle, setEditingCatSubtitle] = useState("");

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(initialData.settings);
  const [newPassword, setNewPassword] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [actionError, setActionError] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const stats = useMemo(() => {
    const available = menus.filter((m) => m.isAvailable).length;
    const withPhoto = menus.filter((m) => Boolean(m.imageUrl)).length;
    return {
      total: menus.length,
      available,
      outOfStock: menus.length - available,
      withPhoto,
    };
  }, [menus]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((m) => {
      if (categoryFilter !== "all" && m.categoryId !== categoryFilter) return false;
      if (photoFilter === "with-photo" && !m.imageUrl) return false;
      if (photoFilter === "without-photo" && m.imageUrl) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [menus, searchQuery, categoryFilter, photoFilter]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleToggleStoreOpen = async () => {
    const nextOpen = !settings.isOpen;
    setActionError("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOpen: nextOpen }),
    });
    if (res.ok) {
      const data = (await res.json()) as { settings: StoreSettings };
      setSettings(data.settings);
      setSettingsForm(data.settings);
      showToast(nextOpen ? "Status warung diubah ke BUKA." : "Status warung diubah ke TUTUP.");
    }
  };

  const handleToggleAvailability = async (menu: MenuItem) => {
    const nextAvailable = !menu.isAvailable;
    setMenus((prev) =>
      prev.map((m) => (m.id === menu.id ? { ...m, isAvailable: nextAvailable } : m))
    );

    const res = await fetch(`/api/admin/menus/${menu.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextAvailable }),
    });

    if (!res.ok) {
      // revert
      setMenus((prev) =>
        prev.map((m) => (m.id === menu.id ? { ...m, isAvailable: menu.isAvailable } : m))
      );
      setActionError("Gagal mengubah status stok menu.");
    } else {
      showToast(
        `${menu.name} ditandai ${nextAvailable ? "Tersedia" : "Habis"}.`
      );
    }
  };

  const handleDeleteMenu = async (menu: MenuItem) => {
    if (!window.confirm(`Hapus menu "${menu.name}" secara permanen?`)) return;
    setActionError("");
    const res = await fetch(`/api/admin/menus/${menu.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMenus((prev) => prev.filter((m) => m.id !== menu.id));
      showToast(`Menu "${menu.name}" dihapus.`);
    } else {
      setActionError("Gagal menghapus menu.");
    }
  };

  const handleMenuSaved = (item: MenuItem, isNew: boolean) => {
    if (isNew) {
      setMenus((prev) => [...prev, item]);
      showToast(`Menu "${item.name}" berhasil ditambahkan.`);
    } else {
      setMenus((prev) => prev.map((m) => (m.id === item.id ? item : m)));
      showToast(`Menu "${item.name}" berhasil diperbarui.`);
    }
  };

  // Category Handlers
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setActionError("");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCatName.trim(),
        subtitle: newCatSubtitle.trim(),
      }),
    });
    const data = (await res.json()) as { category?: Category; error?: string };
    if (!res.ok || !data.category) {
      setActionError(data.error || "Gagal menambah kategori.");
      return;
    }
    setCategories((prev) => [...prev, data.category!]);
    setNewCatName("");
    setNewCatSubtitle("");
    showToast(`Kategori "${data.category.name}" ditambahkan.`);
  };

  const handleSaveCategoryEdit = async (id: string) => {
    if (!editingCatName.trim()) return;
    setActionError("");
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCatName.trim(),
        subtitle: editingCatSubtitle.trim(),
      }),
    });
    const data = (await res.json()) as { category?: Category; error?: string };
    if (!res.ok || !data.category) {
      setActionError(data.error || "Gagal menyimpan kategori.");
      return;
    }
    setCategories((prev) => prev.map((c) => (c.id === id ? data.category! : c)));
    setEditingCatId(null);
    showToast("Kategori diperbarui.");
  };

  const handleMoveCategory = async (id: string, direction: "up" | "down") => {
    setActionError("");
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ move: direction }),
    });
    if (res.ok) {
      const storeRes = await fetch("/api/admin/menus");
      if (storeRes.ok) {
        const fresh = (await storeRes.json()) as PublicStoreData;
        setCategories(fresh.categories);
      }
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    setActionError("");
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setActionError(data.error || "Gagal menghapus kategori.");
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    showToast(`Kategori "${cat.name}" dihapus.`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setActionError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settingsForm,
          newPassword: newPassword.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok || !data.settings) {
        setActionError(data.error || "Gagal menyimpan pengaturan.");
      } else {
        setSettings(data.settings);
        setSettingsForm(data.settings);
        setNewPassword("");
        showToast("Pengaturan warung disimpan.");
      }
    } catch {
      setActionError("Gagal menghubungi server.");
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAF6F0] pb-24 sm:pb-14 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#1A1210] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-3.5 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <img
              src="/logo.png"
              alt={`Logo ${settings.storeName}`}
              width={40}
              height={40}
              className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
            />
            <div className="min-w-0">
              <h1 className="truncate font-display text-sm font-extrabold sm:text-lg">
                Admin {settings.storeName}
              </h1>
              <p className="truncate text-[11px] text-stone-300">Masuk: {username}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/20 sm:px-3"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="sm:hidden">Web</span>
              <span className="hidden sm:inline">Lihat Web</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar dari admin"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 px-2.5 text-xs font-semibold text-stone-300 hover:bg-white/10 hover:text-white sm:px-3"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        {/* Toast & Error */}
        {toast && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 sm:px-4 sm:py-3 sm:text-sm"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="min-w-0 break-words">{toast}</span>
          </div>
        )}
        {actionError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800 sm:px-4 sm:py-3 sm:text-sm"
          >
            {actionError}
          </div>
        )}

        {/* Store Status + Real Summary Counts */}
        <div className="mb-5 grid grid-cols-2 gap-2.5 sm:mb-6 sm:grid-cols-5 sm:gap-3">
          <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-[#E8DFD3] bg-white p-3.5 sm:col-span-1 sm:flex-col sm:items-start sm:p-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-stone-500 sm:text-xs">Status Warung</p>
              <p
                className={`mt-0.5 text-base font-extrabold ${
                  settings.isOpen ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {settings.isOpen ? "BUKA" : "TUTUP"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleStoreOpen}
              className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-bold transition ${
                settings.isOpen
                  ? "bg-stone-100 text-stone-700 hover:bg-red-50 hover:text-red-700"
                  : "bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              {settings.isOpen ? "Tutup Sementara" : "Buka Warung"}
            </button>
          </div>

          <div className="rounded-2xl border border-[#E8DFD3] bg-white p-3 sm:p-4">
            <p className="text-[11px] font-semibold text-stone-500 sm:text-xs">Total Menu</p>
            <p className="mt-0.5 font-display text-xl font-extrabold text-[#1C1412] sm:mt-1 sm:text-2xl">
              {stats.total}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8DFD3] bg-white p-3 sm:p-4">
            <p className="text-[11px] font-semibold text-stone-500 sm:text-xs">Tersedia</p>
            <p className="mt-0.5 font-display text-xl font-extrabold text-emerald-700 sm:mt-1 sm:text-2xl">
              {stats.available}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8DFD3] bg-white p-3 sm:p-4">
            <p className="text-[11px] font-semibold text-stone-500 sm:text-xs">Stok Habis</p>
            <p className="mt-0.5 font-display text-xl font-extrabold text-red-700 sm:mt-1 sm:text-2xl">
              {stats.outOfStock}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8DFD3] bg-white p-3 sm:p-4">
            <p className="text-[11px] font-semibold text-stone-500 sm:text-xs">Ada Foto</p>
            <p className="mt-0.5 font-display text-xl font-extrabold text-amber-700 sm:mt-1 sm:text-2xl">
              {stats.withPhoto}
              <span className="text-xs font-semibold text-stone-400 sm:text-sm">/{stats.total}</span>
            </p>
          </div>
        </div>

        {/* Desktop Navigation Tabs (Mobile uses fixed bottom nav) */}
        <div
          className="no-scrollbar mb-6 hidden gap-2 overflow-x-auto border-b border-[#E8DFD3] pb-3 sm:flex"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "menus"}
            onClick={() => setActiveTab("menus")}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              activeTab === "menus"
                ? "bg-red-700 text-white"
                : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300"
            }`}
          >
            <UtensilsCrossed className="h-4 w-4" />
            Kelola Menu
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "orders"}
            onClick={() => setActiveTab("orders")}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              activeTab === "orders"
                ? "bg-red-700 text-white"
                : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Riwayat Pesanan
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "categories"}
            onClick={() => setActiveTab("categories")}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              activeTab === "categories"
                ? "bg-red-700 text-white"
                : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300"
            }`}
          >
            <FolderOpen className="h-4 w-4" />
            Kategori ({categories.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "settings"}
            onClick={() => setActiveTab("settings")}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
              activeTab === "settings"
                ? "bg-red-700 text-white"
                : "border border-[#E5DBCE] bg-white text-stone-700 hover:border-red-300"
            }`}
          >
            <Settings className="h-4 w-4" />
            Pengaturan Warung
          </button>
        </div>

        {/* TAB 1: KELOLA MENU */}
        {activeTab === "menus" && (
          <section className="space-y-3.5 sm:space-y-4">
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E8DFD3] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama menu..."
                    className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Filter kategori"
                    className="min-w-0 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="all">Semua Kategori</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={photoFilter}
                    onChange={(e) => setPhotoFilter(e.target.value as PhotoFilter)}
                    aria-label="Filter foto"
                    className="min-w-0 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="all">Semua Foto</option>
                    <option value="without-photo">Belum Ada Foto</option>
                    <option value="with-photo">Sudah Ada Foto</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingMenu(null);
                  setModalOpen(true);
                }}
                className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Menu</span>
              </button>
            </div>

            {filteredMenus.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
                <p className="text-sm font-semibold text-stone-700">
                  Tidak ada menu yang cocok dengan filter ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredMenus.map((menu) => (
                  <div
                    key={menu.id}
                    className={`flex items-start gap-3 overflow-hidden rounded-2xl border bg-white p-3.5 sm:gap-3.5 sm:p-4 ${
                      menu.isAvailable ? "border-[#E8DFD3]" : "border-stone-200 bg-stone-50/70"
                    }`}
                  >
                    {/* Thumbnail / Quick Photo Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMenu(menu);
                        setModalOpen(true);
                      }}
                      title="Klik untuk upload atau ganti foto"
                      className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-100 text-stone-400 transition hover:border-red-400 hover:text-red-700 sm:h-20 sm:w-20"
                    >
                      {menu.imageUrl ? (
                        <img
                          src={menu.imageUrl}
                          alt={menu.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <>
                          <ImageIcon className="h-5 w-5" />
                          <span className="mt-1 text-[10px] font-semibold leading-tight">
                            Pasang Foto
                          </span>
                        </>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-stone-500">
                            {categoryNameMap.get(menu.categoryId) || "Tanpa Kategori"}
                          </span>
                          <h3 className="truncate text-sm font-bold text-[#1C1412] sm:text-base">
                            {menu.name}
                          </h3>
                        </div>
                        <span className="shrink-0 whitespace-nowrap text-sm font-extrabold text-red-700">
                          {formatRupiah(menu.price)}
                        </span>
                      </div>

                      {menu.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-stone-500">
                          {menu.description}
                        </p>
                      )}

                      {menu.variants.length > 0 && (
                        <p className="mt-1 truncate text-[11px] font-semibold text-amber-800">
                          Varian: {menu.variants.join(" / ")}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(menu)}
                          className={`min-h-[38px] rounded-lg px-2.5 text-xs font-bold transition ${
                            menu.isAvailable
                              ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "bg-red-100 text-red-800 hover:bg-red-200"
                          }`}
                        >
                          {menu.isAvailable ? "Tersedia" : "Habis"}
                        </button>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMenu(menu);
                              setModalOpen(true);
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-200 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMenu(menu)}
                            aria-label={`Hapus ${menu.name}`}
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ORDERS */}
        {activeTab === "orders" && (
          <OrdersTab
            initialOrders={orders}
            onToast={showToast}
            onError={setActionError}
          />
        )}

        {/* TAB 3: KATEGORI */}
        {activeTab === "categories" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleAddCategory}
              className="h-fit space-y-3.5 rounded-2xl border border-[#E8DFD3] bg-white p-5"
            >
              <h2 className="font-display text-base font-extrabold text-[#1C1412]">
                Tambah Kategori Baru
              </h2>
              <div>
                <label
                  htmlFor="new-cat-name"
                  className="mb-1 block text-xs font-semibold text-stone-700"
                >
                  Nama Kategori
                </label>
                <input
                  id="new-cat-name"
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Contoh: Paket Keluarga"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="new-cat-sub"
                  className="mb-1 block text-xs font-semibold text-stone-700"
                >
                  Keterangan Singkat (opsional)
                </label>
                <input
                  id="new-cat-sub"
                  type="text"
                  value={newCatSubtitle}
                  onChange={(e) => setNewCatSubtitle(e.target.value)}
                  placeholder="Contoh: Cocok untuk 4-5 orang"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800"
              >
                <Plus className="h-4 w-4" />
                Simpan Kategori
              </button>
            </form>

            <div className="space-y-2.5 lg:col-span-2">
              {categories.map((cat, idx) => {
                const count = menus.filter((m) => m.categoryId === cat.id).length;
                const isEditing = editingCatId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-[#E8DFD3] bg-white p-4"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-[#1C1412]"
                        />
                        <input
                          type="text"
                          value={editingCatSubtitle}
                          onChange={(e) => setEditingCatSubtitle(e.target.value)}
                          placeholder="Keterangan singkat"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-700"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveCategoryEdit(cat.id)}
                            className="rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-800"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#1C1412] sm:text-base">
                            {cat.name}
                          </h3>
                          {cat.subtitle && (
                            <p className="text-xs text-stone-500">{cat.subtitle}</p>
                          )}
                          <p className="mt-1 text-xs font-semibold text-stone-400">
                            {count} menu
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-stone-100 pt-2.5 sm:border-0 sm:pt-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveCategory(cat.id, "up")}
                            aria-label={`Naikkan urutan ${cat.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-35 sm:h-9 sm:w-9 sm:rounded-lg"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => handleMoveCategory(cat.id, "down")}
                            aria-label={`Turunkan urutan ${cat.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-35 sm:h-9 sm:w-9 sm:rounded-lg"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditingCatName(cat.name);
                              setEditingCatSubtitle(cat.subtitle || "");
                            }}
                            aria-label={`Edit ${cat.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 sm:h-9 sm:w-9 sm:rounded-lg"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            aria-label={`Hapus ${cat.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:h-9 sm:w-9 sm:rounded-lg"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: PENGATURAN WARUNG */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl space-y-5 rounded-2xl border border-[#E8DFD3] bg-white p-5 sm:p-6"
          >
            <h2 className="font-display text-lg font-extrabold text-[#1C1412]">
              Informasi &amp; Pengaturan Warung
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Nama Warung
                </label>
                <input
                  id="set-name"
                  type="text"
                  required
                  value={settingsForm.storeName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="set-wa" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Nomor WhatsApp Order
                </label>
                <input
                  id="set-wa"
                  type="text"
                  required
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                  }
                  placeholder="081335257313"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-tagline" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Tagline
                </label>
                <input
                  id="set-tagline"
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-hours" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Jam Buka
                </label>
                <input
                  id="set-hours"
                  type="text"
                  value={settingsForm.openHours}
                  onChange={(e) => setSettingsForm({ ...settingsForm, openHours: e.target.value })}
                  placeholder="Contoh: Setiap hari 10.00 - 21.00"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-maps" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Link Google Maps
                </label>
                <input
                  id="set-maps"
                  type="url"
                  value={settingsForm.mapsUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, mapsUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-address" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                  Alamat Singkat
                </label>
                <input
                  id="set-address"
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-stone-200 pt-4">
              <label htmlFor="set-pass" className="mb-1.5 block text-sm font-semibold text-[#1C1412]">
                Ubah Password Admin <span className="font-normal text-stone-500">(kosongkan jika tidak ingin mengganti)</span>
              </label>
              <input
                id="set-pass"
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full max-w-sm rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-[46px] rounded-xl bg-red-700 px-6 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
          </form>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Admin Mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8DFD3] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="grid grid-cols-4">
          {(
            [
              { id: "menus", label: "Menu", icon: UtensilsCrossed },
              { id: "orders", label: "Pesanan", icon: ShoppingBag },
              { id: "categories", label: "Kategori", icon: FolderOpen },
              { id: "settings", label: "Toko", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-bold transition ${
                  active ? "text-red-700" : "text-stone-500 hover:text-stone-800"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-red-100 text-red-700" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <MenuFormModal
        open={modalOpen}
        editingMenu={editingMenu}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSaved={handleMenuSaved}
      />
    </div>
  );
}
