import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { formatRupiah } from '../lib/format';
import type { OpenReport } from '../types/database';
import { LoadingState, StatusAlert } from '../components/StateViews';

export function ReportPage() {
  const [report, setReport] = useState<OpenReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReport = async () => {
      setLoading(true);
      const { data, error: rpcError } = await supabase.rpc('get_open_report');
      if (rpcError) {
        setError('Gagal memuat laporan terbuka koperasi.');
      } else {
        setReport(data as OpenReport);
      }
      setLoading(false);
    };
    loadReport();
  }, []);

  const maxChartValue = Math.max(
    1,
    ...(report?.monthly ?? []).flatMap((m) => [m.income, m.expense])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Terbuka</h1>
        <p className="text-sm text-slate-600">
          Ringkasan pemasukan, pengeluaran, saldo kas, dan estimasi SHU koperasi.
        </p>
      </div>

      {error && <StatusAlert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <LoadingState message="Menghitung laporan keuangan..." />
      ) : (
        report && (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-sm font-semibold text-slate-500">Total Pemasukan</span>
                <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
                  {formatRupiah(report.total_income)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Penjualan sembako</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-sm font-semibold text-slate-500">Total Pengeluaran</span>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[#B91C1C]">
                  {formatRupiah(report.total_expense)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Panen {formatRupiah(report.total_harvest_expense)} + Operasional{' '}
                  {formatRupiah(report.total_operational_expense)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-sm font-semibold text-slate-500">Saldo Kas</span>
                <p
                  className={`mt-2 text-2xl font-bold tabular-nums ${
                    report.balance >= 0 ? 'text-slate-900' : 'text-[#B91C1C]'
                  }`}
                >
                  {formatRupiah(report.balance)}
                </p>
              </div>

              <div className="rounded-xl bg-[#B91C1C] p-5 text-white">
                <span className="text-sm font-semibold text-red-100">Estimasi SHU</span>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {formatRupiah(report.estimated_shu)}
                </p>
              </div>
            </section>

            <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              Simpanan anggota tidak dihitung sebagai pemasukan koperasi. Pembelian hasil panen
              yang berstatus <strong>Diterima</strong> dihitung sebagai pengeluaran.
            </p>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Grafik Pemasukan & Pengeluaran (6 Bulan Terakhir)
                </h2>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Pemasukan
                  </span>
                  <span className="flex items-center gap-1.5 text-[#B91C1C]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" /> Pengeluaran
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2 pt-3 sm:gap-4">
                {report.monthly.map((m) => {
                  const incHeight = Math.round((m.income / maxChartValue) * 140);
                  const expHeight = Math.round((m.expense / maxChartValue) * 140);
                  return (
                    <div key={m.month} className="flex flex-col items-center">
                      <div className="flex h-40 w-full items-end justify-center gap-1.5 border-b border-slate-200 pb-2">
                        <div
                          title={`Pemasukan: ${formatRupiah(m.income)}`}
                          style={{ height: `${Math.max(incHeight, m.income > 0 ? 8 : 2)}px` }}
                          className="w-4 rounded-t bg-emerald-500 sm:w-6"
                        />
                        <div
                          title={`Pengeluaran: ${formatRupiah(m.expense)}`}
                          style={{ height: `${Math.max(expHeight, m.expense > 0 ? 8 : 2)}px` }}
                          className="w-4 rounded-t bg-[#B91C1C] sm:w-6"
                        />
                      </div>
                      <span className="mt-2 text-[11px] font-semibold text-slate-600">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
