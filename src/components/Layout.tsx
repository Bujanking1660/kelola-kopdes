import {
  BarChart3,
  Home,
  LogOut,
  Settings,
  ShoppingBasket,
  Sprout,
  Wallet,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Layout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const isPengurus = profile?.role === 'pengurus';

  const navItems = [
    { to: '/', label: 'Beranda', icon: Home },
    { to: '/katalog', label: 'Sembako', icon: ShoppingBasket },
    { to: '/panen', label: 'Panen', icon: Sprout },
    { to: '/simpanan', label: 'Simpanan', icon: Wallet },
    { to: '/laporan', label: 'Laporan', icon: BarChart3 },
    ...(isPengurus ? [{ to: '/kelola', label: 'Kelola', icon: Settings }] : []),
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <img
            src="/logo-kopdes.png"
            alt="Logo KopDes Kita"
            className="h-10 w-10 rounded-lg object-contain"
          />
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight text-[#B91C1C]">KopDes Kita</h1>
            <p className="truncate text-xs text-slate-500">Koperasi Desa Merah Putih</p>
          </div>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 truncate">
              {profile?.full_name ?? 'Warga Desa'}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold capitalize text-slate-600">
              {profile?.role ?? 'anggota'}
            </span>
          </div>
          <p className="text-[11px] font-medium text-amber-700">Data simulasi</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col pb-20 md:pb-8">
        {/* Topbar Mobile */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo-kopdes.png"
              alt="Logo KopDes Kita"
              className="h-8 w-8 rounded-lg object-contain"
            />
            <div>
              <span className="block text-sm font-bold leading-none text-[#B91C1C]">
                KopDes Kita
              </span>
              <span className="text-[11px] text-slate-500">
                Data simulasi · <span className="capitalize">{profile?.role ?? 'anggota'}</span>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 md:px-8 md:py-7">
          <Outlet />
        </main>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav
        aria-label="Navigasi Bawah"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white px-1 py-1.5 md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-[#B91C1C]' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="mb-0.5 h-5 w-5" />
              <span className="max-w-[64px] truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
