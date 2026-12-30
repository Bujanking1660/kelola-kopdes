-- ============================================================================
-- KopDes Kita - Data Simulasi (Seed)
-- Jalankan setelah schema.sql (dan disarankan setelah membuat akun demo)
-- ============================================================================

-- 1. 10 Produk Sembako
INSERT INTO public.products (name, unit, price, stock, is_active)
SELECT v.name, v.unit, v.price, v.stock, true
FROM (VALUES
  ('Beras Pulen Desa 5 kg', 'karung', 68000, 35),
  ('Minyak Goreng Sawit 2 L', 'pouch', 34000, 40),
  ('Gula Pasir Lokal 1 kg', 'bungkus', 17500, 50),
  ('Telur Ayam Negeri 1 kg', 'kg', 28000, 25),
  ('Tepung Terigu Serbaguna 1 kg', 'bungkus', 13000, 30),
  ('Garam Beryodium 500 g', 'bungkus', 4500, 60),
  ('Kecap Manis Kedelai 520 ml', 'botol', 19000, 24),
  ('Mie Instan Goreng (Isi 5)', 'pak', 15500, 45),
  ('Susu Kental Manis 370 g', 'kaleng', 12500, 32),
  ('Kopi Robusta Desa 200 g', 'bungkus', 22000, 20)
) AS v(name, unit, price, stock)
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE p.name = v.name
);

-- 2. Pengeluaran Operasional Contoh (untuk Laporan Terbuka)
INSERT INTO public.expenses (description, category, amount, created_at)
SELECT v.description, v.category, v.amount, v.created_at
FROM (VALUES
  ('Sewa & perawatan gudang desa bulan ini', 'Operasional', 450000, now() - interval '20 days'),
  ('Biaya angkut logistik sembako dari pasar induk', 'Transportasi', 175000, now() - interval '12 days'),
  ('Listrik, timbangan digital, & ATK koperasi', 'Operasional', 125000, now() - interval '5 days')
) AS v(description, category, amount, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM public.expenses e WHERE e.description = v.description
);

-- 3. Transaksi Contoh (terhubung ke akun anggota pertama yang tersedia)
DO $$
DECLARE
  v_member_id uuid;
  v_pengurus_id uuid;
  v_beras_id uuid;
  v_minyak_id uuid;
  v_gula_id uuid;
  v_order_id uuid;
BEGIN
  SELECT id INTO v_member_id FROM public.profiles WHERE role = 'anggota' ORDER BY created_at ASC LIMIT 1;
  IF v_member_id IS NULL THEN
    SELECT id INTO v_member_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;
  END IF;
  SELECT id INTO v_pengurus_id FROM public.profiles WHERE role = 'pengurus' ORDER BY created_at ASC LIMIT 1;

  IF v_member_id IS NOT NULL THEN
    -- Contoh Simpanan Anggota (jika belum ada)
    IF NOT EXISTS (SELECT 1 FROM public.savings WHERE user_id = v_member_id) THEN
      INSERT INTO public.savings (user_id, type, amount, note, recorded_by, created_at) VALUES
        (v_member_id, 'pokok', 100000, 'Simpanan pokok pendaftaran anggota', v_pengurus_id, now() - interval '35 days'),
        (v_member_id, 'wajib', 25000, 'Simpanan wajib bulan lalu', v_pengurus_id, now() - interval '30 days'),
        (v_member_id, 'wajib', 25000, 'Simpanan wajib bulan ini', v_pengurus_id, now() - interval '3 days'),
        (v_member_id, 'sukarela', 150000, 'Titipan tabungan panen', v_pengurus_id, now() - interval '2 days');
    END IF;

    -- Contoh Penawaran Hasil Panen (jika belum ada)
    IF NOT EXISTS (SELECT 1 FROM public.harvest_offers WHERE user_id = v_member_id) THEN
      INSERT INTO public.harvest_offers (user_id, commodity, quantity_kg, offer_price, status, reviewed_by, reviewed_at, created_at) VALUES
        (v_member_id, 'Gabah Kering Panen', 120, 720000, 'Diterima', v_pengurus_id, now() - interval '14 days', now() - interval '15 days'),
        (v_member_id, 'Jagung Pipil Kering', 80, 400000, 'Menunggu', NULL, NULL, now() - interval '1 day');
    END IF;

    -- Contoh Pesanan Sembako (jika belum ada)
    IF NOT EXISTS (SELECT 1 FROM public.orders WHERE user_id = v_member_id) THEN
      SELECT id INTO v_beras_id FROM public.products WHERE name LIKE 'Beras Pulen%' LIMIT 1;
      SELECT id INTO v_minyak_id FROM public.products WHERE name LIKE 'Minyak Goreng%' LIMIT 1;
      SELECT id INTO v_gula_id FROM public.products WHERE name LIKE 'Gula Pasir%' LIMIT 1;

      IF v_beras_id IS NOT NULL AND v_minyak_id IS NOT NULL AND v_gula_id IS NOT NULL THEN
        INSERT INTO public.orders (user_id, total_amount, created_at)
        VALUES (v_member_id, 187500, now() - interval '7 days')
        RETURNING id INTO v_order_id;

        INSERT INTO public.order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES
          (v_order_id, v_beras_id, 2, 68000, 136000),
          (v_order_id, v_minyak_id, 1, 34000, 34000),
          (v_order_id, v_gula_id, 1, 17500, 17500);
      END IF;
    END IF;
  END IF;
END $$;
