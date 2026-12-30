"""
KopDes Kita - Prediksi Permintaan & Stok Sembako (Machine Learning)
Menggunakan data penjualan sintetis 12 minggu terakhir untuk 10 produk sembako.
Model: LinearRegression (scikit-learn) + Exponential Moving Average (EMA).
"""

import json
import os
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

# 10 Produk Sembako sesuai supabase/seed.sql
PRODUCTS = [
    {"name": "Beras Pulen Desa 5 kg", "unit": "karung", "stock": 35, "base": 16, "slope": 0.4},
    {"name": "Minyak Goreng Sawit 2 L", "unit": "pouch", "stock": 40, "base": 18, "slope": 0.35},
    {"name": "Gula Pasir Lokal 1 kg", "unit": "bungkus", "stock": 50, "base": 22, "slope": 0.25},
    {"name": "Telur Ayam Negeri 1 kg", "unit": "kg", "stock": 25, "base": 14, "slope": 0.5},
    {"name": "Tepung Terigu Serbaguna 1 kg", "unit": "bungkus", "stock": 30, "base": 12, "slope": 0.2},
    {"name": "Garam Beryodium 500 g", "unit": "bungkus", "stock": 60, "base": 15, "slope": 0.1},
    {"name": "Kecap Manis Kedelai 520 ml", "unit": "botol", "stock": 24, "base": 10, "slope": 0.3},
    {"name": "Mie Instan Goreng (Isi 5)", "unit": "pak", "stock": 45, "base": 20, "slope": 0.45},
    {"name": "Susu Kental Manis 370 g", "unit": "kaleng", "stock": 32, "base": 13, "slope": 0.2},
    {"name": "Kopi Robusta Desa 200 g", "unit": "bungkus", "stock": 20, "base": 11, "slope": 0.35},
]


def generate_synthetic_dataset(seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = []
    for prod in PRODUCTS:
        for week in range(1, 13):
            # Siklus bulanan (minggu ke-1 tiap bulan cenderung lebih tinggi)
            cycle = 1.15 if (week - 1) % 4 == 0 else (0.92 if (week - 1) % 4 == 2 else 1.0)
            noise = rng.uniform(0.88, 1.12)
            qty = max(2, int(round((prod["base"] + prod["slope"] * (week - 1)) * cycle * noise)))
            rows.append({
                "product_name": prod["name"],
                "unit": prod["unit"],
                "current_stock": prod["stock"],
                "week": week,
                "sales_qty": qty,
            })
    return pd.DataFrame(rows)


def train_and_forecast(df: pd.DataFrame) -> pd.DataFrame:
    results = []
    for prod in PRODUCTS:
        sub = df[df["product_name"] == prod["name"]].sort_values("week")
        X = sub["week"].values.reshape(-1, 1)
        y = sub["sales_qty"].values

        # Latih LinearRegression dari scikit-learn
        model = LinearRegression()
        model.fit(X, y)
        y_fit = np.maximum(1, np.round(model.predict(X)))

        mae = round(float(mean_absolute_error(y, y_fit)), 2)
        mape = float(np.mean(np.abs(y - y_fit) / np.maximum(1, y)) * 100)
        accuracy = max(50, min(99, int(round(100 - mape))))

        # EMA 3 minggu terakhir
        ema_recent = float(y[-1] * 0.5 + y[-2] * 0.3 + y[-3] * 0.2)

        # Prediksi 4 minggu ke depan (blended LinearRegression 65% + EMA 35%)
        preds = []
        for step in range(1, 5):
            lin_pred = float(model.predict(np.array([[12 + step]]))[0])
            blended = max(1, int(round(lin_pred * 0.65 + ema_recent * 0.35)))
            preds.append(blended)

        next_week = preds[0]
        next_4_weeks = sum(preds)
        target_safe_stock = next_week * 2
        restock = max(0, target_safe_stock - prod["stock"])

        if prod["stock"] < next_week:
            status = "Kritis"
        elif prod["stock"] < target_safe_stock:
            status = "Perlu Restock"
        else:
            status = "Aman"

        results.append({
            "product_name": prod["name"],
            "unit": prod["unit"],
            "current_stock": prod["stock"],
            "pred_week_1": next_week,
            "pred_4_weeks": next_4_weeks,
            "mae": mae,
            "accuracy_pct": accuracy,
            "status": status,
            "recommended_restock": restock,
            "slope": round(float(model.coef_[0]), 3),
            "intercept": round(float(model.intercept_), 3),
        })

    return pd.DataFrame(results)


if __name__ == "__main__":
    out_dir = os.path.dirname(os.path.abspath(__file__))
    df_sales = generate_synthetic_dataset()
    csv_path = os.path.join(out_dir, "synthetic_sales_12w.csv")
    df_sales.to_csv(csv_path, index=False)

    df_res = train_and_forecast(df_sales)
    json_path = os.path.join(out_dir, "forecast_results.json")
    df_res.to_json(json_path, orient="records", indent=2)

    print("=== Hasil Prediksi Permintaan & Stok Sembako (ML) ===")
    print(df_res[["product_name", "current_stock", "pred_week_1", "mae", "accuracy_pct", "status", "recommended_restock"]].to_string(index=False))
