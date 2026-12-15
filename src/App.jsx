import { useState, useEffect } from 'react';
import {
  fetchCatalogSnapshot,
  fetchCreatorOrders,
  createProductInDb,
  updateProductInDb,
  deleteProductInDb,
  updateProductVisibilityInDb,
  createOrderInDb,
} from './services/catalogService';
import {
  getActiveSession,
  subscribeAuthChanges,
  fetchCreatorByUserId,
  signOutCreator,
} from './services/authService';
import {
  deleteCoverByUrl,
  deleteProductFileByPath,
} from './services/storageService';
import { fetchCreatorWithdrawals } from './services/walletService';
import {
  DEFAULT_PLATFORM_SETTINGS,
  checkIsAdmin,
  fetchPlatformSettings,
} from './services/adminService';
import { fetchAllRatingSummaries } from './services/reviewService';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomeExplore from './pages/HomeExplore';
import CreatorStorefront from './pages/CreatorStorefront';
import PrivateLinkPage from './pages/PrivateLinkPage';
import CreatorStudio from './pages/CreatorStudio';
import AdminDashboard from './pages/AdminDashboard';
import AuthPage from './pages/AuthPage';
import CheckoutDrawer from './components/CheckoutDrawer';

function parsePathToRoute(pathname) {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';

  if (cleanPath.startsWith('/s/')) {
    const slug = decodeURIComponent(cleanPath.slice(3));
    if (slug) return { name: 'private', slug };
  }

  if (cleanPath.startsWith('/@')) {
    const username = decodeURIComponent(cleanPath.slice(2));
    if (username) return { name: 'creator', username };
  }

  if (cleanPath === '/studio') {
    return { name: 'studio' };
  }

  if (cleanPath === '/admin') {
    return { name: 'admin' };
  }

  if (cleanPath === '/login') {
    return { name: 'login' };
  }

  return { name: 'home' };
}

function routeToPath(route) {
  if (route.name === 'creator') return `/@${encodeURIComponent(route.username)}`;
  if (route.name === 'private') return `/s/${encodeURIComponent(route.slug)}`;
  if (route.name === 'studio') return '/studio';
  if (route.name === 'admin') return '/admin';
  if (route.name === 'login') return '/login';
  return '/';
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [creators, setCreators] = useState([]);
  const [products, setProducts] = useState([]);
  const [ratingMap, setRatingMap] = useState({});
  const [orders, setOrders] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [platformSettings, setPlatformSettings] = useState(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [dbSource, setDbSource] = useState('loading');
  const [dbError, setDbError] = useState('');
  const [checkoutProduct, setCheckoutProduct] = useState(null);

  const [session, setSession] = useState(null);
  const [currentCreator, setCurrentCreator] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [route, setRoute] = useState(() =>
    parsePathToRoute(window.location.pathname)
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [snapshot, settings, ratings] = await Promise.all([
          fetchCatalogSnapshot(),
          fetchPlatformSettings(),
          fetchAllRatingSummaries(),
        ]);
        if (!active) return;
        setCreators(snapshot.creators);
        setProducts(snapshot.products);
        setPlatformSettings(settings);
        setRatingMap(ratings || {});
        setDbSource(snapshot.source);
        setDbError('');
      } catch (err) {
        if (!active) return;
        setDbSource('local');
        setDbError(err.message || 'Gagal memuat katalog dari Supabase');
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function syncSession(nextSession) {
      if (!active) return;
      setSession(nextSession);

      if (!nextSession?.user) {
        setCurrentCreator(null);
        setIsAdmin(false);
        setOrders([]);
        setWithdrawals([]);
        setAuthLoading(false);
        return;
      }

      try {
        const [profile, adminStatus] = await Promise.all([
          fetchCreatorByUserId(nextSession.user.id),
          checkIsAdmin(nextSession.user.id),
        ]);
        if (!active) return;
        setCurrentCreator(profile);
        setIsAdmin(adminStatus);

        if (profile) {
          setCreators((prev) =>
            prev.some((c) => c.username === profile.username)
              ? prev
              : [profile, ...prev]
          );
          const [myOrders, myWithdrawals] = await Promise.all([
            fetchCreatorOrders(profile.username),
            fetchCreatorWithdrawals(profile.username),
          ]);
          if (active) {
            setOrders(myOrders);
            setWithdrawals(myWithdrawals);
          }
        }
      } catch (err) {
        console.error('Auth profile sync error:', err);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    getActiveSession().then(syncSession);
    const unsubscribe = subscribeAuthChanges(syncSession);

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const navigate = (nextRoute) => {
    const requiresLogin =
      nextRoute.name === 'studio' || nextRoute.name === 'admin';
    const resolvedRoute =
      requiresLogin && !session ? { name: 'login' } : nextRoute;

    const nextPath = routeToPath(resolvedRoute);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(resolvedRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = async ({ session: newSession, creatorProfile }) => {
    setSession(newSession);
    setCurrentCreator(creatorProfile || null);

    const adminStatus = await checkIsAdmin(newSession?.user?.id);
    setIsAdmin(adminStatus);

    if (creatorProfile) {
      setCreators((prev) =>
        prev.some((c) => c.username === creatorProfile.username)
          ? prev
          : [creatorProfile, ...prev]
      );
      const [myOrders, myWithdrawals] = await Promise.all([
        fetchCreatorOrders(creatorProfile.username),
        fetchCreatorWithdrawals(creatorProfile.username),
      ]);
      setOrders(myOrders);
      setWithdrawals(myWithdrawals);
    }

    navigate(
      adminStatus && !creatorProfile ? { name: 'admin' } : { name: 'studio' }
    );
  };

  const handleSignOut = async () => {
    await signOutCreator();
    setSession(null);
    setCurrentCreator(null);
    setIsAdmin(false);
    setOrders([]);
    setWithdrawals([]);
    navigate({ name: 'home' });
  };

  const handleStartBuy = (product) => {
    if (platformSettings.maintenanceMode && !isAdmin) {
      setDbError(
        'Sistem sedang dalam mode maintenance. Pembelian dijeda sementara.'
      );
      setTimeout(() => setDbError(''), 4000);
      return;
    }
    if ((product.moderationStatus || 'approved') !== 'approved') {
      setDbError(
        'Produk ini belum lolos kurasi Admin dan belum dapat dibeli.'
      );
      setTimeout(() => setDbError(''), 4000);
      return;
    }
    setCheckoutProduct(product);
  };

  const handleAddProduct = async (newProduct) => {
    if (!session || !currentCreator) {
      throw new Error('Silakan login terlebih dahulu untuk menjual produk.');
    }
    const saved = await createProductInDb({
      ...newProduct,
      creatorUsername: currentCreator.username,
    });
    setProducts((prev) => [saved, ...prev]);
  };

  const handleUpdateProduct = async (productId, updatedFields) => {
    if (!session || !currentCreator) {
      throw new Error('Silakan login terlebih dahulu untuk mengedit produk.');
    }
    const existing = products.find(
      (p) =>
        p.id === productId && p.creatorUsername === currentCreator.username
    );
    if (!existing) {
      throw new Error('Produk tidak ditemukan atau bukan milik akun ini.');
    }

    const saved = await updateProductInDb(productId, updatedFields);
    setProducts((prev) =>
      prev.map((item) => (item.id === productId ? saved : item))
    );
  };

  const handleDeleteProduct = async (product) => {
    if (!session || !currentCreator) {
      throw new Error('Silakan login terlebih dahulu untuk menghapus produk.');
    }
    if (product.creatorUsername !== currentCreator.username) {
      throw new Error('Kamu tidak memiliki izin menghapus produk ini.');
    }

    await deleteProductInDb(product.id);

    await Promise.all([
      deleteCoverByUrl(product.coverUrl),
      deleteProductFileByPath(product.filePath),
    ]);

    setProducts((prev) => prev.filter((item) => item.id !== product.id));
  };

  const handleToggleVisibility = async (productId) => {
    if (!session || !currentCreator) {
      throw new Error('Silakan login terlebih dahulu.');
    }
    const target = products.find(
      (p) =>
        p.id === productId && p.creatorUsername === currentCreator.username
    );
    if (!target) return;

    const nextVisibility =
      target.visibility === 'public' ? 'private' : 'public';

    const confirmedVisibility = await updateProductVisibilityInDb(
      productId,
      nextVisibility
    );

    setProducts((prev) =>
      prev.map((item) =>
        item.id === productId
          ? { ...item, visibility: confirmedVisibility }
          : item
      )
    );
  };

  const handleConfirmOrder = async (newOrder) => {
    const savedOrder = await createOrderInDb(
      newOrder,
      platformSettings.platformFeePercent
    );

    if (
      currentCreator &&
      savedOrder.creatorUsername === currentCreator.username
    ) {
      setOrders((prev) =>
        prev.some((o) => o.id === savedOrder.id) ? prev : [savedOrder, ...prev]
      );
    }

    setProducts((prev) =>
      prev.map((item) =>
        item.id === savedOrder.productId
          ? { ...item, salesCount: item.salesCount + 1 }
          : item
      )
    );

    return savedOrder;
  };

  // Perbarui rata-rata bintang produk secara instan setelah pembeli mengirim ulasan
  const handleReviewSubmitted = (newReview) => {
    if (!newReview?.productId) return;
    setRatingMap((prev) => {
      const current = prev[newReview.productId] || { average: 0, count: 0 };
      const nextCount = current.count + 1;
      const nextAvg = Number(
        (
          (current.average * current.count + Number(newReview.rating || 5)) /
          nextCount
        ).toFixed(1)
      );
      return {
        ...prev,
        [newReview.productId]: {
          average: nextAvg,
          count: nextCount,
        },
      };
    });
  };

  const handleWithdrawalCreated = (newWithdrawal) => {
    setWithdrawals((prev) => [newWithdrawal, ...prev]);
  };

  const approvedProducts = products.filter(
    (p) => (p.moderationStatus || 'approved') === 'approved'
  );

  const publicCount = approvedProducts.filter(
    (p) => p.visibility === 'public'
  ).length;

  const activeCreator =
    route.name === 'creator'
      ? creators.find((c) => c.username === route.username) || creators[0]
      : null;

  const activePrivateProduct =
    route.name === 'private'
      ? products.find((p) => p.slug === route.slug)
      : null;

  const activePrivateCreator = activePrivateProduct
    ? creators.find((c) => c.username === activePrivateProduct.creatorUsername)
    : null;

  const showAuthScreen =
    !authLoading &&
    (route.name === 'login' ||
      ((route.name === 'studio' || route.name === 'admin') && !session));

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-[#F6F4EF] dark:bg-[#0D0D0F] text-zinc-900 dark:text-zinc-100 transition-colors">
      <Navbar
        route={route}
        navigate={navigate}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        publicCount={publicCount}
        session={session}
        currentCreator={currentCreator}
        isAdmin={isAdmin}
        platformSettings={platformSettings}
        onSignOut={handleSignOut}
      />

      <div className="border-b border-zinc-200 dark:border-zinc-900 bg-zinc-100/70 dark:bg-[#111114]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-7 py-1 sm:py-0 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono text-zinc-500">
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`w-1.5 h-1.5 shrink-0 ${
                dbSource === 'supabase'
                  ? 'bg-[#3D7A5A]'
                  : dbSource === 'loading'
                    ? 'bg-amber-500'
                    : 'bg-zinc-400'
              }`}
            />
            <span>
              {dbSource === 'supabase' && 'DB & Auth Aktif'}
              {dbSource === 'loading' && 'Menyinkronkan...'}
              {dbSource === 'local' && 'Mode Lokal'}
            </span>
          </div>
          {dbError ? (
            <span className="text-[#E05A3A] truncate max-w-[200px] sm:max-w-md">
              {dbError}
            </span>
          ) : (
            <span className="truncate max-w-[190px] sm:max-w-none text-right">
              {session
                ? `${isAdmin ? 'Admin' : 'Penjual'}: ${session.user.email}`
                : 'Mode Pengunjung'}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1">
        {route.name === 'home' && (
          <HomeExplore
            products={approvedProducts}
            creators={creators}
            ratingMap={ratingMap}
            onSelectCreator={(username) =>
              navigate({ name: 'creator', username })
            }
            onOpenPrivatePage={(slug) => navigate({ name: 'private', slug })}
            onBuy={handleStartBuy}
          />
        )}

        {route.name === 'creator' && (
          <CreatorStorefront
            creator={activeCreator}
            creators={creators}
            products={products}
            ratingMap={ratingMap}
            onSelectCreator={(username) =>
              navigate({ name: 'creator', username })
            }
            onOpenPrivatePage={(slug) => navigate({ name: 'private', slug })}
            onBackHome={() => navigate({ name: 'home' })}
            onBuy={handleStartBuy}
          />
        )}

        {route.name === 'private' && (
          <PrivateLinkPage
            product={activePrivateProduct}
            creator={activePrivateCreator}
            isLoading={dbSource === 'loading'}
            onSelectCreator={(username) =>
              navigate({ name: 'creator', username })
            }
            onBackHome={() => navigate({ name: 'home' })}
            onBuy={handleStartBuy}
          />
        )}

        {showAuthScreen && (
          <AuthPage
            onAuthSuccess={handleAuthSuccess}
            onBackHome={() => navigate({ name: 'home' })}
          />
        )}

        {!authLoading && route.name === 'studio' && session && (
          <CreatorStudio
            session={session}
            currentCreator={currentCreator}
            onCreatorCreated={(created) => {
              setCurrentCreator(created);
              setCreators((prev) => [created, ...prev]);
            }}
            products={products}
            orders={orders}
            withdrawals={withdrawals}
            platformSettings={platformSettings}
            onWithdrawalCreated={handleWithdrawalCreated}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onToggleVisibility={handleToggleVisibility}
            onOpenPrivatePage={(slug) => navigate({ name: 'private', slug })}
            onSelectCreator={(username) =>
              navigate({ name: 'creator', username })
            }
          />
        )}

        {!authLoading &&
          route.name === 'admin' &&
          session &&
          (isAdmin ? (
            <AdminDashboard
              session={session}
              products={products}
              creators={creators}
              platformSettings={platformSettings}
              onSettingsUpdated={setPlatformSettings}
              onProductDeleted={(deletedId) =>
                setProducts((prev) => prev.filter((p) => p.id !== deletedId))
              }
              onProductVisibilityChanged={(productId, nextVisibility) =>
                setProducts((prev) =>
                  prev.map((p) =>
                    p.id === productId
                      ? { ...p, visibility: nextVisibility }
                      : p
                  )
                )
              }
              onProductModerated={(moderated) =>
                setProducts((prev) =>
                  prev.map((p) =>
                    p.id === moderated.id ? { ...p, ...moderated } : p
                  )
                )
              }
              onOpenPrivatePage={(slug) => navigate({ name: 'private', slug })}
              onSelectCreator={(username) =>
                navigate({ name: 'creator', username })
              }
            />
          ) : (
            <main className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
              <h1 className="text-base font-bold text-[#E05A3A]">
                Akses Ditolak (Khusus Administrator)
              </h1>
              <p className="text-xs text-zinc-500">
                Akun {session.user.email} tidak terdaftar dalam daftar Administrator platform.
              </p>
              <button
                onClick={() => navigate({ name: 'home' })}
                className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Kembali ke Beranda
              </button>
            </main>
          ))}
      </div>

      <Footer platformSettings={platformSettings} />

      <CheckoutDrawer
        product={checkoutProduct}
        onClose={() => setCheckoutProduct(null)}
        onConfirmOrder={handleConfirmOrder}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </div>
  );
}