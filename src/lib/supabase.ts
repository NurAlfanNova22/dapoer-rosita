import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const MENU_IMAGES_BUCKET = "menu-images";

let cachedClient: SupabaseClient | null = null;

function cleanEnv(value?: string): string {
  return (value || "").trim().replace(/^["']|["']$/g, "");
}

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = cleanEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  );
  const secretKey = cleanEnv(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  if (!url || !secretKey) {
    throw new Error(
      "Konfigurasi Supabase belum diisi. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di file .env.local lalu restart npm run dev."
    );
  }

  if (!/^https?:\/\//i.test(url)) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL harus berupa Project URL yang diawali https:// (contoh: https://xxxx.supabase.co), bukan connection string postgresql://."
    );
  }

  cachedClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
