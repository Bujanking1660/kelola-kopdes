-- ============================================================================
-- KopDes Kita (Koperasi Desa Merah Putih) - Database Schema
-- Jalankan file ini di Supabase SQL Editor
-- ============================================================================

-- 1. TABEL PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT 'Warga Desa',
  role text NOT NULL DEFAULT 'anggota' CHECK (role IN ('anggota', 'pengurus')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. TABEL PRODUCTS (Sembako)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'pcs',
  price bigint NOT NULL CHECK (price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. TABEL ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_amount bigint NOT NULL CHECK (total_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. TABEL ORDER_ITEMS
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price bigint NOT NULL CHECK (unit_price >= 0),
  subtotal bigint NOT NULL CHECK (subtotal >= 0)
);

-- 5. TABEL HARVEST_OFFERS (Jual Hasil Panen)
CREATE TABLE IF NOT EXISTS public.harvest_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  commodity text NOT NULL,
  quantity_kg numeric(10, 2) NOT NULL CHECK (quantity_kg > 0),
  offer_price bigint NOT NULL CHECK (offer_price >= 0),
  status text NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Diterima', 'Ditolak')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. TABEL SAVINGS (Simpanan Anggota)
CREATE TABLE IF NOT EXISTS public.savings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('pokok', 'wajib', 'sukarela')),
  amount bigint NOT NULL CHECK (amount > 0),
  note text NOT NULL DEFAULT '',
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. TABEL EXPENSES (Pengeluaran Operasional Koperasi)
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  category text NOT NULL DEFAULT 'Operasional',
  amount bigint NOT NULL CHECK (amount > 0),
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- TRIGGER OTOMATIS PROFIL & PROTEKSI PERAN
-- ============================================================================

-- Pendaftar baru otomatis masuk ke profiles dengan role 'anggota'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1), 'Warga Desa'),
    'anggota'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Cegah perubahan kolom role dari frontend (client authenticated/anon)
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Peran tidak boleh diubah dari frontend';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- ============================================================================
-- HELPER & ROW LEVEL SECURITY (RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_pengurus()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'pengurus'
  );
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_pengurus());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policies: products (bisa dilihat semua user login, dikelola pengurus)
DROP POLICY IF EXISTS "products_select_all" ON public.products;
CREATE POLICY "products_select_all" ON public.products
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "products_manage_pengurus" ON public.products;
CREATE POLICY "products_manage_pengurus" ON public.products
  FOR ALL TO authenticated
  USING (public.is_pengurus())
  WITH CHECK (public.is_pengurus());

-- Policies: orders (anggota lihat miliknya, pengurus lihat semua)
DROP POLICY IF EXISTS "orders_select" ON public.orders;
CREATE POLICY "orders_select" ON public.orders
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_pengurus());

-- Policies: order_items
DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_pengurus())
    )
  );

-- Policies: harvest_offers
DROP POLICY IF EXISTS "harvest_select" ON public.harvest_offers;
CREATE POLICY "harvest_select" ON public.harvest_offers
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_pengurus());

DROP POLICY IF EXISTS "harvest_insert_own" ON public.harvest_offers;
CREATE POLICY "harvest_insert_own" ON public.harvest_offers
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'Menunggu');

DROP POLICY IF EXISTS "harvest_update_pengurus" ON public.harvest_offers;
CREATE POLICY "harvest_update_pengurus" ON public.harvest_offers
  FOR UPDATE TO authenticated
  USING (public.is_pengurus())
  WITH CHECK (public.is_pengurus());

-- Policies: savings
DROP POLICY IF EXISTS "savings_select" ON public.savings;
CREATE POLICY "savings_select" ON public.savings
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_pengurus());

DROP POLICY IF EXISTS "savings_insert_pengurus" ON public.savings;
CREATE POLICY "savings_insert_pengurus" ON public.savings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_pengurus());

-- Policies: expenses
DROP POLICY IF EXISTS "expenses_select_pengurus" ON public.expenses;
CREATE POLICY "expenses_select_pengurus" ON public.expenses
  FOR SELECT TO authenticated
  USING (public.is_pengurus());

DROP POLICY IF EXISTS "expenses_insert_pengurus" ON public.expenses;
CREATE POLICY "expenses_insert_pengurus" ON public.expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.is_pengurus());

-- ============================================================================
-- FUNGSI DATABASE (RPC)
-- ============================================================================

-- 1. Buat pesanan sembako + kurangi stok dalam 1 transaksi atomik
--    Harga selalu diambil dari tabel products, bukan dari frontend
CREATE OR REPLACE FUNCTION public.create_order(items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total bigint := 0;
  v_item jsonb;
  v_product record;
  v_qty integer;
  v_subtotal bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Silakan masuk terlebih dahulu';
  END IF;

  IF items IS NULL OR jsonb_typeof(items) <> 'array' OR jsonb_array_length(items) = 0 THEN
    RAISE EXCEPTION 'Keranjang belanja masih kosong';
  END IF;

  INSERT INTO public.orders (user_id, total_amount)
  VALUES (v_user_id, 0)
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(items)
  LOOP
    v_qty := (v_item ->> 'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah pesanan harus lebih dari 0';
    END IF;

    SELECT id, name, price, stock, is_active
    INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::uuid
    FOR UPDATE;

    IF NOT FOUND OR NOT v_product.is_active THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau tidak aktif';
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stok % tidak mencukupi (tersisa %)', v_product.name, v_product.stock;
    END IF;

    v_subtotal := v_product.price * v_qty;
    v_total := v_total + v_subtotal;

    UPDATE public.products
    SET stock = stock - v_qty, updated_at = now()
    WHERE id = v_product.id;

    INSERT INTO public.order_items (order_id, product_id, quantity, unit_price, subtotal)
    VALUES (v_order_id, v_product.id, v_qty, v_product.price, v_subtotal);
  END LOOP;

  UPDATE public.orders
  SET total_amount = v_total
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total
  );
END;
$$;

-- 2. Ringkasan Beranda (hanya mengembalikan total)
CREATE OR REPLACE FUNCTION public.get_dashboard_summary()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_members', (SELECT count(*) FROM public.profiles),
    'total_products', (SELECT count(*) FROM public.products WHERE is_active = true),
    'total_orders', (SELECT count(*) FROM public.orders)
  );
$$;

-- 3. Laporan Terbuka (agregat keuangan dari transaksi, simpanan tidak dihitung pemasukan)
CREATE OR REPLACE FUNCTION public.get_open_report()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_income bigint;
  v_harvest_expense bigint;
  v_operational_expense bigint;
  v_total_expense bigint;
  v_balance bigint;
  v_monthly jsonb;
BEGIN
  SELECT COALESCE(SUM(total_amount), 0) INTO v_income FROM public.orders;
  SELECT COALESCE(SUM(offer_price), 0) INTO v_harvest_expense FROM public.harvest_offers WHERE status = 'Diterima';
  SELECT COALESCE(SUM(amount), 0) INTO v_operational_expense FROM public.expenses;

  v_total_expense := v_harvest_expense + v_operational_expense;
  v_balance := v_income - v_total_expense;

  WITH months AS (
    SELECT date_trunc('month', now()) - (n || ' months')::interval AS m
    FROM generate_series(5, 0, -1) AS n
  ),
  inc AS (
    SELECT date_trunc('month', created_at) AS m, SUM(total_amount) AS amt
    FROM public.orders
    GROUP BY 1
  ),
  exp_op AS (
    SELECT date_trunc('month', created_at) AS m, SUM(amount) AS amt
    FROM public.expenses
    GROUP BY 1
  ),
  exp_harv AS (
    SELECT date_trunc('month', COALESCE(reviewed_at, created_at)) AS m, SUM(offer_price) AS amt
    FROM public.harvest_offers
    WHERE status = 'Diterima'
    GROUP BY 1
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'month', to_char(months.m, 'Mon YY'),
      'income', COALESCE(inc.amt, 0),
      'expense', COALESCE(exp_op.amt, 0) + COALESCE(exp_harv.amt, 0)
    ) ORDER BY months.m
  ), '[]'::jsonb)
  INTO v_monthly
  FROM months
  LEFT JOIN inc ON inc.m = months.m
  LEFT JOIN exp_op ON exp_op.m = months.m
  LEFT JOIN exp_harv ON exp_harv.m = months.m;

  RETURN jsonb_build_object(
    'total_income', v_income,
    'total_harvest_expense', v_harvest_expense,
    'total_operational_expense', v_operational_expense,
    'total_expense', v_total_expense,
    'balance', v_balance,
    'estimated_shu', GREATEST(v_balance, 0),
    'monthly', v_monthly
  );
END;
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_summary() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_open_report() TO authenticated, anon;
