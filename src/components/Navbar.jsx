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
    <header className="sticky top-0 z-30 w-full overflow-x-hidden border-b border-zinc-200 dark:border-zinc-800 bg-[#F6F4EF]/95 dark:bg-[#0D0D0F]/95 backdrop-blur-sm">
      {bannerText && (
        <div className="bg-[#E05A3A] text-white px-3 sm:px-4 py-1.5 text-center text-[11px] sm:text-xs font-mono leading-snug flex items-center justify-center gap-1.5 sm:gap-2">
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span className="break-words">{bannerText}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Brand */}
        <button
          onClick={() => navigate({ name: 'home' })}
          className="flex items-center gap-2 text-left group shrink-0"
        >
          <span className="w-6 h-6 bg-[#E05A3A] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
            CV
          </span>
          <div className="flex items-baseline gap-2">
            <span className="hidden min-[400px]:inline font-bold tracking-tight text-zinc-900 dark:text-zinc-100 text-sm sm:text-base">
              {siteName}
            </span>
            <span className="hidden lg:inline text-xs font-mono text-zinc-500 dark:text-zinc-400">
              / digital storefront
            </span>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2 min-w-0">
          <button
            onClick={() => navigate({ name: 'home' })}
            title="Beranda"
            className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1.5 border shrink-0 ${
              route.name === 'home'
                ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-300 sm:border-transparent dark:border-zinc-800 sm:dark:border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden min-[520px]:inline">Beranda</span>
            <span className="hidden md:inline font-mono text-[11px] opacity-75">
              ({publicCount})
            </span>
          </button>

          {session ? (
            <>
              <button
                onClick={() => navigate({ name: 'studio' })}
                className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1 sm:gap-1.5 border min-w-0 ${
                  route.name === 'studio'
                    ? 'border-[#E05A3A] bg-[#E05A3A] text-white'
                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400'
                }`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[76px] sm:max-w-[140px]">
                  {currentCreator ? `@${currentCreator.username}` : 'Studio'}
                </span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => navigate({ name: 'admin' })}
                  className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-mono font-semibold transition-colors flex items-center gap-1 sm:gap-1.5 border shrink-0 ${
                    route.name === 'admin'
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-[#E05A3A]/60 bg-[#E05A3A]/10 text-[#E05A3A] hover:bg-[#E05A3A] hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Admin</span>
                </button>
              )}

              <button
                onClick={onSignOut}
                title="Keluar dari akun"
                aria-label="Keluar dari akun"
                className="p-1.5 sm:p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-[#E05A3A] hover:border-[#E05A3A] transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate({ name: 'login' })}
              className={`px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors flex items-center gap-1.5 border shrink-0 ${
                route.name === 'login'
                  ? 'border-[#E05A3A] bg-[#E05A3A] text-white'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Login</span>
            </button>
          )}

          <button
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle tema"
            className="p-1.5 sm:p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shrink-0"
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