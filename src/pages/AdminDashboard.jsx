import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Receipt,
  Package,
  Wallet,
  Sliders,
  Trash2,
  Globe,
  Lock,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  ArrowUpRight,
  Save,
  Download,
  ShieldAlert,
  Users,
  FileText,
  LockKeyhole,
  Unlock,
} from 'lucide-react';
import { formatRupiah } from '../data/mockCatalog';
import {
  fetchAdminOperationsData,
  adminModerateProduct,
  adminDeleteProduct,
  adminSetProductVisibility,
  adminProcessWithdrawal,
  adminSetOrderDispute,
  updatePlatformSettings,
} from '../services/adminService';
import { downloadProductFile } from '../services/storageService';
import {
  isOrderSettled,
  formatHoldCountdown,
  DEFAULT_PLATFORM_FEE_PERCENT,
  DEFAULT_WITHDRAWAL_ADMIN_FEE,
  DEFAULT_MIN_WITHDRAWAL,
} from '../services/walletService';

export default function AdminDashboard({
  session,
  products,
  creators,
  platformSettings,
  onSettingsUpdated,
  onProductDeleted,
  onProductVisibilityChanged,
  onProductModerated,
  onOpenPrivatePage,
  onSelectCreator,
}) {
  const [activeTab, setActiveTab] = useState('products');
  const [allOrders, setAllOrders] = useState([]);
  const [allWithdrawals, setAllWithdrawals] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [orderQuery, setOrderQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' | 'disputed' | 'held' | 'settled'
  const [productQuery, setProductQuery] = useState('');
  const [modFilter, setModFilter] = useState('all'); // 'all' | 'pending_review' | 'approved' | 'rejected'
  const [wdFilter, setWdFilter] = useState('all');

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectNotes, setRejectNotes] = useState({});
  const [modOverrides, setModOverrides] = useState({});

  // State pembekuan dana & sengketa order
  const [disputingOrderId, setDisputingOrderId] = useState(null);
  const [disputeReasons, setDisputeReasons] = useState({});

  const [busyId, setBusyId] = useState(null);
  const [wdNotes, setWdNotes] = useState({});

  // Settings form states
  const [siteName, setSiteName] = useState(
    platformSettings.siteName || 'belanja.cv'
  );
  const [announcementBanner, setAnnouncementBanner] = useState(
    platformSettings.announcementBanner || ''
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    Boolean(platformSettings.maintenanceMode)
  );
  const [platformFeePercent, setPlatformFeePercent] = useState(
    String(platformSettings.platformFeePercent ?? DEFAULT_PLATFORM_FEE_PERCENT)
  );
  const [withdrawalAdminFee, setWithdrawalAdminFee] = useState(
    String(platformSettings.withdrawalAdminFee ?? DEFAULT_WITHDRAWAL_ADMIN_FEE)
  );
  const [minWithdrawalAmount, setMinWithdrawalAmount] = useState(
    String(platformSettings.minWithdrawalAmount ?? DEFAULT_MIN_WITHDRAWAL)
  );
  const [supportEmail, setSupportEmail] = useState(
    platformSettings.supportEmail || 'support@belanja.cv'
  );
  const [supportWhatsapp, setSupportWhatsapp] = useState(
    platformSettings.supportWhatsapp || '6281234567890'
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSiteName(platformSettings.siteName || 'belanja.cv');
    setAnnouncementBanner(platformSettings.announcementBanner || '');
    setMaintenanceMode(Boolean(platformSettings.maintenanceMode));
    setPlatformFeePercent(
      String(platformSettings.platformFeePercent ?? DEFAULT_PLATFORM_FEE_PERCENT)
    );
    setWithdrawalAdminFee(
      String(platformSettings.withdrawalAdminFee ?? DEFAULT_WITHDRAWAL_ADMIN_FEE)
    );
    setMinWithdrawalAmount(
      String(platformSettings.minWithdrawalAmount ?? DEFAULT_MIN_WITHDRAWAL)
    );
    setSupportEmail(platformSettings.supportEmail || 'support@belanja.cv');
    setSupportWhatsapp(platformSettings.supportWhatsapp || '6281234567890');
  }, [platformSettings]);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    setErrorMsg('');
    try {
      const data = await fetchAdminOperationsData();
      setAllOrders(data.orders);
      setAllWithdrawals(data.withdrawals);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat data operasional Admin.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAdminData();
  }, [loadAdminData]);

  // Gabungkan daftar produk dengan hasil moderasi terbaru secara instan
  const effectiveProducts = useMemo(() => {
    return products.map((p) => {
      const override = modOverrides[p.id];
      return override ? { ...p, ...override } : p;
    });
  }, [products, modOverrides]);

  const pendingReviewCount = useMemo(
    () =>
      effectiveProducts.filter(
        (p) => (p.moderationStatus || 'approved') === 'pending_review'
      ).length,
    [effectiveProducts]
  );

  // Kalkulasi statistik global platform (mengecualikan order refunded/disputed dari escrow normal)
  const activeOrders = useMemo(
    () => allOrders.filter((o) => (o.disputeStatus || 'none') !== 'refunded'),
    [allOrders]
  );

  const disputedOrdersList = useMemo(
    () => allOrders.filter((o) => (o.disputeStatus || 'none') === 'disputed'),
    [allOrders]
  );

  const totalDisputedNetSum = disputedOrdersList.reduce(
    (sum, o) => sum + Number(o.netAmount || 0),
    0
  );

  const totalGrossSales = activeOrders.reduce((sum, o) => sum + o.amount, 0);
  const totalOrderFeeEarned = activeOrders.reduce(
    (sum, o) => sum + o.platformFee,
    0
  );
  const totalWithdrawalFeeEarned = allWithdrawals
    .filter((w) => w.status === 'paid')
    .reduce((sum, w) => sum + w.adminFee, 0);
  const totalPlatformRevenue = totalOrderFeeEarned + totalWithdrawalFeeEarned;

  const totalEscrowHeld = activeOrders.reduce((sum, o) => {
    const isFrozen = (o.disputeStatus || 'none') === 'disputed';
    if (!isFrozen && !isOrderSettled(o.availableAt)) {
      return sum + o.netAmount;
    }
    return sum;
  }, 0);

  const pendingWithdrawals = allWithdrawals.filter(
    (w) => w.status === 'pending'
  );
  const pendingNetTransferSum = pendingWithdrawals.reduce(
    (sum, w) => sum + w.netTransferAmount,
    0
  );

  const handleInspectDownload = async (product) => {
    if (!product.filePath || busyId) return;
    setBusyId(`dl-${product.id}`);
    setErrorMsg('');
    try {
      const fallbackName =
        product.fileName ||
        `${product.slug || 'asset'}.${String(
          product.format || 'zip'
        ).toLowerCase()}`;
      await downloadProductFile(product.filePath, fallbackName);
      setNotice(`Mengunduh file "${fallbackName}" untuk pemeriksaan kurasi.`);
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunduh file produk untuk kurasi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleModerateProduct = async (product, status) => {
    if (busyId) return;
    const note =
      status === 'rejected' ? (rejectNotes[product.id] || '').trim() : '';

    if (status === 'rejected' && !note) {
      setErrorMsg(
        'Tuliskan alasan penolakan produk terlebih dahulu sebelum menolak.'
      );
      return;
    }

    setBusyId(product.id);
    setErrorMsg('');
    try {
      const updated = await adminModerateProduct({
        productId: product.id,
        status,
        note,
      });

      setModOverrides((prev) => ({
        ...prev,
        [product.id]: updated,
      }));
      onProductModerated?.(updated);

      if (status === 'rejected') {
        setRejectingId(null);
      }

      setNotice(
        status === 'approved'
          ? `Produk "${product.title}" (@${product.creatorUsername}) disetujui dan siap tayang.`
          : `Produk "${product.title}" (@${product.creatorUsername}) ditolak dengan catatan kurasi.`
      );
      setTimeout(() => setNotice(''), 4500);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memperbarui status kurasi produk.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (busyId) return;
    setBusyId(product.id);
    setErrorMsg('');
    try {
      await adminDeleteProduct(product);
      onProductDeleted(product.id);
      setConfirmDeleteId(null);
      setNotice(
        `Produk "${product.title}" (@${product.creatorUsername}) dihapus permanen.`
      );
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menghapus produk.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleProductVisibility = async (product) => {
    if (busyId) return;
    setBusyId(product.id);
    setErrorMsg('');
    try {
      const nextVis = product.visibility === 'public' ? 'private' : 'public';
      const confirmed = await adminSetProductVisibility(product.id, nextVis);
      onProductVisibilityChanged(product.id, confirmed);
      setNotice(
        `Status "${product.title}" diubah menjadi ${
          confirmed === 'public'
            ? 'Publik'
            : 'Private (Disembunyikan dari Beranda)'
        }.`
      );
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memperbarui visibilitas produk.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderDisputeAction = async (order, nextStatus) => {
    if (busyId) return;
    const reason =
      nextStatus === 'disputed'
        ? (disputeReasons[order.id] || '').trim()
        : order.disputeReason || 'Sengketa diselesaikan Admin';

    if (nextStatus === 'disputed' && !reason) {
      setErrorMsg(
        'Tuliskan alasan pembekuan dana sengketa terlebih dahulu.'
      );
      return;
    }

    setBusyId(`ord-${order.id}`);
    setErrorMsg('');
    try {
      const updated = await adminSetOrderDispute({
        orderId: order.id,
        disputeStatus: nextStatus,
        reason,
      });

      setAllOrders((prev) =>
        prev.map((item) => (item.id === order.id ? updated : item))
      );

      if (nextStatus === 'disputed') {
        setDisputingOrderId(null);
      }

      const statusTextMap = {
        disputed: `Dana transaksi ${order.id} dibekukan untuk pemeriksaan sengketa.`,
        resolved_released: `Pembekuan ${order.id} dilepas dan dana dikembalikan ke jalur cair penjual.`,
        refunded: `Transaksi ${order.id} ditandai sebagai Refund Pembeli.`,
      };

      setNotice(statusTextMap[nextStatus] || 'Status sengketa diperbarui.');
      setTimeout(() => setNotice(''), 4500);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memperbarui status sengketa order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleProcessWithdrawal = async (withdrawalId, action) => {
    if (busyId) return;
    setBusyId(withdrawalId);
    setErrorMsg('');
    try {
      const updated = await adminProcessWithdrawal({
        withdrawalId,
        action,
        note: wdNotes[withdrawalId] || '',
      });
      setAllWithdrawals((prev) =>
        prev.map((item) => (item.id === withdrawalId ? updated : item))
      );
      setNotice(
        action === 'paid'
          ? `Withdrawal ${withdrawalId} ditandai Selesai Ditransfer.`
          : `Withdrawal ${withdrawalId} ditolak dan saldo dikembalikan ke penjual.`
      );
      setTimeout(() => setNotice(''), 4500);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses withdrawal.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    setErrorMsg('');
    try {
      const updated = await updatePlatformSettings({
        siteName,
        announcementBanner,
        maintenanceMode,
        platformFeePercent,
        withdrawalAdminFee,
        minWithdrawalAmount,
        supportEmail,
        supportWhatsapp,
      });
      onSettingsUpdated(updated);
      setNotice('Pengaturan website, kontak & tarif berhasil disimpan.');
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan pengaturan website.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Ringkasan audit sumber transaksi untuk tiap pengajuan withdrawal
  const getWithdrawalAuditSummary = (creatorUsername) => {
    const creatorOrders = allOrders.filter(
      (o) => o.creatorUsername === creatorUsername
    );
    const frozenOrders = creatorOrders.filter((o) =>
      ['disputed', 'refunded'].includes(o.disputeStatus || 'none')
    );
    const settledOrders = creatorOrders.filter(
      (o) =>
        isOrderSettled(o.availableAt) &&
        !['disputed', 'refunded'].includes(o.disputeStatus || 'none')
    );
    const settledNetTotal = settledOrders.reduce(
      (sum, o) => sum + o.netAmount,
      0
    );
    const frozenNetTotal = frozenOrders.reduce(
      (sum, o) => sum + o.netAmount,
      0
    );

    const buyerCounts = {};
    for (const ord of creatorOrders) {
      const email = (ord.buyerEmail || 'unknown').toLowerCase();
      buyerCounts[email] = (buyerCounts[email] || 0) + 1;
    }

    const uniqueBuyers = Object.keys(buyerCounts).length;
    const repeatBuyers = Object.entries(buyerCounts)
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1]);

    return {
      totalOrders: creatorOrders.length,
      settledCount: settledOrders.length,
      settledNetTotal,
      frozenCount: frozenOrders.length,
      frozenNetTotal,
      uniqueBuyers,
      repeatBuyers,
      recentOrders: creatorOrders.slice(0, 3),
    };
  };

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return allOrders.filter((ord) => {
      const dStatus = ord.disputeStatus || 'none';
      const settled = isOrderSettled(ord.availableAt);

      if (orderFilter === 'disputed' && dStatus !== 'disputed') return false;
      if (
        orderFilter === 'held' &&
        (settled || ['disputed', 'refunded'].includes(dStatus))
      ) {
        return false;
      }
      if (
        orderFilter === 'settled' &&
        (!settled || ['disputed', 'refunded'].includes(dStatus))
      ) {
        return false;
      }

      if (!q) return true;
      return (
        ord.id.toLowerCase().includes(q) ||
        ord.productTitle.toLowerCase().includes(q) ||
        ord.creatorUsername.toLowerCase().includes(q) ||
        ord.buyerEmail.toLowerCase().includes(q)
      );
    });
  }, [allOrders, orderQuery, orderFilter]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const statusPriority = {
      pending_review: 0,
      rejected: 1,
      approved: 2,
    };

    return effectiveProducts
      .filter((prd) => {
        const modStatus = prd.moderationStatus || 'approved';
        if (modFilter !== 'all' && modStatus !== modFilter) {
          return false;
        }
        if (!q) return true;
        return (
          prd.title.toLowerCase().includes(q) ||
          prd.creatorUsername.toLowerCase().includes(q) ||
          prd.slug.toLowerCase().includes(q) ||
          prd.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const pA = statusPriority[a.moderationStatus || 'approved'] ?? 2;
        const pB = statusPriority[b.moderationStatus || 'approved'] ?? 2;
        return pA - pB;
      });
  }, [effectiveProducts, productQuery, modFilter]);

  const filteredWithdrawals = allWithdrawals.filter((wd) => {
    if (wdFilter === 'all') return true;
    return wd.status === wdFilter;
  });

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 overflow-x-hidden">
      {/* Header Panel Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#E05A3A]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>ADMINISTRATOR CONTROL PANEL</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Manajemen Platform, Keuangan & Moderasi
          </h1>
          <p className="text-[11px] sm:text-xs font-mono text-zinc-500 break-words">
            Login Admin: {session?.user?.email} • Tarif Aktif:{' '}
            {platformSettings.platformFeePercent}%/order +{' '}
            {formatRupiah(platformSettings.withdrawalAdminFee)}/wd
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminData}
          disabled={loadingData}
          className="px-3.5 py-2 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`}
          />
          <span>Muat Ulang Data</span>
        </button>
      </div>

      {/* 4 Kartu KPI Global */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-1">
          <div className="text-[11px] font-mono text-zinc-500">
            PENDAPATAN FEE PLATFORM
          </div>
          <div className="text-xl font-mono font-bold text-[#3D7A5A] dark:text-[#6CC094] tabular-nums">
            {formatRupiah(totalPlatformRevenue)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            Order {formatRupiah(totalOrderFeeEarned)} + WD{' '}
            {formatRupiah(totalWithdrawalFeeEarned)}
          </div>
        </div>

        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-1">
          <div className="text-[11px] font-mono text-zinc-500">
            TOTAL OMZET KOTOR (GMV)
          </div>
          <div className="text-xl font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {formatRupiah(totalGrossSales)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            {activeOrders.length} transaksi aktif tercatat
          </div>
        </div>

        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-1">
          <div className="text-[11px] font-mono text-zinc-500">
            WAJIB TRANSFER WITHDRAWAL
          </div>
          <div className="text-xl font-mono font-bold text-[#E05A3A] tabular-nums">
            {formatRupiah(pendingNetTransferSum)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            {pendingWithdrawals.length} antrian (net setelah admin fee)
          </div>
        </div>

        <div className="p-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-1">
          <div className="text-[11px] font-mono text-zinc-500">
            ESCROW & DANA SENGKETA
          </div>
          <div className="text-xl font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatRupiah(totalEscrowHeld)}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            {disputedOrdersList.length > 0
              ? `${disputedOrdersList.length} sengketa dibekukan (${formatRupiah(
                  totalDisputedNetSum
                )})`
              : `${pendingReviewCount} produk kurasi • ${creators.length} kreator`}
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs font-medium text-[#2D6247] dark:text-[#7BD4A6] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs font-medium text-[#E05A3A] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Navigasi Tab Admin */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`px-3 py-2 text-xs font-mono border flex items-center gap-1.5 transition-colors ${
            activeTab === 'products'
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0" />
          <span>
            Kurasi Produk ({products.length})
            {pendingReviewCount > 0 ? ` • ${pendingReviewCount} Baru` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-3 py-2 text-xs font-mono border flex items-center gap-1.5 transition-colors ${
            activeTab === 'orders'
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Receipt className="w-3.5 h-3.5 shrink-0" />
          <span>
            Monitor Penjualan ({allOrders.length})
            {disputedOrdersList.length > 0
              ? ` • ${disputedOrdersList.length} Sengketa`
              : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('withdrawals')}
          className={`px-3 py-2 text-xs font-mono border flex items-center gap-1.5 transition-colors ${
            activeTab === 'withdrawals'
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Wallet className="w-3.5 h-3.5 shrink-0" />
          <span>Withdrawal ({pendingWithdrawals.length} pending)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-3 py-2 text-xs font-mono border flex items-center gap-1.5 transition-colors ${
            activeTab === 'settings'
              ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 shrink-0" />
          <span>Pengaturan & Tarif</span>
        </button>
      </div>

      {/* TAB 1: KURASI & MODERASI PRODUK */}
      {activeTab === 'products' && (
        <section className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-mono uppercase text-zinc-500">
                Kurasi & Moderasi Produk Kreator
              </span>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Cari judul produk, @seller, slug..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Filter Status Moderasi */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: `Semua (${effectiveProducts.length})` },
                {
                  id: 'pending_review',
                  label: `Menunggu Review (${pendingReviewCount})`,
                },
                {
                  id: 'approved',
                  label: `Disetujui (${
                    effectiveProducts.filter(
                      (p) => (p.moderationStatus || 'approved') === 'approved'
                    ).length
                  })`,
                },
                {
                  id: 'rejected',
                  label: `Ditolak (${
                    effectiveProducts.filter(
                      (p) => p.moderationStatus === 'rejected'
                    ).length
                  })`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono border transition-colors ${
                    modFilter === tab.id
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredProducts.map((item) => {
                const modStatus = item.moderationStatus || 'approved';
                const isConfirming = confirmDeleteId === item.id;
                const isRejecting = rejectingId === item.id;
                const isBusy = busyId === item.id;
                const isDownloading = busyId === `dl-${item.id}`;

                return (
                  <div
                    key={item.id}
                    className={`p-4 flex flex-col gap-3 ${
                      modStatus === 'pending_review'
                        ? 'bg-amber-500/[0.04]'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        {item.coverUrl ? (
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            className="w-16 h-12 object-cover border border-zinc-200 dark:border-zinc-800 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-12 border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-zinc-400" />
                          </div>
                        )}

                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100 break-words">
                              {item.title}
                            </span>

                            {/* Lencana Status Kurasi */}
                            {modStatus === 'pending_review' && (
                              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold border border-amber-600/60 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                MENUNGGU KURASI
                              </span>
                            )}
                            {modStatus === 'approved' && (
                              <span className="px-2 py-0.5 text-[10px] font-mono border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]">
                                DISETUJUI TAYANG
                              </span>
                            )}
                            {modStatus === 'rejected' && (
                              <span className="px-2 py-0.5 text-[10px] font-mono border border-[#E05A3A]/60 bg-[#E05A3A]/10 text-[#E05A3A]">
                                DITOLAK KURASI
                              </span>
                            )}

                            {/* Indikator Pernyataan Lisensi */}
                            {item.licenseAccepted && (
                              <span className="px-1.5 py-0.5 text-[10px] font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-500">
                                Lisensi ✓
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
                            <button
                              type="button"
                              onClick={() =>
                                onSelectCreator(item.creatorUsername)
                              }
                              className="text-[#E05A3A] hover:underline"
                            >
                              @{item.creatorUsername}
                            </button>
                            <span>•</span>
                            <span>{formatRupiah(item.price)}</span>
                            <span>•</span>
                            <span>
                              {item.format} ({item.fileSize})
                            </span>
                            <span>•</span>
                            <span>{item.salesCount} terjual</span>
                            <span>•</span>
                            <button
                              type="button"
                              onClick={() => onOpenPrivatePage(item.slug)}
                              className="inline-flex items-center gap-0.5 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] underline"
                            >
                              <span>/s/{item.slug}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>

                          {item.moderationNote && (
                            <div className="text-[11px] font-mono text-[#E05A3A]">
                              Catatan Penolakan: {item.moderationNote}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tombol Aksi Kurasi & Moderasi */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {item.filePath && (
                          <button
                            type="button"
                            onClick={() => handleInspectDownload(item)}
                            disabled={isDownloading}
                            title="Unduh file produk untuk memeriksa kelayakan konten"
                            className="px-2.5 py-1.5 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 flex items-center gap-1 disabled:opacity-50"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {isDownloading ? 'Mengunduh...' : 'Cek File'}
                            </span>
                          </button>
                        )}

                        {modStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateProduct(item, 'approved')
                            }
                            disabled={isBusy}
                            className="px-2.5 py-1.5 text-xs font-mono font-semibold bg-[#3D7A5A] hover:bg-[#316449] text-white flex items-center gap-1 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Setujui</span>
                          </button>
                        )}

                        {!isRejecting && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(item.id);
                              setConfirmDeleteId(null);
                              setRejectNotes((prev) => ({
                                ...prev,
                                [item.id]:
                                  prev[item.id] ?? item.moderationNote ?? '',
                              }));
                            }}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 text-xs font-mono border border-amber-600/60 text-amber-700 dark:text-amber-300 hover:bg-amber-600 hover:text-white flex items-center gap-1 disabled:opacity-50"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleProductVisibility(item)}
                          disabled={isBusy}
                          title="Ubah visibilitas produk"
                          className={`px-2.5 py-1.5 text-xs font-mono border flex items-center gap-1.5 disabled:opacity-50 ${
                            item.visibility === 'public'
                              ? 'border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]'
                              : 'border-zinc-400/50 bg-zinc-500/10 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {item.visibility === 'public' ? (
                            <>
                              <Globe className="w-3.5 h-3.5" />
                              <span>Publik</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Private</span>
                            </>
                          )}
                        </button>

                        {!isConfirming && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(item.id);
                              setRejectingId(null);
                            }}
                            className="px-2.5 py-1.5 text-xs font-mono border border-[#E05A3A]/50 text-[#E05A3A] hover:bg-[#E05A3A] hover:text-white transition-colors flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Panel Alasan Penolakan Kurasi */}
                    {isRejecting && (
                      <div className="p-3 border border-amber-600/60 bg-amber-500/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                        <input
                          type="text"
                          value={rejectNotes[item.id] || ''}
                          onChange={(e) =>
                            setRejectNotes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Alasan penolakan (contoh: File kosong / melanggar hak cipta / deskripsi tidak sesuai)..."
                          className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#111114] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setRejectingId(null)}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 font-mono border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateProduct(item, 'rejected')
                            }
                            disabled={isBusy}
                            className="px-3 py-1.5 font-mono bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-50"
                          >
                            {isBusy ? 'Menyimpan...' : 'Konfirmasi Tolak'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Panel Konfirmasi Hapus Permanen */}
                    {isConfirming && (
                      <div className="p-2.5 border border-[#E05A3A] bg-[#E05A3A]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-zinc-900 dark:text-zinc-100">
                          Moderasi Admin: Hapus permanen produk & file milik @
                          {item.creatorUsername}?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isBusy}
                            className="px-2.5 py-1 font-mono border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(item)}
                            disabled={isBusy}
                            className="px-2.5 py-1 font-mono bg-[#E05A3A] text-white font-semibold disabled:opacity-50"
                          >
                            {isBusy ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-zinc-500">
              Tidak ada produk yang ditemukan pada filter ini.
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MONITOR PENJUALAN & PEMBEKUAN SENGKETA */}
      {activeTab === 'orders' && (
        <section className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-mono uppercase text-zinc-500">
                Seluruh Transaksi QRIS & Kontrol Sengketa
              </span>
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Cari invoice, produk, @seller, email..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Filter Status Transaksi */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: `Semua (${allOrders.length})` },
                {
                  id: 'disputed',
                  label: `Sengketa Dibekukan (${disputedOrdersList.length})`,
                },
                { id: 'held', label: 'Ditahan 36 Jam' },
                { id: 'settled', label: 'Escrow Selesai' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono border ${
                    orderFilter === f.id
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length > 0 ? (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredOrders.map((ord) => {
                const settled = isOrderSettled(ord.availableAt);
                const dStatus = ord.disputeStatus || 'none';
                const isFrozen = dStatus === 'disputed';
                const isRefunded = dStatus === 'refunded';
                const isDisputing = disputingOrderId === ord.id;
                const isOrderBusy = busyId === `ord-${ord.id}`;

                return (
                  <div
                    key={ord.id}
                    className={`p-4 space-y-2.5 text-xs ${
                      isFrozen ? 'bg-[#E05A3A]/[0.05]' : ''
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                            {ord.id}
                          </span>
                          <span className="text-zinc-400">•</span>
                          <button
                            type="button"
                            onClick={() => onSelectCreator(ord.creatorUsername)}
                            className="font-mono text-[#E05A3A] hover:underline"
                          >
                            @{ord.creatorUsername}
                          </button>
                          <span className="text-zinc-400">•</span>
                          <span className="font-mono text-zinc-500">
                            {ord.time}
                          </span>
                        </div>
                        <div className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                          {ord.productTitle}
                        </div>
                        <div className="font-mono text-zinc-500">
                          Pembeli: {ord.buyerEmail} • Hak Penjual:{' '}
                          {formatRupiah(ord.netAmount)}
                        </div>
                        {ord.disputeReason && (
                          <div className="font-mono text-[11px] text-[#E05A3A]">
                            Catatan Sengketa: {ord.disputeReason}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
                        {/* Lencana Status Dana */}
                        {isFrozen ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold border border-[#E05A3A]/70 bg-[#E05A3A]/15 text-[#E05A3A]">
                            <LockKeyhole className="w-3 h-3" />
                            <span>DANA DIBEKUKAN</span>
                          </span>
                        ) : isRefunded ? (
                          <span className="px-2 py-0.5 text-[11px] font-mono border border-zinc-400 bg-zinc-500/10 text-zinc-600 dark:text-zinc-300">
                            Direfund ke Pembeli
                          </span>
                        ) : settled ? (
                          <span className="px-2 py-0.5 text-[11px] font-mono border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]">
                            Escrow Selesai
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono border border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                            <Clock className="w-3 h-3" />
                            <span>
                              Ditahan ({formatHoldCountdown(ord.availableAt)})
                            </span>
                          </span>
                        )}

                        {/* Tombol Kontrol Sengketa */}
                        {!isFrozen && !isRefunded && !isDisputing && (
                          <button
                            type="button"
                            disabled={isOrderBusy}
                            onClick={() => {
                              setDisputingOrderId(ord.id);
                              setDisputeReasons((prev) => ({
                                ...prev,
                                [ord.id]: prev[ord.id] || '',
                              }));
                            }}
                            className="px-2.5 py-1 text-[11px] font-mono border border-[#E05A3A]/60 text-[#E05A3A] hover:bg-[#E05A3A] hover:text-white flex items-center gap-1 disabled:opacity-50"
                          >
                            <LockKeyhole className="w-3 h-3" />
                            <span>Bekukan Dana</span>
                          </button>
                        )}

                        {isFrozen && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isOrderBusy}
                              onClick={() =>
                                handleOrderDisputeAction(
                                  ord,
                                  'resolved_released'
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-mono bg-[#3D7A5A] hover:bg-[#316449] text-white flex items-center gap-1 disabled:opacity-50"
                            >
                              <Unlock className="w-3 h-3" />
                              <span>Lepas Beku</span>
                            </button>
                            <button
                              type="button"
                              disabled={isOrderBusy}
                              onClick={() =>
                                handleOrderDisputeAction(ord, 'refunded')
                              }
                              className="px-2.5 py-1 text-[11px] font-mono border border-zinc-400 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-800 hover:text-white disabled:opacity-50"
                            >
                              Tandai Refund
                            </button>
                          </div>
                        )}

                        <div className="text-right font-mono pl-1">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {formatRupiah(ord.amount)}
                          </div>
                          <div className="text-[11px] text-[#3D7A5A] dark:text-[#6CC094]">
                            Fee +{formatRupiah(ord.platformFee)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Panel Input Alasan Pembekuan Sengketa */}
                    {isDisputing && (
                      <div className="p-3 border border-[#E05A3A]/60 bg-[#E05A3A]/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={disputeReasons[ord.id] || ''}
                          onChange={(e) =>
                            setDisputeReasons((prev) => ({
                              ...prev,
                              [ord.id]: e.target.value,
                            }))
                          }
                          placeholder="Alasan pembekuan dana (contoh: Komplain file rusak dari pembeli via WA)..."
                          className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#111114] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setDisputingOrderId(null)}
                            disabled={isOrderBusy}
                            className="px-2.5 py-1.5 font-mono border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleOrderDisputeAction(ord, 'disputed')
                            }
                            disabled={isOrderBusy}
                            className="px-3 py-1.5 font-mono bg-[#E05A3A] hover:bg-[#c94b2d] text-white font-semibold disabled:opacity-50"
                          >
                            {isOrderBusy ? 'Membekukan...' : 'Konfirmasi Bekukan'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-zinc-500">
              Tidak ada transaksi yang cocok dengan filter ini.
            </div>
          )}
        </section>
      )}

      {/* TAB 3: MONITOR, AUDIT & PROSES WITHDRAWAL */}
      {activeTab === 'withdrawals' && (
        <section className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase text-zinc-500">
              Daftar Penarikan Dana Penjual & Audit Sumber Saldo
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Menunggu Transfer' },
                { id: 'paid', label: 'Selesai' },
                { id: 'rejected', label: 'Ditolak' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setWdFilter(f.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono border ${
                    wdFilter === f.id
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredWithdrawals.length > 0 ? (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filteredWithdrawals.map((wd) => {
                const isBusy = busyId === wd.id;
                const audit = getWithdrawalAuditSummary(wd.creatorUsername);

                return (
                  <div key={wd.id} className="p-4 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                            {wd.id}
                          </span>
                          <span className="text-zinc-400">•</span>
                          <span className="font-mono text-[#E05A3A]">
                            @{wd.creatorUsername}
                          </span>
                          <span className="text-zinc-400">•</span>
                          <span className="font-mono text-zinc-500">
                            {wd.time}
                          </span>
                        </div>
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">
                          Tujuan: {wd.provider} — {wd.accountNumber} (a.n.{' '}
                          {wd.accountName})
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          Potong Saldo: {formatRupiah(wd.amount)} • Admin Fee:{' '}
                          {formatRupiah(wd.adminFee)}
                        </div>
                        {wd.note && (
                          <div className="text-[11px] font-mono text-zinc-500">
                            Catatan Admin: {wd.note}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-mono border ${
                            wd.status === 'paid'
                              ? 'border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#3D7A5A] dark:text-[#6CC094]'
                              : wd.status === 'rejected'
                              ? 'border-[#E05A3A]/50 bg-[#E05A3A]/10 text-[#E05A3A]'
                              : 'border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {wd.status === 'paid'
                            ? 'Selesai Ditransfer'
                            : wd.status === 'rejected'
                            ? 'Ditolak'
                            : 'Menunggu Transfer'}
                        </span>

                        <div className="text-right font-mono">
                          <div className="text-[10px] text-zinc-500">
                            TRANSFER BERSIH
                          </div>
                          <div className="text-base font-bold text-[#3D7A5A] dark:text-[#6CC094] tabular-nums">
                            {formatRupiah(wd.netTransferAmount)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Ringkasan Audit Sumber Transaksi Kreator */}
                    <div className="p-2.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111114] space-y-1.5 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-600 dark:text-zinc-300">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Users className="w-3.5 h-3.5 text-[#E05A3A]" />
                          <span>
                            Audit Sumber Dana: {audit.settledCount}/
                            {audit.totalOrders} order bersih lolos 36 jam (
                            {formatRupiah(audit.settledNetTotal)})
                          </span>
                        </span>
                        <span>Pembeli Unik: {audit.uniqueBuyers} email</span>
                      </div>

                      {audit.frozenCount > 0 && (
                        <div className="text-[#E05A3A] font-semibold">
                          Peringatan — Kreator memiliki {audit.frozenCount}{' '}
                          transaksi sengketa/refund senilai{' '}
                          {formatRupiah(audit.frozenNetTotal)}!
                        </div>
                      )}

                      {audit.repeatBuyers.length > 0 && (
                        <div className="text-amber-700 dark:text-amber-300">
                          Perhatian — Terdeteksi pembeli berulang:{' '}
                          {audit.repeatBuyers
                            .map(([email, cnt]) => `${email} (${cnt}×)`)
                            .join(', ')}
                        </div>
                      )}

                      {audit.recentOrders.length > 0 && (
                        <div className="text-zinc-500 truncate">
                          Invoice terbaru:{' '}
                          {audit.recentOrders
                            .map(
                              (o) =>
                                `${o.id} (${o.buyerEmail} • ${formatRupiah(
                                  o.netAmount
                                )})`
                            )
                            .join(' | ')}
                        </div>
                      )}
                    </div>

                    {wd.status === 'pending' && (
                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={wdNotes[wd.id] || ''}
                          onChange={(e) =>
                            setWdNotes((prev) => ({
                              ...prev,
                              [wd.id]: e.target.value,
                            }))
                          }
                          placeholder="Catatan / No. Referensi Transfer (opsional)..."
                          className="flex-1 px-3 py-1.5 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
                        />

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleProcessWithdrawal(wd.id, 'paid')}
                            className="px-3 py-1.5 text-xs font-mono font-semibold bg-[#3D7A5A] hover:bg-[#316449] disabled:opacity-50 text-white flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Tandai Sudah Ditransfer</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleProcessWithdrawal(wd.id, 'rejected')
                            }
                            className="px-3 py-1.5 text-xs font-mono border border-[#E05A3A] text-[#E05A3A] hover:bg-[#E05A3A] hover:text-white disabled:opacity-50 flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-zinc-500">
              Belum ada pengajuan penarikan dana pada filter ini.
            </div>
          )}
        </section>
      )}

      {/* TAB 4: PENGATURAN WEB, KONTAK & TARIF MONETISASI */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] space-y-5"
        >
          <div className="text-xs font-mono uppercase text-zinc-500">
            Konfigurasi Umum Website, Kontak Bantuan & Monetisasi
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Nama Platform / Website
            </label>
            <input
              type="text"
              required
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Email Dukungan Pembeli (Footer)
              </label>
              <input
                type="email"
                required
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="support@belanja.cv"
                className="w-full px-3 py-2 text-xs font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                WhatsApp Admin (Format 628...)
              </label>
              <input
                type="text"
                required
                value={supportWhatsapp}
                onChange={(e) => setSupportWhatsapp(e.target.value)}
                placeholder="6281234567890"
                className="w-full px-3 py-2 text-xs font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Potongan Order (%)
              </label>
              <input
                type="number"
                required
                min="0"
                max="50"
                step="0.5"
                value={platformFeePercent}
                onChange={(e) => setPlatformFeePercent(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Admin Withdrawal (IDR)
              </label>
              <input
                type="number"
                required
                min="0"
                step="500"
                value={withdrawalAdminFee}
                onChange={(e) => setWithdrawalAdminFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Minimal Tarik (IDR)
              </label>
              <input
                type="number"
                required
                min="10000"
                step="5000"
                value={minWithdrawalAmount}
                onChange={(e) => setMinWithdrawalAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Banner Pengumuman Global (Kosongkan untuk menyembunyikan)
            </label>
            <input
              type="text"
              value={announcementBanner}
              onChange={(e) => setAnnouncementBanner(e.target.value)}
              placeholder="Contoh: Pencairan saldo diproses setiap hari pukul 10.00 - 20.00 WIB."
              className="w-full px-3 py-2 text-xs bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="p-3.5 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Mode Maintenance (Jeda Pembelian Baru)
              </div>
              <p className="text-[11px] text-zinc-500">
                Jika aktif, tombol beli QRIS untuk pengunjung dijeda sementara selama pemeliharaan sistem.
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="w-4 h-4 accent-[#E05A3A]"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 bg-[#E05A3A] hover:bg-[#c94b2d] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>
              {savingSettings
                ? 'Menyimpan...'
                : 'Simpan Pengaturan & Tarif'}
            </span>
          </button>
        </form>
      )}
    </main>
  );
}