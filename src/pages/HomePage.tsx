import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Package,
  ShoppingBag,
  ShoppingBasket,
  Sprout,
  Users,
  Wallet,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { DashboardSummary } from '../types/database';
import { LoadingState, StatusAlert } from '../components/StateViews';

export function HomePage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSummary = async () => {
      setLoading(true);
      const { data, error: rpcError } = await supabase.rpc('get_dashboard_summary');
      if (rpcError) {
        setError('Gagal memuat ringkasan koperasi.');
      } else {
        setSummary(data as DashboardSummary);
      }
      setLoading(false);
    };
    loadSummary();
  }, []);

  const services = [
    {
      to: '/katalog',
      title: 'Belanja Sembako',
      desc: 'Lihat harga, stok, dan pesan kebutuhan pokok desa',
      icon: ShoppingBasket,
    },
    {
      to: '/panen',
      title: 'Jual Hasil Panen',
      desc: 'Tawarkan hasil tani langsung ke koperasi',
      icon: Sprout,
    },
    {
      to: '/simpanan',
      title: 'Simpanan Saya',
      desc: 'Cek simpanan pokok, wajib, dan sukarela',
      icon: Wallet,
    },
    {
      to: '/laporan',
      title: 'Laporan Terbuka',
      desc: 'Pantau kas koperasi dan estimasi SHU',
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-[#B91C1C] p-6 text-white sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-100">
          Asta Cita 6 · Data simulasi
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
          Koperasi Desa Merah Putih
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-red-50 sm:text-base">
          Membangun ekonomi dari desa dan dari bawah untuk pemerataan kesejahteraan warga serta
          pemberantasan kemiskinan melalui koperasi yang adil dan terbuka.
        </p>
      </section>

      {error && <StatusAlert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <LoadingState message="Memuat ringkasan koperasi..." />
      ) : (
        <section aria-label="Ringkasan Koperasi" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-sm font-semibold">Jumlah Anggota</span>
              <Users className="h-4 w-4 text-[#B91C1C]" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {summary?.total_members ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-sm font-semibold">Produk Sembako</span>
              <Package className="h-4 w-4 text-[#B91C1C]" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {summary?.total_products ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-sm font-semibold">Total Transaksi</span>
              <ShoppingBag className="h-4 w-4 text-[#B91C1C]" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {summary?.total_orders ?? 0}
            </p>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">Layanan Koperasi</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {services.map((svc) => {
            const Icon = svc.icon;
            return (
              <Link
                key={svc.to}
                to={svc.to}
                className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#B91C1C]"
              >
                <div className="rounded-lg bg-red-50 p-2.5 text-[#B91C1C]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{svc.title}</h3>
                  <p className="text-sm text-slate-600">{svc.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
