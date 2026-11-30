"use client";

import { useMemo, useState, useEffect } from "react";
import { Search, Trash2, MapPin, ExternalLink, Calendar, User, ShoppingBag } from "lucide-react";
import { formatRupiah } from "@/lib/whatsapp";
import type { Order } from "@/types/menu";

interface OrdersTabProps {
  initialOrders: Order[];
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

export default function OrdersTab({ initialOrders, onToast, onError }: OrdersTabProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");

  if (!isMounted) return null;

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (typeFilter !== "all" && o.orderType !== typeFilter) return false;
      if (paymentFilter !== "all" && o.paymentMethod !== paymentFilter) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        (o.address && o.address.toLowerCase().includes(q)) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, searchQuery, typeFilter, paymentFilter]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus riwayat pesanan ini?")) return;
    onError("");
    try {
      const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
      if (!res.ok) {
        onError("Gagal menghapus pesanan.");
        return;
      }
      setOrders((prev) => prev.filter((o) => o.id !== id));
      onToast("Pesanan berhasil dihapus.");
    } catch {
      onError("Gagal menghubungi server.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8DFD3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pemesan, menu, atau alamat..."
            className="w-full rounded-xl border border-stone-300 py-2.5 pl-10 pr-3 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter tipe pesanan"
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none sm:w-auto"
          >
            <option value="all">Semua Tipe</option>
            <option value="Diantar">Diantar</option>
            <option value="Diambil">Diambil</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter pembayaran"
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none sm:w-auto"
          >
            <option value="all">Semua Pembayaran</option>
            <option value="Cash">Cash</option>
            <option value="QRIS">QRIS</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-stone-300" />
          <p className="mt-3 text-sm font-semibold text-stone-700">
            Tidak ada riwayat pesanan yang ditemukan.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#E8DFD3] bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-display text-base font-bold text-[#1C1412]">
                    <User className="h-4 w-4 text-red-700" />
                    {order.customerName}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                      order.orderType === "Diantar"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-blue-100 text-blue-900"
                    }`}
                  >
                    {order.orderType}
                  </span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700">
                    {order.paymentMethod}
                  </span>
                </div>

                <div className="text-xs text-stone-600 space-y-1">
                  {order.orderType === "Diantar" && (
                    <>
                      <p className="flex items-start gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400 mt-0.5" />
                        <span><strong>Alamat:</strong> {order.address || "-"}</span>
                      </p>
                      {order.houseMarker && (
                        <p className="pl-5 text-stone-500">
                          <strong>Ciri rumah:</strong> {order.houseMarker}
                        </p>
                      )}
                      {order.mapsLink && (
                        <div className="pl-5">
                          <a
                            href={order.mapsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-red-700 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Buka Titik Maps
                          </a>
                        </div>
                      )}
                    </>
                  )}

                  <div className="mt-2 pt-2 border-t border-stone-100">
                    <p className="font-semibold text-stone-700 mb-1">Daftar Item:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {order.items.map((item, i) => (
                        <li key={i}>
                          {item.name} {item.variant ? `(${item.variant})` : ""} x{item.quantity} = {formatRupiah(item.price * item.quantity)}
                          {item.itemNote ? ` [Catatan: ${item.itemNote}]` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {order.notes && (
                    <p className="text-stone-500 italic mt-1">
                      Catatan pemesan: {order.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-stone-400 pt-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(order.createdAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 border-t border-stone-100 pt-3 sm:border-0 sm:pt-0">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-stone-500">Total Pesanan</p>
                  <p className="text-lg font-extrabold text-red-700">
                    {formatRupiah(order.totalAmount)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(order.id)}
                  aria-label="Hapus pesanan"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
