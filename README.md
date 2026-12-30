# KopDes Kita — Koperasi Desa Merah Putih

Prototipe aplikasi web **KopDes Kita** untuk tugas kuliah bertema **Asta Cita 6** (*membangun dari desa dan dari bawah untuk pemerataan ekonomi dan pemberantasan kemiskinan*).

> **Catatan:** Aplikasi ini menampilkan label **Data simulasi** untuk keperluan demo dan pembelajaran.

## Fitur Utama

1. **Autentikasi & Peran (`anggota` dan `pengurus`)**
   - Masuk dan daftar menggunakan email & kata sandi (Supabase Auth).
   - Pendaftar baru otomatis mendapat peran `anggota`. Peran tidak dapat diubah dari frontend.
2. **Beranda**
   - Penjelasan kaitan koperasi dengan Asta Cita 6 serta ringkasan jumlah anggota, produk sembako, dan total transaksi dari fungsi database.
3. **Katalog Sembako**
   - Daftar produk, harga, stok, pencarian, keranjang belanja, dan pemesanan atomik di database (menolak pesanan melebihi stok dan menghitung harga dari database).
4. **Jual Hasil Panen**
   - Anggota dapat menawarkan hasil panen (komoditas, berat kg, harga tawaran). Pengurus dapat menerima atau menolak (`Menunggu`, `Diterima`, `Ditolak`).
5. **Simpanan**
   - Ringkasan dan riwayat simpanan `pokok`, `wajib`, dan `sukarela` milik anggota.
6. **Laporan Terbuka**
   - Transparansi pemasukan, pengeluaran, saldo, grafik 6 bulan terakhir, dan estimasi SHU dari transaksi tercatat. Simpanan anggota tidak dihitung sebagai pemasukan; pembelian panen berstatus `Diterima` dihitung sebagai pengeluaran.
7. **Kelola Koperasi (Khusus Pengurus)**
   - Tambah dan ubah produk sembako, catat simpanan anggota, serta catat pengeluaran operasional.

---

## Panduan Setup Supabase (Langkah demi Langkah)

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** → **New query**, salin isi file [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run**.
3. Buat 2 akun demo melalui halaman **Daftar** di aplikasi (atau **Authentication → Users** di Supabase Dashboard):
   - **Anggota**: `anggota@kopdes.id` / `Kopdes123!`
   - **Pengurus**: `pengurus@kopdes.id` / `Kopdes123!`
   *(Tips: untuk latihan, Anda bisa mematikan opsi "Confirm email" di **Authentication → Providers → Email** agar akun demo langsung aktif tanpa verifikasi email).*
4. Ubah peran akun pengurus menjadi `pengurus` melalui **SQL Editor**:
   ```sql
   UPDATE public.profiles
   SET role = 'pengurus', full_name = 'Pengurus Koperasi'
   WHERE id = (SELECT id FROM auth.users WHERE email = 'pengurus@kopdes.id');
   ```
5. Jalankan isi file [`supabase/seed.sql`](supabase/seed.sql) di **SQL Editor** untuk mengisi 10 produk sembako dan contoh transaksi simulasi.

---

## Menjalankan Secara Lokal

1. Pastikan Node.js (v18+) sudah terpasang.
2. Instal dependensi:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env` dan isi dengan nilai dari **Project Settings → API** di Supabase:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
   ```
   > **Penting:** Jangan pernah menaruh `service_role` key atau secret key di frontend.
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

---

## Deploy ke Vercel

1. Push repository ini ke GitHub (`.env` sudah dikecualikan oleh `.gitignore`).
2. Buka [Vercel](https://vercel.com), klik **Add New → Project**, lalu pilih repository Anda.
3. Pada bagian **Environment Variables**, tambahkan 2 variabel berikut:
   - `VITE_SUPABASE_URL` = URL project Supabase Anda
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = Publishable / Anon key Supabase Anda
4. Klik **Deploy**. File `vercel.json` sudah disertakan agar routing React Router berjalan mulus saat halaman di-refresh.
"# kelola-kopdes" 
