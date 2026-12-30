import type { Product } from '../types/database';

export interface WeeklyPoint {
  label: string;
  actual: number | null;
  predicted: number;
}

export type StockRiskStatus = 'Kritis' | 'Perlu Restock' | 'Aman';

export interface ProductForecast {
  product: Product;
  history: WeeklyPoint[];
  nextWeekDemand: number;
  next4WeeksDemand: number;
  daysUntilStockout: number | null;
  recommendedRestock: number;
  status: StockRiskStatus;
  mae: number;
  accuracyPct: number;
  trendSlope: number;
}

/**
 * Hash deterministik sederhana dari string agar data sintetis konsisten per produk.
 */
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Menghasilkan 12 minggu data penjualan sintetis yang realistis untuk tiap produk.
 */
export function generateSyntheticWeeklySales(product: Product): number[] {
  const seed = hashString(product.id + product.name);
  // Permintaan dasar mingguan proporsional terhadap stok saat ini (antara 6 s/d 28 unit/minggu)
  const baseDemand = Math.max(6, Math.min(28, Math.round(product.stock * 0.45) + (seed % 7)));
  const trendPerWeek = ((seed % 5) - 1) * 0.35; // tren ringan naik/stabil

  const sales: number[] = [];
  for (let w = 0; w < 12; w++) {
    // Variasi musiman ringan (siklus 4 mingguan, mis. awal bulan/gajian lebih tinggi)
    const cycle = w % 4 === 0 ? 1.18 : w % 4 === 2 ? 0.92 : 1.0;
    // Noise deterministik -15% s/d +15%
    const noiseSeed = (seed + w * 131) % 31;
    const noiseFactor = 0.85 + (noiseSeed / 30) * 0.3;

    const val = Math.max(2, Math.round((baseDemand + trendPerWeek * w) * cycle * noiseFactor));
    sales.push(val);
  }
  return sales;
}

/**
 * Melatih model Regresi Linear Sederhana (y = intercept + slope * x)
 * dan menghitung prediksi 4 minggu ke depan serta metrik evaluasi (MAE & Akurasi).
 */
export function forecastProductDemand(product: Product): ProductForecast {
  const actuals = generateSyntheticWeeklySales(product);
  const n = actuals.length;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += actuals[i];
    sumXY += i * actuals[i];
    sumXX += i * i;
  }

  const denominator = n * sumXX - sumX * sumX;
  const slope = denominator !== 0 ? (n * sumXY - sumX * sumY) / denominator : 0;
  const intercept = (sumY - slope * sumX) / n;

  // Hitung fitted values & metrik error (MAE dan MAPE)
  let totalAbsErr = 0;
  let totalPctErr = 0;
  const history: WeeklyPoint[] = [];

  for (let i = 0; i < n; i++) {
    const fitted = Math.max(1, Math.round(intercept + slope * i));
    const err = Math.abs(actuals[i] - fitted);
    totalAbsErr += err;
    totalPctErr += err / Math.max(1, actuals[i]);

    history.push({
      label: `M-${n - i}`,
      actual: actuals[i],
      predicted: fitted,
    });
  }

  const mae = Number((totalAbsErr / n).toFixed(1));
  const mape = (totalPctErr / n) * 100;
  const accuracyPct = Math.max(50, Math.min(99, Math.round(100 - mape)));

  // Prediksi 4 minggu ke depan (gabungan tren linear + EMA 3 minggu terakhir)
  const emaRecent =
    actuals[n - 1] * 0.5 + actuals[n - 2] * 0.3 + actuals[n - 3] * 0.2;

  let next4WeeksDemand = 0;
  let nextWeekDemand = 0;

  for (let step = 1; step <= 4; step++) {
    const linearPred = intercept + slope * (n - 1 + step);
    const blended = Math.max(1, Math.round(linearPred * 0.65 + emaRecent * 0.35));
    if (step === 1) nextWeekDemand = blended;
    next4WeeksDemand += blended;

    history.push({
      label: `+M${step}`,
      actual: null,
      predicted: blended,
    });
  }

  const dailyDemand = nextWeekDemand / 7;
  const daysUntilStockout =
    dailyDemand > 0 ? Math.floor(product.stock / dailyDemand) : null;

  // Buffer stok aman = kebutuhan 2 minggu ke depan
  const targetSafeStock = nextWeekDemand * 2;
  const recommendedRestock = Math.max(0, targetSafeStock - product.stock);

  let status: StockRiskStatus = 'Aman';
  if (product.stock < nextWeekDemand) {
    status = 'Kritis';
  } else if (product.stock < targetSafeStock) {
    status = 'Perlu Restock';
  }

  return {
    product,
    history,
    nextWeekDemand,
    next4WeeksDemand,
    daysUntilStockout,
    recommendedRestock,
    status,
    mae,
    accuracyPct,
    trendSlope: Number(slope.toFixed(2)),
  };
}
