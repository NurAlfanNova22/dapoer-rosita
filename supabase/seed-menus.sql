-- ============================================================
-- DAPOER ROSITA — Seed 49 Menu dari Poster (Idempotent)
-- Aman dijalankan ulang: tidak menimpa menu atau foto yang sudah ada.
-- ============================================================

insert into public.menus (
  id, category_id, name, description, price, image_url, variant_label, variants, is_available, is_featured, sort_order
) values
  -- 1. Paket Hemat (+ Es Teh)
  ('menu-hemat-1', 'cat-paket-hemat', 'Paket Paha Bakar', 'Nasi, paha atas/bawah, tempe, sambal lalapan + es teh', 17000, null, 'Pilihan Bagian', '["Paha Atas","Paha Bawah"]'::jsonb, true, true, 1),
  ('menu-hemat-2', 'cat-paket-hemat', 'Paket Sayap Bakar', 'Nasi, sayap, tempe, sambal lalapan + es teh', 15000, null, '', '[]'::jsonb, true, false, 2),
  ('menu-hemat-3', 'cat-paket-hemat', 'Paket Lele Bakar/Goreng', 'Nasi, lele, tempe, sambal lalapan + es teh', 15000, null, 'Pilihan Olahan', '["Bakar","Goreng"]'::jsonb, true, true, 3),
  ('menu-hemat-4', 'cat-paket-hemat', 'Paket Dada Saos Fire', 'Nasi, dada saos fire + es teh', 20000, null, '', '[]'::jsonb, true, true, 4),
  ('menu-hemat-5', 'cat-paket-hemat', 'Paket Dada Saos BBQ', 'Nasi, dada saos BBQ + es teh', 19000, null, '', '[]'::jsonb, true, false, 5),
  ('menu-hemat-6', 'cat-paket-hemat', 'Paket Dada Geprek', 'Nasi, dada geprek sambal bawang + es teh', 18000, null, '', '[]'::jsonb, true, true, 6),
  ('menu-hemat-7', 'cat-paket-hemat', 'Paket Wings Saos Fire', 'Nasi, 1 sayap saos fire + es teh', 17000, null, '', '[]'::jsonb, true, false, 7),
  ('menu-hemat-8', 'cat-paket-hemat', 'Paket Wings Saos BBQ', 'Nasi, 1 sayap saos BBQ + es teh', 16000, null, '', '[]'::jsonb, true, false, 8),
  ('menu-hemat-9', 'cat-paket-hemat', 'Paket Dada Fried Chicken/Ori', 'Nasi, dada krispi, saos tomat + es teh', 17000, null, '', '[]'::jsonb, true, false, 9),

  -- 2. Paket Reguler
  ('menu-reguler-1', 'cat-paket-reguler', 'Nasi Paha Bakar', 'Nasi, paha atas/bawah, tempe, sambal lalapan', 15000, null, 'Pilihan Bagian', '["Paha Atas","Paha Bawah"]'::jsonb, true, false, 1),
  ('menu-reguler-2', 'cat-paket-reguler', 'Nasi Sayap Bakar', 'Nasi, sayap, tempe, sambal lalapan', 13000, null, '', '[]'::jsonb, true, false, 2),
  ('menu-reguler-3', 'cat-paket-reguler', 'Nasi Lele Bakar/Goreng', 'Nasi, lele, tempe, sambal lalapan', 13000, null, 'Pilihan Olahan', '["Bakar","Goreng"]'::jsonb, true, false, 3),
  ('menu-reguler-4', 'cat-paket-reguler', 'Nasi Dada Saos Fire', 'Nasi, dada crispy, saos fire', 18000, null, '', '[]'::jsonb, true, false, 4),
  ('menu-reguler-5', 'cat-paket-reguler', 'Nasi Dada Saos BBQ', 'Nasi, dada crispy, saos BBQ', 17000, null, '', '[]'::jsonb, true, false, 5),
  ('menu-reguler-6', 'cat-paket-reguler', 'Nasi Dada Geprek', 'Nasi, dada geprek, sambal bawang', 16000, null, '', '[]'::jsonb, true, false, 6),
  ('menu-reguler-7', 'cat-paket-reguler', 'Nasi Wings Saos Fire', 'Nasi, 1 sayap crispy, saos fire', 15000, null, '', '[]'::jsonb, true, false, 7),
  ('menu-reguler-8', 'cat-paket-reguler', 'Nasi Wings Saos BBQ', 'Nasi, 1 sayap crispy, saos BBQ', 14000, null, '', '[]'::jsonb, true, false, 8),
  ('menu-reguler-9', 'cat-paket-reguler', 'Nasi Dada Fried Chicken/Ori', 'Nasi, dada crispy, saos tomat', 15000, null, '', '[]'::jsonb, true, false, 9),

  -- 3. Menu Tanpa Nasi
  ('menu-tanpa-1', 'cat-tanpa-nasi', 'Ayam Bakar Paha', 'Ayam bakar + sambal + lalapan', 12000, null, 'Pilihan Bagian', '["Paha Atas","Paha Bawah"]'::jsonb, true, false, 1),
  ('menu-tanpa-2', 'cat-tanpa-nasi', 'Ayam Bakar Sayap', 'Sayap bakar + sambal + lalapan', 10000, null, '', '[]'::jsonb, true, false, 2),
  ('menu-tanpa-3', 'cat-tanpa-nasi', 'Lele Bakar/Goreng', 'Lele + sambal + lalapan', 10000, null, 'Pilihan Olahan', '["Bakar","Goreng"]'::jsonb, true, false, 3),
  ('menu-tanpa-4', 'cat-tanpa-nasi', 'Dada Saos Fire', 'Dada crispy dengan balutan saos fire', 15000, null, '', '[]'::jsonb, true, false, 4),
  ('menu-tanpa-5', 'cat-tanpa-nasi', 'Dada Saos BBQ', 'Dada crispy dengan balutan saos BBQ', 14000, null, '', '[]'::jsonb, true, false, 5),
  ('menu-tanpa-6', 'cat-tanpa-nasi', 'Dada Geprek', 'Dada geprek dengan sambal bawang', 14000, null, '', '[]'::jsonb, true, false, 6),
  ('menu-tanpa-7', 'cat-tanpa-nasi', 'Wings Saos Fire', '2 sayap saos fire', 19000, null, '', '[]'::jsonb, true, false, 7),
  ('menu-tanpa-8', 'cat-tanpa-nasi', 'Wings Saos BBQ', '2 sayap saos BBQ', 18000, null, '', '[]'::jsonb, true, false, 8),
  ('menu-tanpa-9', 'cat-tanpa-nasi', 'Dada Fried Chicken', 'Dada crispy + saos tomat', 13000, null, '', '[]'::jsonb, true, false, 9),

  -- 4. Menu Tusukan
  ('menu-tusukan-1', 'cat-tusukan', 'Sate Jerohan', 'Per tusuk', 5000, null, '', '[]'::jsonb, true, false, 1),
  ('menu-tusukan-2', 'cat-tusukan', 'Sate Kepala', 'Per tusuk', 4000, null, '', '[]'::jsonb, true, false, 2),
  ('menu-tusukan-3', 'cat-tusukan', 'Sate Sosis Jumbo', 'Per tusuk', 9000, null, '', '[]'::jsonb, true, false, 3),
  ('menu-tusukan-4', 'cat-tusukan', 'Sate Sosis Kecil', 'Per tusuk', 6000, null, '', '[]'::jsonb, true, false, 4),
  ('menu-tusukan-5', 'cat-tusukan', 'Sate Odeng', 'Per tusuk', 3000, null, '', '[]'::jsonb, true, false, 5),
  ('menu-tusukan-6', 'cat-tusukan', 'Sate Fishroll', 'Per tusuk', 3000, null, '', '[]'::jsonb, true, false, 6),
  ('menu-tusukan-7', 'cat-tusukan', 'Sate Tahu', 'Per tusuk', 2000, null, '', '[]'::jsonb, true, false, 7),
  ('menu-tusukan-8', 'cat-tusukan', 'Sate Usus', 'Per tusuk', 2000, null, '', '[]'::jsonb, true, false, 8),
  ('menu-tusukan-9', 'cat-tusukan', 'Sate Baso', 'Per tusuk', 3000, null, '', '[]'::jsonb, true, false, 9),

  -- 5. Menu Extra
  ('menu-extra-1', 'cat-extra', 'Tempe Goreng', 'Tambahan tempe goreng hangat', 1000, null, '', '[]'::jsonb, true, false, 1),
  ('menu-extra-2', 'cat-extra', 'Tempe Bakar', 'Tambahan tempe bakar bumbu', 1500, null, '', '[]'::jsonb, true, false, 2),
  ('menu-extra-3', 'cat-extra', 'Terong Goreng', 'Tambahan terong goreng', 1000, null, '', '[]'::jsonb, true, false, 3),
  ('menu-extra-4', 'cat-extra', 'Terong Bakar', 'Tambahan terong bakar', 1500, null, '', '[]'::jsonb, true, false, 4),
  ('menu-extra-5', 'cat-extra', 'Nasi Putih', '1 porsi nasi putih hangat', 5000, null, '', '[]'::jsonb, true, false, 5),
  ('menu-extra-6', 'cat-extra', 'Extra Sambal', 'Tambahan porsi sambal', 3000, null, '', '[]'::jsonb, true, false, 6),
  ('menu-extra-7', 'cat-extra', 'Extra Saos BBQ', 'Tambahan saos BBQ', 4000, null, '', '[]'::jsonb, true, false, 7),
  ('menu-extra-8', 'cat-extra', 'Extra Saos Fire', 'Tambahan saos fire pedas', 5000, null, '', '[]'::jsonb, true, false, 8),

  -- 6. Minuman
  ('menu-minuman-1', 'cat-minuman', 'Jeruk (Es/Hangat)', 'Perasan jeruk segar pilihan es atau hangat', 5000, null, 'Pilihan Sajian', '["Es","Hangat"]'::jsonb, true, false, 1),
  ('menu-minuman-2', 'cat-minuman', 'Teh (Es/Hangat)', 'Teh manis pilihan es atau hangat', 4000, null, 'Pilihan Sajian', '["Es","Hangat"]'::jsonb, true, false, 2),
  ('menu-minuman-3', 'cat-minuman', 'Kopi Hitam', 'Kopi hitam panas', 4000, null, '', '[]'::jsonb, true, false, 3),
  ('menu-minuman-4', 'cat-minuman', 'Air Mineral', 'Air mineral suhu ruang', 4000, null, '', '[]'::jsonb, true, false, 4),
  ('menu-minuman-5', 'cat-minuman', 'Air Mineral Dingin', 'Air mineral dingin', 5000, null, '', '[]'::jsonb, true, false, 5)
on conflict (id) do nothing;
