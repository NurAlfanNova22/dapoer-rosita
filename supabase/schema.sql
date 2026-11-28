-- ============================================================
-- DAPOER ROSITA — Supabase PostgreSQL Schema & Storage Setup
-- Jalankan seluruh script ini 1x di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tabel Pengaturan Warung (singleton id = 1)
create table if not exists public.settings (
  id integer primary key check (id = 1),
  store_name text not null,
  tagline text not null default '',
  whatsapp_number text not null,
  maps_url text not null default '',
  address text not null default '',
  open_hours text not null default '',
  delivery_fee_text text not null default '',
  is_open boolean not null default true
);

-- 2. Tabel Admin
create table if not exists public.admins (
  id bigint generated always as identity primary key,
  username text unique not null,
  password_hash text not null,
  salt text not null
);

-- 3. Tabel Kategori Menu
create table if not exists public.categories (
  id text primary key,
  name text not null,
  subtitle text not null default '',
  sort_order integer not null default 0
);

-- 4. Tabel Menu Makanan & Minuman
create table if not exists public.menus (
  id text primary key,
  category_id text not null references public.categories(id) on delete restrict,
  name text not null,
  description text not null default '',
  price integer not null check (price >= 0),
  image_url text,
  variant_label text not null default '',
  variants jsonb not null default '[]'::jsonb,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0
);

create index if not exists idx_menus_category on public.menus(category_id, sort_order);

-- 5. Tabel Pencatatan Keuangan
create table if not exists public.finance_entries (
  id text primary key,
  entry_date date not null,
  type text not null check (type in ('income', 'expense')),
  category text not null,
  payment_method text not null default 'Cash' check (payment_method in ('Cash', 'QRIS', 'Transfer')),
  amount integer not null check (amount >= 0),
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_finance_date on public.finance_entries(entry_date desc, created_at desc);

-- ============================================================
-- Row Level Security (RLS)
-- Server Next.js memakai SUPABASE_SECRET_KEY / SERVICE_ROLE_KEY
-- sehingga seluruh akses tulis terlindungi di server.
-- ============================================================
alter table public.settings enable row level security;
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.menus enable row level security;
alter table public.finance_entries enable row level security;

-- ============================================================
-- Data Awal: Pengaturan Warung & 6 Kategori
-- (Tabel menus dibiarkan kosong agar bisa ditambah manual + foto)
-- ============================================================
insert into public.settings (
  id, store_name, tagline, whatsapp_number, maps_url, address, open_hours, delivery_fee_text, is_open
) values (
  1,
  'Dapoer Rosita',
  'Makan Enak Bukan Sekedar Kenyang',
  '081335257313',
  'https://maps.app.goo.gl/GtvGv8veJsBX2BgG8',
  'Srengat, Blitar (lihat Google Maps)',
  'Buka Setiap Hari',
  '',
  true
) on conflict (id) do nothing;

insert into public.categories (id, name, subtitle, sort_order) values
  ('cat-paket-hemat', 'Paket Hemat (+ Es Teh)', 'Paket nasi lengkap sudah termasuk Es Teh', 1),
  ('cat-paket-reguler', 'Paket Reguler', 'Menu paket nasi lengkap tanpa minuman', 2),
  ('cat-tanpa-nasi', 'Menu Tanpa Nasi', 'Lauk satuan bakar, geprek, crispy, dan saos', 3),
  ('cat-tusukan', 'Menu Tusukan', 'Aneka sate pelengkap', 4),
  ('cat-extra', 'Menu Extra', 'Tambahan nasi, lalapan, sambal, dan saos', 5),
  ('cat-minuman', 'Minuman', 'Minuman segar dingin dan hangat', 6)
on conflict (id) do nothing;

-- ============================================================
-- Supabase Storage Bucket untuk Foto Menu (Public Read)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read menu images" on storage.objects;
create policy "Public read menu images"
  on storage.objects for select
  using (bucket_id = 'menu-images');
