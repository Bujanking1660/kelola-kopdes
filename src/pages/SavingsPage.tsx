import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, formatRupiah } from '../lib/format';
import type { Saving, SavingType } from '../types/database';
import { EmptyState, LoadingState, StatusAlert } from '../components/StateViews';

const SAVING_LABEL: Record<SavingType, string> = {
  pokok: 'Simpanan Pokok',
  wajib: 'Simpanan Wajib',
  sukarela: 'Simpanan Sukarela',
};

export function SavingsPage() {
  const { user } = useAuth();
  const [savings, setSavings] = useState<Saving[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSavings = async () => {
      if (!user) return;
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('savings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) {
        setError('Gagal memuat data simpanan.');
      } else {
        setSavings((data ?? []) as Saving[]);
      }
      setLoading(false);
    };
    loadSavings();
  }, [user?.id]);

  const totals = useMemo(() => {
    return savings.reduce(
      (acc, s) => {
        acc[s.type] += s.amount;
        acc.total += s.amount;
        return acc;
      },
      { pokok: 0, wajib: 0, sukarela: 0, total: 0 }
    );
  }, [savings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Simpanan Saya</h1>
        <p className="text-sm text-slate-600">
          Catatan simpanan pokok, wajib, dan sukarela milik Anda.
        </p>
      </div>

      {error && <StatusAlert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <LoadingState message="Memuat catatan simpanan..." />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-[#B91C1C] p-5 text-white">
              <span className="text-sm font-semibold text-red-100">Total Simpanan</span>
              <p className="mt-2 text-2xl font-bold tabular-nums">{formatRupiah(totals.total)}</p>
            </div>

            {(['pokok', 'wajib', 'sukarela'] as SavingType[]).map((t) => (
              <div key={t} className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-sm font-semibold text-slate-500">{SAVING_LABEL[t]}</span>
                <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                  {formatRupiah(totals[t])}
                </p>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Riwayat Setoran</h2>
            {savings.length === 0 ? (
              <EmptyState
                title="Belum ada catatan simpanan"
                description="Setoran simpanan yang dicatat oleh pengurus koperasi akan muncul di sini."
              />
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {savings.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {SAVING_LABEL[item.type]}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.note || 'Setoran simpanan anggota'} · {formatDate(item.created_at)}
                      </p>
                    </div>
                    <p className="text-base font-bold tabular-nums text-emerald-700">
                      +{formatRupiah(item.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
