import { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { Product } from '../types/database';
import { forecastProductDemand, type StockRiskStatus } from '../lib/forecasting';

const STATUS_STYLE: Record<StockRiskStatus, string> = {
  Kritis: 'bg-red-100 text-red-800',
  'Perlu Restock': 'bg-amber-100 text-amber-800',
  Aman: 'bg-emerald-100 text-emerald-800',
};

export function StockForecastPanel({ products }: { products: Product[] }) {
  const forecasts = useMemo(
    () => products.map((p) => forecastProductDemand(p)),
    [products]
  );

  const [selectedId, setSelectedId] = useState<string>('');

  const activeForecast = useMemo(() => {
    if (forecasts.length === 0) return null;
    return forecasts.find((f) => f.product.id === selectedId) ?? forecasts[0];
  }, [forecasts, selectedId]);

  const criticalCount = forecasts.filter((f) => f.status === 'Kritis').length;
  const warningCount = forecasts.filter((f) => f.status === 'Perlu Restock').length;
  const avgAccuracy =
    forecasts.length > 0
      ? Math.round(forecasts.reduce((acc, f) => acc + f.accuracyPct, 0) / forecasts.length)
      : 0;

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
        Belum ada produk sembako untuk diprediksi.
      </div>
    );
  }

  const maxBar = activeForecast
    ? Math.max(
        1,
        ...activeForecast.history.map((h) => Math.max(h.actual ?? 0, h.predicted))
      )
    : 1;

  return (
    <div className="space-y-6">
      {/* Info Model & Data Sintetis */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
        <strong>Model Prediksi (Data Sintetis):</strong> Menggunakan{' '}
        <strong>Regresi Linear + Exponential Moving Average (EMA)</strong> berdasarkan simulasi
        penjualan 12 minggu terakhir untuk memprediksi kebutuhan stok 4 minggu ke depan.
      </div>

      {/* Ringkasan */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase text-slate-500">Stok Kritis</span>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#B91C1C]">
            {criticalCount} produk
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Stok &lt; prediksi 1 minggu</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase text-slate-500">Perlu Restock</span>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-700">
            {warningCount} produk
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Stok &lt; target aman 2 minggu</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Rata-rata Akurasi Model
          </span>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
            {avgAccuracy}%
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Evaluasi backtest 12 minggu</p>
        </div>
      </section>

      {/* Grafik Detail Per Produk */}
      {activeForecast && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Grafik Permintaan Mingguan & Prediksi
              </h2>
              <p className="text-xs text-slate-500">
                MAE: {activeForecast.mae} {activeForecast.product.unit}/minggu · Akurasi:{' '}
                {activeForecast.accuracyPct}% · Tren:{' '}
                <span className="inline-flex items-center gap-0.5 font-semibold">
                  {activeForecast.trendSlope >= 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> +
                      {activeForecast.trendSlope}
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-[#B91C1C]" />{' '}
                      {activeForecast.trendSlope}
                    </>
                  )}
                </span>
              </p>
            </div>

            <select
              aria-label="Pilih produk untuk grafik prediksi"
              value={activeForecast.product.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-[#B91C1C] focus:outline-none"
            >
              {forecasts.map((f) => (
                <option key={f.product.id} value={f.product.id}>
                  {f.product.name} (Stok: {f.product.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-slate-700">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-700" /> Penjualan Sintetis (12 Minggu)
            </span>
            <span className="flex items-center gap-1.5 text-[#B91C1C]">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#B91C1C]" /> Prediksi ML (4 Minggu)
            </span>
          </div>

          <div className="mt-4 grid grid-cols-16 gap-1 sm:gap-2 items-end">
            {activeForecast.history.map((pt) => {
              const isForecast = pt.actual === null;
              const val = isForecast ? pt.predicted : pt.actual ?? 0;
              const heightPx = Math.max(8, Math.round((val / maxBar) * 130));
              return (
                <div key={pt.label} className="flex flex-col items-center">
                  <span className="mb-1 text-[10px] font-bold tabular-nums text-slate-600">
                    {val}
                  </span>
                  <div
                    title={`${pt.label}: ${val} ${activeForecast.product.unit}`}
                    style={{ height: `${heightPx}px` }}
                    className={`w-full max-w-[22px] rounded-t ${
                      isForecast ? 'bg-[#B91C1C]' : 'bg-slate-700'
                    }`}
                  />
                  <span
                    className={`mt-1.5 text-[10px] font-semibold ${
                      isForecast ? 'text-[#B91C1C]' : 'text-slate-500'
                    }`}
                  >
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tabel Rekomendasi Semua Produk */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900">Rekomendasi Pengadaan Stok</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Stok Kini</th>
                <th className="px-4 py-3">Prediksi 1 Mgg</th>
                <th className="px-4 py-3">Estimasi Habis</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Saran Beli</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {forecasts.map((f) => (
                <tr
                  key={f.product.id}
                  onClick={() => setSelectedId(f.product.id)}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">{f.product.name}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-700">
                    {f.product.stock} {f.product.unit}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-slate-900">
                    {f.nextWeekDemand} {f.product.unit}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {f.daysUntilStockout !== null ? `${f.daysUntilStockout} hari` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${
                        STATUS_STYLE[f.status]
                      }`}
                    >
                      {f.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold tabular-nums text-[#B91C1C]">
                    {f.recommendedRestock > 0
                      ? `+${f.recommendedRestock} ${f.product.unit}`
                      : 'Cukup'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
