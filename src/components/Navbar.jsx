import {
  Compass,
  Store,
  Sun,
  Moon,
  LogIn,
  LogOut,
  ShieldCheck,
  Megaphone,
} from 'lucide-react';

export default function Navbar({
  route,
  navigate,
  darkMode,
  setDarkMode,
  publicCount,
  session,
  currentCreator,
  isAdmin,
  platformSettings,
  onSignOut,
}) {
  const siteName = platformSettings?.siteName || 'belanja.cv';
  const bannerText = platformSettings?.announcementBanner || '';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-[#F6F4EF]/95 dark:bg-[#0D0D0F]/95 backdrop-blur-sm">
      {bannerText && (
        <div className="bg-[#E05A3A] text-white px-4 py-1.5 text-center text-xs font-mono flex items-center justify-center gap-2">
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span>{bannerText}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => navigate({ name: 'home' })}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="w-6 h-6 bg-[#E05A3A] text-white font-mono text-xs font-bold flex items-center justify-center">
            CV
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-100 text-base">
              {siteName}
            </span>
            <span className="hidden md:inline text-xs font-mono text-zinc-500 dark:text-zinc-400">
              / digital storefront
            </span>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => navigate({ name: 'home' })}
            className={`px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 border ${
              route.name === 'home'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Beranda</span>
            <span className="hidden sm:inline font-mono text-[11px] opacity-75">
              ({publicCount})
            </span>
          </button>

          {session ? (
            <>
              <button
                onClick={() => navigate({ name: 'studio' })}
                className={`px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 border ${
                  route.name === 'studio'
                    ? 'border-[#E05A3A] bg-[#E05A3A] text-white'
                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>
                  {currentCreator ? `@${currentCreator.username}` : 'Studio'}
                </span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => navigate({ name: 'admin' })}
                  className={`px-3 py-1.5 text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 border ${
                    route.name === 'admin'
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-[#E05A3A]/60 bg-[#E05A3A]/10 text-[#E05A3A] hover:bg-[#E05A3A] hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              )}

              <button
                onClick={onSignOut}
                title="Keluar dari akun"
                className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-[#E05A3A] hover:border-[#E05A3A] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate({ name: 'login' })}
              className={`px-3 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 border ${
                route.name === 'login'
                  ? 'border-[#E05A3A] bg-[#E05A3A] text-white'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login Penjual</span>
            </button>
          )}

          <button
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle tema"
            className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
          >
            {darkMode ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}