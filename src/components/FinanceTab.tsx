"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/whatsapp";
import type {
  FinanceEntry,
  FinancePaymentMethod,
  FinanceType,
} from "@/types/menu";

interface FinanceTabProps {
  initialEntries: FinanceEntry[];
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

type PeriodFilter = "today" | "7days" | "month" | "all";
type TypeFilter = "all" | FinanceType;
type MethodFilter = "all" | FinancePaymentMethod;

const INCOME_CATEGORIES = [
  "Penjualan Warung",
  "Pesanan WhatsApp",
  "Catering / Pesanan Besar",
  "Pemasukan Lainnya",
];

const EXPENSE_CATEGORIES = [
  "Belanja Bahan Baku",
  "Gas & Listrik",
  "Kemasan / Plastik",
  "Gaji Karyawan",
  "Ongkir / Transport",
  "Pengeluaran Lainnya",
];

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentMonthString(): string {
  return getTodayDateString().slice(0, 7);
}

function formatDateIndonesian(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dateObj.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function FinanceTab({
  initialEntries,
  onToast,
  onError,
}: FinanceTabProps) {
  const [entries, setEntries] = useState<FinanceEntry[]>(initialEntries);

  // Filters
  const [period, setPeriod] = useState<PeriodFilter>("month");
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthString());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("all");

  // Form state (create or edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<FinanceType>("income");
  const [entryDate, setEntryDate] = useState<string>(getTodayDateString());
  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState<FinancePaymentMethod>("Cash");
  const [amount, setAmount] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const categoryOptions =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: FinanceType) => {
    setType(nextType);
    const nextList =
      nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category)) {
      setCategory(nextList[0]);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setType("income");
    setEntryDate(getTodayDateString());
    setCategory(INCOME_CATEGORIES[0]);
    setPaymentMethod("Cash");
    setAmount("");
    setDescription("");
  };

  const startEdit = (entry: FinanceEntry) => {
    setEditingId(entry.id);
    setType(entry.type);
    setEntryDate(entry.entryDate);
    setCategory(entry.category);
    setPaymentMethod(entry.paymentMethod);
    setAmount(String(entry.amount));
    setDescription(entry.description);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onError("");

    const numericAmount = Math.round(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      onError("Nominal transaksi harus lebih dari Rp 0.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        entryDate,
        type,
        category: category.trim(),
        paymentMethod,
        amount: numericAmount,
        description: description.trim(),
      };

      const url = editingId
        ? `/api/admin/finance/${editingId}`
        : "/api/admin/finance";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { entry?: FinanceEntry; error?: string };

      if (!res.ok || !data.entry) {
        onError(data.error || "Gagal menyimpan catatan keuangan.");
        setSubmitting(false);
        return;
      }

      if (editingId) {
        setEntries((prev) =>
          prev
            .map((item) => (item.id === editingId ? data.entry! : item))
            .sort(
              (a, b) =>
                b.entryDate.localeCompare(a.entryDate) ||
                b.createdAt.localeCompare(a.createdAt)
            )
        );
        onToast("Catatan transaksi diperbarui.");
      } else {
        setEntries((prev) =>
          [data.entry!, ...prev].sort(
            (a, b) =>
              b.entryDate.localeCompare(a.entryDate) ||
              b.createdAt.localeCompare(a.createdAt)
          )
        );
        onToast(
          `${type === "income" ? "Pemasukan" : "Pengeluaran"} ${formatRupiah(numericAmount)} dicatat.`
        );
      }

      resetForm();
    } catch {
      onError("Terjadi kesalahan koneksi saat menyimpan transaksi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (entry: FinanceEntry) => {
    const label = entry.type === "income" ? "pemasukan" : "pengeluaran";
    if (
      !window.confirm(
        `Hapus catatan ${label} ${formatRupiah(entry.amount)} (${entry.category})?`
      )
    ) {
      return;
    }

    onError("");
    const res = await fetch(`/api/admin/finance/${entry.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setEntries((prev) => prev.filter((item) => item.id !== entry.id));
      if (editingId === entry.id) resetForm();
      onToast("Catatan transaksi dihapus.");
    } else {
      onError("Gagal menghapus catatan transaksi.");
    }
  };

  const filteredEntries = useMemo(() => {
    const today = getTodayDateString();
    const sevenDaysAgoDate = new Date();
    sevenDaysAgoDate.setDate(sevenDaysAgoDate.getDate() - 6);
    const sevenDaysAgo = `${sevenDaysAgoDate.getFullYear()}-${String(
      sevenDaysAgoDate.getMonth() + 1
    ).padStart(2, "0")}-${String(sevenDaysAgoDate.getDate()).padStart(2, "0")}`;

    return entries.filter((item) => {
      if (period === "today" && item.entryDate !== today) return false;
      if (period === "7days" && item.entryDate < sevenDaysAgo) return false;
      if (period === "month" && !item.entryDate.startsWith(selectedMonth)) return false;
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (methodFilter !== "all" && item.paymentMethod !== methodFilter) return false;
      return true;
    });
  }, [entries, period, selectedMonth, typeFilter, methodFilter]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let incomeCash = 0;
    let incomeQris = 0;
    let incomeTransfer = 0;

    for (const item of filteredEntries) {
      if (item.type === "income") {
        income += item.amount;
        incomeCount += 1;
        if (item.paymentMethod === "Cash") incomeCash += item.amount;
        if (item.paymentMethod === "QRIS") incomeQris += item.amount;
        if (item.paymentMethod === "Transfer") incomeTransfer += item.amount;
      } else {
        expense += item.amount;
        expenseCount += 1;
      }
    }

    return {
      income,
      expense,
      balance: income - expense,
      incomeCount,
      expenseCount,
      incomeCash,
      incomeQris,
      incomeTransfer,
    };
  }, [filteredEntries]);

  const handleExportCsv = () => {
    if (filteredEntries.length === 0) {
      onError("Tidak ada data transaksi pada periode ini untuk diekspor.");
      return;
    }

    const escapeCsv = (value: string | number) => {
      const str = String(value);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const header = [
      "Tanggal",
      "Jenis",
      "Kategori",
      "Metode Pembayaran",
      "Nominal (Rp)",
      "Keterangan",
    ];
    const rows = filteredEntries.map((item) => [
      item.entryDate,
      item.type === "income" ? "Pemasukan" : "Pengeluaran",
      item.category,
      item.paymentMethod,
      item.amount,
      item.description,
    ]);

    const csv = [
      header.join(","),
      ...rows.map((r) => r.map(escapeCsv).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const suffix = period === "month" ? selectedMonth : period;
    link.download = `keuangan-dapoer-rosita-${suffix}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast("Laporan CSV berhasil diunduh.");
  };

  const parsedAmount = Number(amount);

  return (
    <section className="space-y-4 sm:space-y-6">
      {/* Period & Export Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E8DFD3] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
            {(
              [
                { id: "today", label: "Hari Ini" },
                { id: "7days", label: "7 Hari" },
                { id: "month", label: "Bulan" },
                { id: "all", label: "Semua" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`min-h-[40px] rounded-xl px-2 text-xs font-bold transition sm:px-3.5 ${
                  period === tab.id
                    ? "bg-[#1A1210] text-white"
                    : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {period === "month" && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan laporan"
              className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-[#1C1412] focus:border-red-700 focus:outline-none sm:w-auto"
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 text-xs font-bold text-stone-700 hover:bg-stone-100 sm:w-auto"
        >
          <Download className="h-4 w-4" />
          Export CSV / Excel
        </button>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-stone-500 sm:text-xs">Pemasukan</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 sm:h-8 sm:w-8">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-1.5 truncate font-display text-lg font-extrabold text-emerald-700 sm:mt-2 sm:text-2xl">
            {formatRupiah(summary.income)}
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500 sm:mt-1 sm:text-xs">
            {summary.incomeCount} transaksi
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-stone-500 sm:text-xs">Pengeluaran</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700 sm:h-8 sm:w-8">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-1.5 truncate font-display text-lg font-extrabold text-red-700 sm:mt-2 sm:text-2xl">
            {formatRupiah(summary.expense)}
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500 sm:mt-1 sm:text-xs">
            {summary.expenseCount} transaksi
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E8DFD3] bg-white p-3.5 sm:col-span-1 sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-semibold text-stone-500 sm:text-xs">Saldo / Laba Bersih</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800 sm:h-8 sm:w-8">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`mt-1.5 font-display text-xl font-extrabold sm:mt-2 sm:text-2xl ${
              summary.balance >= 0 ? "text-[#1C1412]" : "text-red-700"
            }`}
          >
            {summary.balance < 0 ? "-" : ""}
            {formatRupiah(Math.abs(summary.balance))}
          </p>
          <p className="mt-1 text-[11px] text-stone-500 sm:text-xs">
            Cash {formatRupiah(summary.incomeCash)} · QRIS {formatRupiah(summary.incomeQris)}
            {summary.incomeTransfer > 0
              ? ` · Transfer ${formatRupiah(summary.incomeTransfer)}`
              : ""}
          </p>
        </div>
      </div>

      {/* Main Content: Form + List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Form Catat Transaksi */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-2xl border border-[#E8DFD3] bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold text-[#1C1412]">
              {editingId ? "Edit Catatan Transaksi" : "Catat Transaksi Baru"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-500 hover:bg-stone-100"
              >
                <X className="h-3.5 w-3.5" />
                Batal
              </button>
            )}
          </div>

          {/* Toggle Pemasukan / Pengeluaran */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-bold transition ${
                type === "income"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Pemasukan
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-bold transition ${
                type === "expense"
                  ? "border-red-700 bg-red-50 text-red-800"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Pengeluaran
            </button>
          </div>

          <div>
            <label
              htmlFor="fin-amount"
              className="mb-1 block text-xs font-semibold text-stone-700"
            >
              Nominal (Rp) <span className="text-red-600">*</span>
            </label>
            <input
              id="fin-amount"
              type="number"
              min={1}
              step={500}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 150000"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-semibold text-[#1C1412] focus:border-red-700 focus:outline-none"
            />
            {amount && Number.isFinite(parsedAmount) && parsedAmount > 0 && (
              <p className="mt-1 text-xs font-medium text-stone-500">
                {formatRupiah(parsedAmount)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fin-date"
                className="mb-1 block text-xs font-semibold text-stone-700"
              >
                Tanggal
              </label>
              <input
                id="fin-date"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="fin-method"
                className="mb-1 block text-xs font-semibold text-stone-700"
              >
                Metode Bayar
              </label>
              <select
                id="fin-method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as FinancePaymentMethod)
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="fin-category"
              className="mb-1 block text-xs font-semibold text-stone-700"
            >
              Kategori
            </label>
            <select
              id="fin-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none"
            >
              {categoryOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              {!categoryOptions.includes(category) && (
                <option value={category}>{category}</option>
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="fin-desc"
              className="mb-1 block text-xs font-semibold text-stone-700"
            >
              Keterangan <span className="font-normal text-stone-500">(opsional)</span>
            </label>
            <textarea
              id="fin-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === "income"
                  ? "Contoh: Rekap penjualan harian / pesanan Bu Ani"
                  : "Contoh: Belanja ayam 10 kg, minyak, dan cabai"
              }
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white transition disabled:opacity-60 ${
              type === "income"
                ? "bg-emerald-700 hover:bg-emerald-800"
                : "bg-red-700 hover:bg-red-800"
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>
              {submitting
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : type === "income"
                    ? "Catat Pemasukan"
                    : "Catat Pengeluaran"}
            </span>
          </button>
        </form>

        {/* Riwayat Transaksi */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E8DFD3] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-bold text-[#1C1412]">
              Riwayat Transaksi ({filteredEntries.length})
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                aria-label="Filter jenis transaksi"
                className="min-w-0 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 sm:w-auto sm:py-1.5"
              >
                <option value="all">Semua Jenis</option>
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
              </select>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as MethodFilter)}
                aria-label="Filter metode pembayaran"
                className="min-w-0 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 sm:w-auto sm:py-1.5"
              >
                <option value="all">Semua Metode</option>
                <option value="Cash">Cash</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
              <Wallet className="mx-auto h-9 w-9 text-stone-300" />
              <p className="mt-3 text-sm font-bold text-[#1C1412]">
                Belum ada catatan keuangan di periode ini
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Catat pemasukan harian atau belanja bahan lewat formulir di sebelah untuk mulai merekap keuangan warung.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredEntries.map((entry) => {
                const isIncome = entry.type === "income";
                return (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-3 rounded-2xl border bg-white p-4 ${
                      editingId === entry.id
                        ? "border-amber-500 ring-1 ring-amber-400/30"
                        : "border-[#E8DFD3]"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isIncome
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#1C1412]">
                            {entry.category}
                          </span>
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                            {entry.paymentMethod}
                          </span>
                        </div>
                        {entry.description && (
                          <p className="mt-0.5 text-xs text-stone-600">
                            {entry.description}
                          </p>
                        )}
                        <p className="mt-1 text-[11px] font-medium text-stone-400">
                          {formatDateIndonesian(entry.entryDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span
                        className={`text-sm font-extrabold sm:text-base ${
                          isIncome ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatRupiah(entry.amount)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          aria-label={`Edit transaksi ${entry.category}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry)}
                          aria-label={`Hapus transaksi ${entry.category}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
