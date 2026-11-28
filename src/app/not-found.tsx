import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
      <h1 className="font-display text-3xl font-extrabold text-[#1C1412]">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 text-sm text-stone-600">
        Halaman yang kamu cari tidak tersedia di Dapoer Rosita.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-800"
      >
        Kembali ke Daftar Menu
      </Link>
    </div>
  );
}
