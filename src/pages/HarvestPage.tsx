import { useEffect, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import type { HarvestOffer, HarvestStatus } from '../types/database';
import { EmptyState, LoadingState, StatusAlert } from '../components/StateViews';

const STATUS_BADGE: Record<HarvestStatus, string> = {
  Menunggu: 'bg-amber-100 text-amber-800',
  Diterima: 'bg-emerald-100 text-emerald-800',
  Ditolak: 'bg-red-100 text-red-800',
};

export function HarvestPage() {
  const { user, profile } = useAuth();
  const isPengurus = profile?.role === 'pengurus';

  const [offers, setOffers] = useState<HarvestOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [commodity, setCommodity] = useState('');
  const [quantityKg, setQuantityKg] = useState('');
  const [offerPrice, setOfferPrice] = useState('');

  const loadOffers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('harvest_offers')
      .select('*, profiles:user_id(full_name)')
      .order('created_at', { ascending: false });

    if (error) {
      setAlert({ type: 'error', message: 'Gagal memuat daftar penawaran hasil panen.' });
    } else {
      setOffers((data ?? []) as HarvestOffer[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOffers();
  }, [user?.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAlert(null);

    const qty = Number(quantityKg);
    const price = Number(offerPrice);
    if (Number.isNaN(qty) || qty <= 0) {
      setAlert({ type: 'error', message: 'Jumlah panen (kg) harus lebih dari 0.' });
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setAlert({ type: 'error', message: 'Harga tawaran tidak valid.' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('harvest_offers').insert({
      user_id: user.id,
      commodity: commodity.trim(),
      quantity_kg: qty,
      offer_price: Math.round(price),
      status: 'Menunggu',
    });
    setSubmitting(false);

    if (error) {
      setAlert({ type: 'error', message: error.message || 'Gagal mengirim penawaran panen.' });
      return;
    }

    setCommodity('');
    setQuantityKg('');
    setOfferPrice('');
    setAlert({ type: 'success', message: 'Penawaran hasil panen berhasil dikirim.' });
    await loadOffers();
  };

  const handleReview = async (id: string, status: 'Diterima' | 'Ditolak') => {
    if (!user) return;
    setAlert(null);
    const { error } = await supabase
      .from('harvest_offers')
      .update({
        status,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      setAlert({ type: 'error', message: 'Gagal memperbarui status panen.' });
      return;
    }

    setAlert({
      type: 'success',
      message:
        status === 'Diterima'
          ? 'Hasil panen diterima dan dicatat sebagai pengeluaran koperasi.'
          : 'Penawaran hasil panen ditolak.',
    });
    await loadOffers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Jual Hasil Panen</h1>
        <p className="text-sm text-slate-600">
          {isPengurus
            ? 'Tinjau penawaran hasil panen dari anggota koperasi.'
            : 'Tawarkan hasil panen Anda untuk dibeli oleh koperasi.'}
        </p>
      </div>

      {alert && <StatusAlert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">Ajukan Hasil Panen</h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="commodity" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Komoditas
            </label>
            <input
              id="commodity"
              type="text"
              required
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              placeholder="Gabah Kering"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div>
            <label htmlFor="quantityKg" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Jumlah (kg)
            </label>
            <input
              id="quantityKg"
              type="number"
              step="0.1"
              min="0.1"
              required
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              placeholder="50"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div>
            <label htmlFor="offerPrice" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Harga Tawaran Total (Rp)
            </label>
            <input
              id="offerPrice"
              type="number"
              min="1000"
              step="500"
              required
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              placeholder="300000"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#B91C1C] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-800 disabled:opacity-60 sm:w-auto"
            >
              {submitting ? 'Mengirim...' : 'Kirim Penawaran'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          {isPengurus ? 'Daftar Penawaran Masuk' : 'Riwayat Penawaran Saya'}
        </h2>

        {loading ? (
          <LoadingState message="Memuat data penawaran panen..." />
        ) : offers.length === 0 ? (
          <EmptyState
            title="Belum ada penawaran panen"
            description="Ajukan hasil panen melalui formulir di atas."
          />
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{offer.commodity}</h3>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-bold ${
                        STATUS_BADGE[offer.status]
                      }`}
                    >
                      {offer.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    <strong className="tabular-nums text-slate-900">{offer.quantity_kg} kg</strong>
                    {' · '}
                    <strong className="tabular-nums text-[#B91C1C]">
                      {formatRupiah(offer.offer_price)}
                    </strong>
                    {isPengurus && offer.profiles?.full_name
                      ? ` · ${offer.profiles.full_name}`
                      : ''}
                    {' · '}
                    {formatDate(offer.created_at)}
                  </p>
                </div>

                {isPengurus && offer.status === 'Menunggu' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReview(offer.id, 'Diterima')}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 sm:flex-none"
                    >
                      <Check className="h-4 w-4" />
                      Terima
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview(offer.id, 'Ditolak')}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800 hover:bg-red-100 sm:flex-none"
                    >
                      <X className="h-4 w-4" />
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
