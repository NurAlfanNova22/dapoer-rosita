import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const secretKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ""
).trim();

if (!url || !secretKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SECRET_KEY belum terisi di .env.local");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const categories = [
  { id: "cat-paket-hemat", name: "Paket Hemat (+ Es Teh)", subtitle: "Paket nasi lengkap sudah termasuk Es Teh", sort_order: 1 },
  { id: "cat-paket-reguler", name: "Paket Reguler", subtitle: "Menu paket nasi lengkap tanpa minuman", sort_order: 2 },
  { id: "cat-tanpa-nasi", name: "Menu Tanpa Nasi", subtitle: "Lauk satuan bakar, geprek, crispy, dan saos", sort_order: 3 },
  { id: "cat-tusukan", name: "Menu Tusukan", subtitle: "Aneka sate pelengkap", sort_order: 4 },
  { id: "cat-extra", name: "Menu Extra", subtitle: "Tambahan nasi, lalapan, sambal, dan saos", sort_order: 5 },
  { id: "cat-minuman", name: "Minuman", subtitle: "Minuman segar dingin dan hangat", sort_order: 6 },
];

const menus = [
  // Paket Hemat
  { id: "menu-hemat-1", category_id: "cat-paket-hemat", name: "Paket Paha Bakar", description: "Nasi, paha atas/bawah, tempe, sambal lalapan + es teh", price: 17000, image_url: null, variant_label: "Pilihan Bagian", variants: ["Paha Atas", "Paha Bawah"], is_available: true, is_featured: true, sort_order: 1 },
  { id: "menu-hemat-2", category_id: "cat-paket-hemat", name: "Paket Sayap Bakar", description: "Nasi, sayap, tempe, sambal lalapan + es teh", price: 15000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-hemat-3", category_id: "cat-paket-hemat", name: "Paket Lele Bakar/Goreng", description: "Nasi, lele, tempe, sambal lalapan + es teh", price: 15000, image_url: null, variant_label: "Pilihan Olahan", variants: ["Bakar", "Goreng"], is_available: true, is_featured: true, sort_order: 3 },
  { id: "menu-hemat-4", category_id: "cat-paket-hemat", name: "Paket Dada Saos Fire", description: "Nasi, dada saos fire + es teh", price: 20000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: true, sort_order: 4 },
  { id: "menu-hemat-5", category_id: "cat-paket-hemat", name: "Paket Dada Saos BBQ", description: "Nasi, dada saos BBQ + es teh", price: 19000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
  { id: "menu-hemat-6", category_id: "cat-paket-hemat", name: "Paket Dada Geprek", description: "Nasi, dada geprek sambal bawang + es teh", price: 18000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: true, sort_order: 6 },
  { id: "menu-hemat-7", category_id: "cat-paket-hemat", name: "Paket Wings Saos Fire", description: "Nasi, 1 sayap saos fire + es teh", price: 17000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 7 },
  { id: "menu-hemat-8", category_id: "cat-paket-hemat", name: "Paket Wings Saos BBQ", description: "Nasi, 1 sayap saos BBQ + es teh", price: 16000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 8 },
  { id: "menu-hemat-9", category_id: "cat-paket-hemat", name: "Paket Dada Fried Chicken/Ori", description: "Nasi, dada krispi, saos tomat + es teh", price: 17000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 9 },

  // Paket Reguler
  { id: "menu-reguler-1", category_id: "cat-paket-reguler", name: "Nasi Paha Bakar", description: "Nasi, paha atas/bawah, tempe, sambal lalapan", price: 15000, image_url: null, variant_label: "Pilihan Bagian", variants: ["Paha Atas", "Paha Bawah"], is_available: true, is_featured: false, sort_order: 1 },
  { id: "menu-reguler-2", category_id: "cat-paket-reguler", name: "Nasi Sayap Bakar", description: "Nasi, sayap, tempe, sambal lalapan", price: 13000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-reguler-3", category_id: "cat-paket-reguler", name: "Nasi Lele Bakar/Goreng", description: "Nasi, lele, tempe, sambal lalapan", price: 13000, image_url: null, variant_label: "Pilihan Olahan", variants: ["Bakar", "Goreng"], is_available: true, is_featured: false, sort_order: 3 },
  { id: "menu-reguler-4", category_id: "cat-paket-reguler", name: "Nasi Dada Saos Fire", description: "Nasi, dada crispy, saos fire", price: 18000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 4 },
  { id: "menu-reguler-5", category_id: "cat-paket-reguler", name: "Nasi Dada Saos BBQ", description: "Nasi, dada crispy, saos BBQ", price: 17000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
  { id: "menu-reguler-6", category_id: "cat-paket-reguler", name: "Nasi Dada Geprek", description: "Nasi, dada geprek, sambal bawang", price: 16000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 6 },
  { id: "menu-reguler-7", category_id: "cat-paket-reguler", name: "Nasi Wings Saos Fire", description: "Nasi, 1 sayap crispy, saos fire", price: 15000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 7 },
  { id: "menu-reguler-8", category_id: "cat-paket-reguler", name: "Nasi Wings Saos BBQ", description: "Nasi, 1 sayap crispy, saos BBQ", price: 14000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 8 },
  { id: "menu-reguler-9", category_id: "cat-paket-reguler", name: "Nasi Dada Fried Chicken/Ori", description: "Nasi, dada crispy, saos tomat", price: 15000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 9 },

  // Menu Tanpa Nasi
  { id: "menu-tanpa-1", category_id: "cat-tanpa-nasi", name: "Ayam Bakar Paha", description: "Ayam bakar + sambal + lalapan", price: 12000, image_url: null, variant_label: "Pilihan Bagian", variants: ["Paha Atas", "Paha Bawah"], is_available: true, is_featured: false, sort_order: 1 },
  { id: "menu-tanpa-2", category_id: "cat-tanpa-nasi", name: "Ayam Bakar Sayap", description: "Sayap bakar + sambal + lalapan", price: 10000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-tanpa-3", category_id: "cat-tanpa-nasi", name: "Lele Bakar/Goreng", description: "Lele + sambal + lalapan", price: 10000, image_url: null, variant_label: "Pilihan Olahan", variants: ["Bakar", "Goreng"], is_available: true, is_featured: false, sort_order: 3 },
  { id: "menu-tanpa-4", category_id: "cat-tanpa-nasi", name: "Dada Saos Fire", description: "Dada crispy dengan balutan saos fire", price: 15000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 4 },
  { id: "menu-tanpa-5", category_id: "cat-tanpa-nasi", name: "Dada Saos BBQ", description: "Dada crispy dengan balutan saos BBQ", price: 14000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
  { id: "menu-tanpa-6", category_id: "cat-tanpa-nasi", name: "Dada Geprek", description: "Dada geprek dengan sambal bawang", price: 14000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 6 },
  { id: "menu-tanpa-7", category_id: "cat-tanpa-nasi", name: "Wings Saos Fire", description: "2 sayap saos fire", price: 19000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 7 },
  { id: "menu-tanpa-8", category_id: "cat-tanpa-nasi", name: "Wings Saos BBQ", description: "2 sayap saos BBQ", price: 18000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 8 },
  { id: "menu-tanpa-9", category_id: "cat-tanpa-nasi", name: "Dada Fried Chicken", description: "Dada crispy + saos tomat", price: 13000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 9 },

  // Menu Tusukan
  { id: "menu-tusukan-1", category_id: "cat-tusukan", name: "Sate Jerohan", description: "Per tusuk", price: 5000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 1 },
  { id: "menu-tusukan-2", category_id: "cat-tusukan", name: "Sate Kepala", description: "Per tusuk", price: 4000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-tusukan-3", category_id: "cat-tusukan", name: "Sate Sosis Jumbo", description: "Per tusuk", price: 9000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 3 },
  { id: "menu-tusukan-4", category_id: "cat-tusukan", name: "Sate Sosis Kecil", description: "Per tusuk", price: 6000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 4 },
  { id: "menu-tusukan-5", category_id: "cat-tusukan", name: "Sate Odeng", description: "Per tusuk", price: 3000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
  { id: "menu-tusukan-6", category_id: "cat-tusukan", name: "Sate Fishroll", description: "Per tusuk", price: 3000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 6 },
  { id: "menu-tusukan-7", category_id: "cat-tusukan", name: "Sate Tahu", description: "Per tusuk", price: 2000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 7 },
  { id: "menu-tusukan-8", category_id: "cat-tusukan", name: "Sate Usus", description: "Per tusuk", price: 2000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 8 },
  { id: "menu-tusukan-9", category_id: "cat-tusukan", name: "Sate Baso", description: "Per tusuk", price: 3000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 9 },

  // Menu Extra
  { id: "menu-extra-1", category_id: "cat-extra", name: "Tempe Goreng", description: "Tambahan tempe goreng hangat", price: 1000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 1 },
  { id: "menu-extra-2", category_id: "cat-extra", name: "Tempe Bakar", description: "Tambahan tempe bakar bumbu", price: 1500, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-extra-3", category_id: "cat-extra", name: "Terong Goreng", description: "Tambahan terong goreng", price: 1000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 3 },
  { id: "menu-extra-4", category_id: "cat-extra", name: "Terong Bakar", description: "Tambahan terong bakar", price: 1500, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 4 },
  { id: "menu-extra-5", category_id: "cat-extra", name: "Nasi Putih", description: "1 porsi nasi putih hangat", price: 5000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
  { id: "menu-extra-6", category_id: "cat-extra", name: "Extra Sambal", description: "Tambahan porsi sambal", price: 3000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 6 },
  { id: "menu-extra-7", category_id: "cat-extra", name: "Extra Saos BBQ", description: "Tambahan saos BBQ", price: 4000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 7 },
  { id: "menu-extra-8", category_id: "cat-extra", name: "Extra Saos Fire", description: "Tambahan saos fire pedas", price: 5000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 8 },

  // Minuman
  { id: "menu-minuman-1", category_id: "cat-minuman", name: "Jeruk (Es/Hangat)", description: "Perasan jeruk segar pilihan es atau hangat", price: 5000, image_url: null, variant_label: "Pilihan Sajian", variants: ["Es", "Hangat"], is_available: true, is_featured: false, sort_order: 1 },
  { id: "menu-minuman-2", category_id: "cat-minuman", name: "Teh (Es/Hangat)", description: "Teh manis pilihan es atau hangat", price: 4000, image_url: null, variant_label: "Pilihan Sajian", variants: ["Es", "Hangat"], is_available: true, is_featured: false, sort_order: 2 },
  { id: "menu-minuman-3", category_id: "cat-minuman", name: "Kopi Hitam", description: "Kopi hitam panas", price: 4000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 3 },
  { id: "menu-minuman-4", category_id: "cat-minuman", name: "Air Mineral", description: "Air mineral suhu ruang", price: 4000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 4 },
  { id: "menu-minuman-5", category_id: "cat-minuman", name: "Air Mineral Dingin", description: "Air mineral dingin", price: 5000, image_url: null, variant_label: "", variants: [], is_available: true, is_featured: false, sort_order: 5 },
];

const catRes = await supabase
  .from("categories")
  .upsert(categories, { onConflict: "id", ignoreDuplicates: true });
if (catRes.error) {
  console.error("Gagal seed categories:", catRes.error.message);
  process.exit(1);
}

const menuRes = await supabase
  .from("menus")
  .upsert(menus, { onConflict: "id", ignoreDuplicates: true });
if (menuRes.error) {
  console.error("Gagal seed menus:", menuRes.error.message);
  process.exit(1);
}

const { count } = await supabase.from("menus").select("id", { count: "exact", head: true });
console.log(`SEED_OK: Total menu di Supabase sekarang = ${count}`);
