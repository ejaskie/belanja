import { useState } from 'react';
import {
  Lock,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Store,
  ShieldCheck,
} from 'lucide-react';
import {
  signInCreator,
  signUpCreator,
  sanitizeUsername,
} from '../services/authService';

export default function AuthPage({ onAuthSuccess, onBackHome }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      if (mode === 'login') {
        const result = await signInCreator({ email, password });
        onAuthSuccess(result);
      } else {
        const result = await signUpCreator({
          email,
          password,
          username,
          name,
          role,
        });

        if (result.needsEmailConfirmation) {
          setInfoMsg(
            'Akun berhasil dibuat. Silakan cek kotak masuk email untuk konfirmasi lalu masuk menggunakan akun tersebut.'
          );
          setMode('login');
        } else {
          onAuthSuccess(result);
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
          <Lock className="w-3 h-3 text-[#E05A3A]" />
          <span>Akses Khusus Penjual & Kreator</span>
        </div>

        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
          {mode === 'login'
            ? 'Masuk ke Creator Studio'
            : 'Buka Etalase di belanja.cv'}
        </h1>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Pembeli dapat berbelanja langsung tanpa akun. Untuk mengunggah produk, membuat Private Link, dan menerima pembayaran QRIS, silakan masuk terlebih dahulu.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#141417]">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setErrorMsg('');
          }}
          className={`py-2.5 text-xs font-semibold transition-colors ${
            mode === 'login'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          Masuk Akun
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setErrorMsg('');
          }}
          className={`py-2.5 text-xs font-semibold transition-colors ${
            mode === 'register'
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          Daftar Penjual Baru
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs text-[#2D6247] dark:text-[#7BD4A6] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-4"
      >
        {mode === 'register' && (
          <>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Nama Kreator / Nama Toko *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Arga Wijaya"
                className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Klaim Tautan Etalase (@username) *
              </label>
              <div className="flex items-center border border-zinc-300 dark:border-zinc-700 focus-within:border-[#E05A3A]">
                <span className="px-3 py-2 text-xs font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-900 border-r border-zinc-300 dark:border-zinc-700">
                  belanja.cv/@
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) =>
                    setUsername(sanitizeUsername(e.target.value))
                  }
                  placeholder="username"
                  className="w-full px-3 py-2 text-sm font-mono bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Bidang / Keahlian Singkat
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Contoh: UI Designer & Notion Creator"
                className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
              />
            </div>
          </>
        )}

        <div className="space-y-1">
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kreator@email.com"
            className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Password *
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#E05A3A]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-[#E05A3A] hover:bg-[#c94b2d] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Store className="w-4 h-4" />
          <span>
            {loading
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk ke Studio Penjual'
              : 'Buat Akun & Buka Etalase'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#3D7A5A]" />
          <span>Dilindungi Supabase Auth & RLS</span>
        </span>
        <button
          type="button"
          onClick={onBackHome}
          className="font-mono hover:text-zinc-900 dark:hover:text-zinc-100 underline"
        >
          ← Kembali ke Beranda
        </button>
      </div>
    </main>
  );
}