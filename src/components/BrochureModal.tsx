"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";

interface BrochureModalProps {
  open: boolean;
  onClose: () => void;
}

const POSTERS = [
  {
    id: "paket-hemat",
    label: "Paket Hemat",
    title: "Poster Paket Hemat (+ Es Teh)",
    src: "/posters/paket-hemat.jpg",
  },
  {
    id: "paket-reguler",
    label: "Paket Reguler",
    title: "Poster Paket Reguler",
    src: "/posters/paket-reguler.jpg",
  },
  {
    id: "satuan-minuman",
    label: "Satuan & Minuman",
    title: "Poster Menu Tanpa Nasi, Tusukan, Extra & Minuman",
    src: "/posters/menu-satuan-minuman.jpg",
  },
];

export default function BrochureModal({ open, onClose }: BrochureModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev + 1) % POSTERS.length);
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev - 1 + POSTERS.length) % POSTERS.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = POSTERS[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brochure-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-[#1A1210] text-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <h2
              id="brochure-modal-title"
              className="truncate font-display text-base font-extrabold text-white"
            >
              Brosur Menu Dapoer Rosita
            </h2>
            <p className="truncate text-[11px] text-stone-300">
              {current.title} ({activeIndex + 1}/{POSTERS.length})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup brosur menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Poster Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-black/25 p-2.5">
          {POSTERS.map((poster, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={poster.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`min-h-[38px] rounded-xl px-2 text-xs font-bold transition ${
                  active
                    ? "bg-red-700 text-white shadow-sm"
                    : "bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {poster.label}
              </button>
            );
          })}
        </div>

        {/* Poster Image Area */}
        <div className="relative flex flex-1 items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4">
          <img
            src={current.src}
            alt={current.title}
            className="max-h-[65dvh] w-auto max-w-full rounded-xl object-contain shadow-lg"
          />

          <button
            type="button"
            onClick={() =>
              setActiveIndex((prev) => (prev - 1 + POSTERS.length) % POSTERS.length)
            }
            aria-label="Poster sebelumnya"
            className="absolute left-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-md transition hover:bg-black/85"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => (prev + 1) % POSTERS.length)}
            aria-label="Poster berikutnya"
            className="absolute right-2.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-md transition hover:bg-black/85"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#1A1210] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <a
            href={current.src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-xs font-bold text-stone-100 hover:bg-white/20"
          >
            <ExternalLink className="h-4 w-4 text-amber-300" />
            Buka Ukuran Penuh
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl bg-red-700 px-4 text-xs font-bold text-white hover:bg-red-800"
          >
            Mulai Pilih Menu
          </button>
        </div>
      </div>
    </div>
  );
}
