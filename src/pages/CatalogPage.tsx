import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateTime, formatRupiah } from '../lib/format';
import type { Order, Product } from '../types/database';
import { EmptyState, LoadingState, StatusAlert } from '../components/StateViews';
import { useAuth } from '../contexts/AuthContext';

interface CartItem {
  product: Product;
  quantity: number;
}

export function CatalogPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [prodRes, ordRes] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true }),
      user
        ? supabase
            .from('orders')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(10)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (prodRes.error) {
      setAlert({ type: 'error', message: 'Gagal memuat daftar produk sembako.' });
    } else {
      setProducts((prodRes.data ?? []) as Product[]);
    }

    if (!ordRes.error && ordRes.data) {
      setOrders(ordRes.data as Order[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, search]);

  const cartItems = Object.values(cart);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const addToCart = (product: Product) => {
    setAlert(null);
    if (product.stock <= 0) {
      setAlert({ type: 'error', message: `Stok ${product.name} sedang habis.` });
      return;
    }
    setCart((prev) => {
      const existing = prev[product.id];
      const nextQty = (existing?.quantity ?? 0) + 1;
      if (nextQty > product.stock) {
        setAlert({
          type: 'error',
          message: `Jumlah ${product.name} tidak boleh melebihi stok (${product.stock}).`,
        });
        return prev;
      }
      return {
        ...prev,
        [product.id]: { product, quantity: nextQty },
      };
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setAlert(null);
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      if (nextQty > existing.product.stock) {
        setAlert({
          type: 'error',
          message: `Jumlah ${existing.product.name} melebihi stok tersedia (${existing.product.stock}).`,
        });
        return prev;
      }
      return {
        ...prev,
        [productId]: { ...existing, quantity: nextQty },
      };
    });
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setOrdering(true);
    setAlert(null);

    const payload = cartItems.map((item) => ({
      product_id: item.product.id,
      quantity: item.quantity,
    }));

    const { data, error } = await supabase.rpc('create_order', { items: payload });
    setOrdering(false);

    if (error) {
      setAlert({ type: 'error', message: error.message || 'Gagal memproses pesanan.' });
      return;
    }

    const totalAmount = (data as { total_amount?: number } | null)?.total_amount ?? cartTotal;
    setCart({});
    setAlert({
      type: 'success',
      message: `Pesanan berhasil dicatat! Total belanja: ${formatRupiah(totalAmount)}.`,
    });
    await loadData();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Katalog Sembako</h1>
        <p className="text-sm text-slate-600">Pilih kebutuhan pokok dan pesan langsung dari koperasi.</p>
      </div>

      {alert && <StatusAlert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="Cari produk sembako"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari beras, minyak, gula, telur..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
        />
      </div>

      {loading ? (
        <LoadingState message="Memuat produk sembako..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Daftar Produk */}
          <div className="lg:col-span-2">
            {filteredProducts.length === 0 ? (
              <EmptyState
                title="Produk tidak ditemukan"
                description="Coba kata kunci pencarian lain."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredProducts.map((product) => {
                  const inCart = cart[product.id]?.quantity ?? 0;
                  const outOfStock = product.stock <= 0;
                  return (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-base font-bold text-slate-900">{product.name}</h2>
                          <span
                            className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold tabular-nums ${
                              outOfStock
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Stok: {product.stock}
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-bold tabular-nums text-[#B91C1C]">
                          {formatRupiah(product.price)}{' '}
                          <span className="text-xs font-normal text-slate-500">/ {product.unit}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(product)}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-800 disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        <Plus className="h-4 w-4" />
                        {outOfStock
                          ? 'Stok Habis'
                          : inCart > 0
                          ? `Tambah (${inCart})`
                          : 'Tambah ke Keranjang'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Keranjang & Riwayat */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <ShoppingCart className="h-4 w-4 text-[#B91C1C]" />
                <h2 className="text-base font-bold text-slate-900">Keranjang</h2>
              </div>

              {cartItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Keranjang masih kosong.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {cartItems.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{product.name}</p>
                        <p className="text-xs tabular-nums text-slate-500">
                          {formatRupiah(product.price)} × {quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -1)}
                          aria-label={`Kurangi ${product.name}`}
                          className="rounded border border-slate-300 p-1 text-slate-700 hover:bg-slate-100"
                        >
                          {quantity === 1 ? (
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className="w-6 text-center text-sm font-bold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, 1)}
                          aria-label={`Tambah ${product.name}`}
                          className="rounded border border-slate-300 p-1 text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-semibold text-slate-600">Total</span>
                    <span className="text-lg font-bold tabular-nums text-[#B91C1C]">
                      {formatRupiah(cartTotal)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={ordering}
                    onClick={handleCheckout}
                    className="w-full rounded-lg bg-[#B91C1C] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-800 disabled:opacity-60"
                  >
                    {ordering ? 'Memproses...' : 'Pesan Sekarang'}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-bold text-slate-900">Riwayat Pesanan Saya</h2>
              {orders.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Belum ada pesanan.</p>
              ) : (
                <ul className="mt-2.5 divide-y divide-slate-100">
                  {orders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-slate-600">{formatDateTime(order.created_at)}</span>
                      <span className="font-bold tabular-nums text-slate-900">
                        {formatRupiah(order.total_amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
