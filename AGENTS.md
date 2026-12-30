Buatkan prototipe web app "KopDes Kita", aplikasi Koperasi Desa Merah Putih, untuk tugas kuliah bertema Asta Cita 6 (membangun dari desa dan dari bawah untuk pemerataan ekonomi dan pemberantasan kemiskinan).

STACK
- React + Vite + TypeScript + Tailwind CSS + React Router
- Supabase (database dan Auth) lewat @supabase/supabase-js
- Ikon: lucide-react
- Tanpa server backend tambahan

KEAMANAN DAN ENV
- .env.example berisi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY
- Pastikan .env masuk .gitignore
- Jangan pernah pakai secret key atau service_role key di frontend

PERAN DAN LOGIN
- Supabase Auth (email dan password)
- Peran: anggota dan pengurus
- Pendaftar baru otomatis menjadi anggota. Peran tidak boleh bisa diubah dari frontend
- Sediakan satu akun demo untuk tiap peran dan jelaskan cara membuatnya

HALAMAN DAN FITUR
1. Login dan daftar
2. Beranda: penjelasan singkat kaitan app dengan Asta Cita 6, ringkasan jumlah anggota, produk, dan transaksi
3. Katalog Sembako: daftar produk, harga, stok, pencarian, keranjang, pesan. Tolak jumlah yang melebihi stok
4. Jual Hasil Panen: anggota mengisi komoditas, jumlah (kg), dan harga tawaran. Pengurus menerima atau menolak. Status: Menunggu, Diterima, Ditolak
5. Simpanan: pokok, wajib, sukarela, dan riwayatnya
6. Laporan Terbuka: pemasukan, pengeluaran, saldo, grafik sederhana, estimasi SHU, dihitung dari data transaksi. Simpanan anggota tidak dihitung sebagai pemasukan. Pembelian hasil panen yang diterima dihitung sebagai pengeluaran
7. Khusus pengurus: tambah dan ubah produk, catat simpanan dan pengeluaran

DATABASE
- File SQL berisi tabel: profiles, products, orders, order_items, harvest_offers, savings, expenses
- Aktifkan Row Level Security di semua tabel: anggota hanya melihat data miliknya, pengurus melihat semua, produk bisa dilihat semua anggota
- Ringkasan beranda dan Laporan Terbuka diambil lewat fungsi database yang hanya mengembalikan total
- Pesanan dan pengurangan stok dilakukan dalam satu fungsi database. Harga diambil dari database, bukan dari frontend
- File seed SQL: 10 produk sembako dan beberapa transaksi contoh

DESAIN
- Mobile-first, tetap rapi di laptop
- Warna utama merah (#B91C1C), latar putih, teks abu gelap
- Navigasi bawah di HP, sidebar di desktop
- Huruf mudah dibaca, tombol besar, cocok untuk warga desa
- Seluruh teks berbahasa Indonesia, format Rupiah
- Sediakan tampilan loading, data kosong, dan pesan sukses/gagal
- Tampilkan label "Data simulasi"

CARA KERJA
1. Tampilkan rencana, struktur folder, dan skema database dulu, tunggu persetujuanku
2. Pandu aku membuat project Supabase dan menjalankan SQL langkah demi langkah
3. Kerjakan per halaman
4. Jalankan dan uji semua alur untuk kedua peran di browser, termasuk memastikan anggota tidak bisa melihat data anggota lain atau mengubah perannya
5. Buat README berisi cara menjalankan dan deploy ke Vercel, termasuk mengisi dua environment variable di sana