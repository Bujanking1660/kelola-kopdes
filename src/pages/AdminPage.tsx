import { useEffect, useState, type FormEvent } from 'react';
import { Edit3 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import type { Expense, Product, Profile, Saving, SavingType } from '../types/database';
import { LoadingState, StatusAlert } from '../components/StateViews';
import { StockForecastPanel } from '../components/StockForecastPanel';

export function AdminPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [recentSavings, setRecentSavings] = useState<Saving[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'kelola' | 'prediksi'>('kelola');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodUnit, setProdUnit] = useState('kg');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('');

  const [savingUserId, setSavingUserId] = useState('');
  const [savingType, setSavingType] = useState<SavingType>('wajib');
  const [savingAmount, setSavingAmount] = useState('');
  const [savingNote, setSavingNote] = useState('');

  const [expDesc, setExpDesc] = useState('');
  const [expCategory, setExpCategory] = useState('Operasional');
  const [expAmount, setExpAmount] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    const [prodRes, memRes, expRes, savRes] = await Promise.all([
      supabase.from('products').select('*').order('name', { ascending: true }),
      supabase.from('profiles').select('*').order('full_name', { ascending: true }),
      supabase.from('expenses').select('*').order('created_at', { ascending: false }).limit(10),
      supabase
        .from('savings')
        .select('*, profiles:user_id(full_name)')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    if (!prodRes.error && prodRes.data) setProducts(prodRes.data as Product[]);
    if (!memRes.error && memRes.data) {
      const list = memRes.data as Profile[];
      setMembers(list);
      if (!savingUserId && list.length > 0) setSavingUserId(list[0].id);
    }
    if (!expRes.error && expRes.data) setExpenses(expRes.data as Expense[]);
    if (!savRes.error && savRes.data) setRecentSavings(savRes.data as Saving[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const resetProductForm = () => {
    setEditingId(null);
    setProdName('');
    setProdUnit('kg');
    setProdPrice('');
    setProdStock('');
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);

    const price = Number(prodPrice);
    const stock = Number(prodStock);
    if (price < 0 || stock < 0) {
      setAlert({ type: 'error', message: 'Harga dan stok tidak boleh bernilai negatif.' });
      return;
    }

    if (editingId) {
      const { error } = await supabase
        .from('products')
        .update({
          name: prodName.trim(),
          unit: prodUnit.trim(),
          price: Math.round(price),
          stock: Math.round(stock),
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingId);

      if (error) {
        setAlert({ type: 'error', message: error.message });
        return;
      }
      setAlert({ type: 'success', message: 'Produk sembako berhasil diperbarui.' });
    } else {
      const { error } = await supabase.from('products').insert({
        name: prodName.trim(),
        unit: prodUnit.trim(),
        price: Math.round(price),
        stock: Math.round(stock),
        is_active: true,
      });

      if (error) {
        setAlert({ type: 'error', message: error.message });
        return;
      }
      setAlert({ type: 'success', message: 'Produk sembako baru berhasil ditambahkan.' });
    }

    resetProductForm();
    await loadAdminData();
  };

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setProdName(p.name);
    setProdUnit(p.unit);
    setProdPrice(String(p.price));
    setProdStock(String(p.stock));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordSaving = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !savingUserId) return;
    setAlert(null);

    const amount = Number(savingAmount);
    if (amount <= 0) {
      setAlert({ type: 'error', message: 'Nominal simpanan harus lebih dari 0.' });
      return;
    }

    const { error } = await supabase.from('savings').insert({
      user_id: savingUserId,
      type: savingType,
      amount: Math.round(amount),
      note: savingNote.trim() || `Setoran simpanan ${savingType}`,
      recorded_by: user.id,
    });

    if (error) {
      setAlert({ type: 'error', message: error.message });
      return;
    }

    setSavingAmount('');
    setSavingNote('');
    setAlert({ type: 'success', message: 'Simpanan anggota berhasil dicatat.' });
    await loadAdminData();
  };

  const handleRecordExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAlert(null);

    const amount = Number(expAmount);
    if (amount <= 0) {
      setAlert({ type: 'error', message: 'Nominal pengeluaran harus lebih dari 0.' });
      return;
    }

    const { error } = await supabase.from('expenses').insert({
      description: expDesc.trim(),
      category: expCategory,
      amount: Math.round(amount),
      recorded_by: user.id,
    });

    if (error) {
      setAlert({ type: 'error', message: error.message });
      return;
    }

    setExpDesc('');
    setExpAmount('');
    setAlert({ type: 'success', message: 'Pengeluaran operasional berhasil dicatat.' });
    await loadAdminData();
  };

  if (loading) {
    return <LoadingState message="Memuat panel pengurus..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Koperasi</h1>
          <p className="text-sm text-slate-600">
            Kelola produk sembako, simpanan, pengeluaran, serta prediksi stok ML.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('kelola')}
            className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              activeTab === 'kelola'
                ? 'bg-[#B91C1C] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Operasional
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prediksi')}
            className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              activeTab === 'prediksi'
                ? 'bg-[#B91C1C] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Prediksi Stok (ML)
          </button>
        </div>
      </div>

      {alert && <StatusAlert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {activeTab === 'prediksi' ? (
        <StockForecastPanel products={products} />
      ) : (
        <>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          {editingId ? 'Ubah Produk Sembako' : 'Tambah Produk Sembako'}
        </h2>

        <form onSubmit={handleSaveProduct} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Nama Produk</label>
            <input
              type="text"
              required
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              placeholder="Beras Medium 5 kg"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Satuan</label>
            <input
              type="text"
              required
              value={prodUnit}
              onChange={(e) => setProdUnit(e.target.value)}
              placeholder="kg / liter / bungkus"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Harga (Rp)</label>
            <input
              type="number"
              min="0"
              required
              value={prodPrice}
              onChange={(e) => setProdPrice(e.target.value)}
              placeholder="65000"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Stok</label>
            <input
              type="number"
              min="0"
              required
              value={prodStock}
              onChange={(e) => setProdStock(e.target.value)}
              placeholder="20"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambah Produk'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetProductForm}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        <div className="mt-5 divide-y divide-slate-100 border-t border-slate-200">
          {products.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{p.name}</p>
                <p className="text-xs tabular-nums text-slate-500">
                  {formatRupiah(p.price)} / {p.unit} · Stok: {p.stock}
                </p>
              </div>
              <button
                type="button"
                onClick={() => startEditProduct(p)}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Ubah
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Catat Simpanan Anggota</h2>

          <form onSubmit={handleRecordSaving} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Anggota</label>
              <select
                value={savingUserId}
                onChange={(e) => setSavingUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Jenis</label>
                <select
                  value={savingType}
                  onChange={(e) => setSavingType(e.target.value as SavingType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
                >
                  <option value="pokok">Pokok</option>
                  <option value="wajib">Wajib</option>
                  <option value="sukarela">Sukarela</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Nominal (Rp)</label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={savingAmount}
                  onChange={(e) => setSavingAmount(e.target.value)}
                  placeholder="25000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Catatan</label>
              <input
                type="text"
                value={savingNote}
                onChange={(e) => setSavingNote(e.target.value)}
                placeholder="Simpanan wajib bulan ini"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800"
            >
              Simpan Catatan Simpanan
            </button>
          </form>

          {recentSavings.length > 0 && (
            <div className="mt-4 border-t border-slate-200 pt-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Simpanan Terbaru
              </h3>
              <ul className="mt-2 space-y-1.5">
                {recentSavings.slice(0, 4).map((sv) => (
                  <li key={sv.id} className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2 text-slate-700">
                      {sv.profiles?.full_name ?? 'Anggota'} · {sv.type} ({formatDate(sv.created_at)})
                    </span>
                    <span className="shrink-0 font-bold tabular-nums text-emerald-700">
                      +{formatRupiah(sv.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Catat Pengeluaran Operasional</h2>

          <form onSubmit={handleRecordExpense} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Keterangan</label>
              <input
                type="text"
                required
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Biaya angkut sembako"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Kategori</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
                >
                  <option value="Operasional">Operasional</option>
                  <option value="Transportasi">Transportasi</option>
                  <option value="Perawatan">Perawatan</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Nominal (Rp)</label>
                <input
                  type="number"
                  min="1000"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="100000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800"
            >
              Simpan Pengeluaran
            </button>
          </form>

          {expenses.length > 0 && (
            <div className="mt-4 border-t border-slate-200 pt-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Pengeluaran Terbaru
              </h3>
              <ul className="mt-2 space-y-1.5">
                {expenses.slice(0, 4).map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2 text-slate-700">
                      {ex.description} ({formatDate(ex.created_at)})
                    </span>
                    <span className="shrink-0 font-bold tabular-nums text-[#B91C1C]">
                      {formatRupiah(ex.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
        </>
      )}
    </div>
  );
}
