"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi. Coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF6F0] px-4 py-8">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-5 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-red-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Halaman Menu
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-sm">
          <div className="bg-[#1A1210] px-5 py-4 text-white sm:px-6 sm:py-5">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Logo Dapoer Rosita"
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold">Admin Dapoer Rosita</h1>
                <p className="text-xs text-stone-300">Kelola menu, foto &amp; keuangan</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
            <div>
              <label
                htmlFor="admin-username"
                className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-semibold text-[#1C1412]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-[#1C1412] placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "Memeriksa..." : "Masuk Halaman Admin"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
