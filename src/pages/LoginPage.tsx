import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { StatusAlert } from '../components/StateViews';

export function LoginPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email.trim(), password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo-kopdes.png"
            alt="Logo KopDes Kita"
            className="h-16 w-16 rounded-xl object-contain"
          />
          <h1 className="mt-3 text-2xl font-bold text-[#B91C1C]">KopDes Kita</h1>
          <p className="mt-1 text-sm text-slate-600">
            Koperasi Desa Merah Putih · Data simulasi
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <StatusAlert type="error" message={error} onClose={() => setError(null)} />}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="anggota@kopdes.id"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B91C1C] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-red-800 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? 'Sedang masuk...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Akun Demo:</p>
          <p className="mt-1">Anggota: anggota@kopdes.id / Kopdes123!</p>
          <p>Pengurus: pengurus@kopdes.id / Kopdes123!</p>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          Belum punya akun?{' '}
          <Link to="/register" className="font-bold text-[#B91C1C] hover:underline">
            Daftar sebagai Anggota
          </Link>
        </p>
      </div>
    </div>
  );
}
