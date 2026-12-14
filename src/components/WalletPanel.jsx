import { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Landmark,
  Smartphone,
  ShieldAlert,
  LockKeyhole,
} from 'lucide-react';
import { formatRupiah } from '../data/mockCatalog';
import {
  DEFAULT_MIN_WITHDRAWAL,
  DEFAULT_WITHDRAWAL_ADMIN_FEE,
  PAYOUT_PROVIDERS,
  calculateWalletSummary,
  submitWithdrawalRequest,
} from '../services/walletService';

export default function WalletPanel({
  orders = [],
  withdrawals = [],
  platformSettings,
  onWithdrawalCreated,
}) {
  const minWithdrawal = Number(
    platformSettings?.minWithdrawalAmount ?? DEFAULT_MIN_WITHDRAWAL
  );
  const adminFee = Number(
    platformSettings?.withdrawalAdminFee ?? DEFAULT_WITHDRAWAL_ADMIN_FEE
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form states
  const [channelType, setChannelType] = useState('bank');
  const [provider, setProvider] = useState(PAYOUT_PROVIDERS.bank[0]);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amount, setAmount] = useState(String(minWithdrawal));

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (withdrawals.length > 0 && !accountNumber) {
      const last = withdrawals[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setChannelType(last.channelType || 'bank');
      setProvider(last.provider || PAYOUT_PROVIDERS.bank[0]);
      setAccountNumber(last.accountNumber || '');
      setAccountName(last.accountName || '');
    }
  }, [withdrawals, accountNumber]);

  // Hitung dana yang sedang dibekukan karena sengketa/refund
  const disputeStats = useMemo(() => {
    const frozenOrders = orders.filter((o) =>
      ['disputed', 'refunded'].includes(o.disputeStatus || 'none')
    );
    const frozenAmount = frozenOrders.reduce(
      (sum, o) => sum + Number(o.netAmount || 0),
      0
    );
    return {
      count: frozenOrders.length,
      amount: frozenAmount,
    };
  }, [orders]);

  const baseSummary = calculateWalletSummary(orders, withdrawals, nowMs);

  // Amankan saldo tersedia & saldo ditahan agar dana sengketa tidak ikut terbuka
  const safeAvailableBalance = Math.max(
    0,
    Number(baseSummary.availableBalance || 0) -
      (baseSummary.disputeAdjusted ? 0 : disputeStats.amount)
  );

  const summary = {
    ...baseSummary,
    availableBalance: safeAvailableBalance,
    frozenBalance: baseSummary.frozenBalance ?? disputeStats.amount,
    frozenCount: baseSummary.frozenCount ?? disputeStats.count,
  };

  const canWithdraw = summary.availableBalance >= minWithdrawal;

  const numericAmount = Math.floor(Number(amount) || 0);
  const estimatedNetTransfer = Math.max(0, numericAmount - adminFee);

  const handleSelectChannel = (nextChannel) => {
    setChannelType(nextChannel);
    setProvider(PAYOUT_PROVIDERS[nextChannel][0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg('');
    setSuccessMsg('');

    if (numericAmount < minWithdrawal) {
      setErrorMsg(
        `Minimal penarikan saldo adalah ${formatRupiah(minWithdrawal)}.`
      );
      return;
    }

    if (numericAmount > summary.availableBalance) {
      setErrorMsg(
        `Nominal melebihi saldo tersedia (${formatRupiah(
          summary.availableBalance
        )}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitWithdrawalRequest({
        amount: numericAmount,
        channelType,
        provider,
        accountNumber,
        accountName,
        minWithdrawal,
      });

      onWithdrawalCreated(created);
      setIsFormOpen(false);
      setSuccessMsg(
        `Pengajuan penarikan ${formatRupiah(
          created.amount
        )} (bersih diterima ${formatRupiah(
          created.netTransferAmount
        )}) ke ${created.provider} berhasil dicatat (${created.id}).`
      );
      setTimeout(() => setSuccessMsg(''), 5500);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memproses penarikan dana.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* 3 Kartu Ringkasan Saldo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Saldo Tersedia */}
        <div className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
              <span>SALDO BERSIH TERSEDIA</span>
              <Wallet className="w-4 h-4 text-[#3D7A5A]" />
            </div>
            <div className="text-2xl font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formatRupiah(summary.availableBalance)}
            </div>
            <p className="text-[11px] text-zinc-500">
              Minimal {formatRupiah(minWithdrawal)} • Admin{' '}
              {formatRupiah(adminFee)}/tarik
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setAmount(
                String(
                  Math.max(
                    minWithdrawal,
                    Math.min(summary.availableBalance, minWithdrawal)
                  )
                )
              );
              setIsFormOpen((prev) => !prev);
            }}
            disabled={!canWithdraw}
            className={`w-full py-2 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              canWithdraw
                ? 'bg-[#3D7A5A] hover:bg-[#316449] text-white'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400 border border-zinc-200 dark:border-zinc-800 cursor-not-allowed'
            }`}
          >
            <span>
              {canWithdraw
                ? isFormOpen
                  ? 'Tutup Form Penarikan'
                  : 'Tarik Saldo Sekarang'
                : `Minimal Saldo ${formatRupiah(minWithdrawal)}`}
            </span>
            {canWithdraw && <ArrowUpRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* 2. Saldo Ditahan 1x36 Jam & Dana Sengketa */}
        <div className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
              <span>SALDO DITAHAN (1×36 JAM)</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatRupiah(summary.heldBalance)}
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              {summary.heldCount > 0
                ? `${summary.heldCount} transaksi menunggu masa verifikasi 36 jam.`
                : 'Tidak ada dana yang sedang ditahan saat ini.'}
            </p>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1 text-zinc-500">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Escrow 36 jam</span>
            </span>
            {summary.frozenAmount > 0 && (
              <span className="inline-flex items-center gap-1 text-[#E05A3A]">
                <LockKeyhole className="w-3.5 h-3.5 shrink-0" />
                <span>Sengketa: {formatRupiah(summary.frozenAmount)}</span>
              </span>
            )}
          </div>
        </div>

        {/* 3. Total Penarikan & Omzet */}
        <div className="p-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-mono text-zinc-500">
              TOTAL DITARIK / PENDAPATAN
            </div>
            <div className="text-2xl font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formatRupiah(summary.activeWithdrawn)}
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">
              Pendapatan Bersih: {formatRupiah(summary.totalNetEarned)} (Kotor:{' '}
              {formatRupiah(summary.totalGrossEarned)})
            </p>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-500">
            <span>Diproses: {formatRupiah(summary.pendingWithdrawal)}</span>
            <span>Selesai: {formatRupiah(summary.completedWithdrawal)}</span>
          </div>
        </div>
      </div>

      {summary.frozenCount > 0 && (
        <div className="p-3 border border-[#E05A3A]/60 bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-start gap-2">
          <LockKeyhole className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Terdapat <strong>{summary.frozenCount} transaksi</strong> senilai{' '}
            <strong className="font-mono">
              {formatRupiah(summary.frozenAmount)}
            </strong>{' '}
            yang sedang dibekukan Admin untuk pemeriksaan sengketa pembeli.
          </span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 border border-[#3D7A5A] bg-[#3D7A5A]/10 text-xs font-medium text-[#2D6247] dark:text-[#7BD4A6] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Formulir Pengajuan Withdrawal */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-5 border border-[#3D7A5A] bg-white dark:bg-[#141417] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Pengajuan Penarikan Dana (Withdrawal)
              </h2>
              <p className="text-xs text-zinc-500">
                Saldo tersedia:{' '}
                <strong className="font-mono text-zinc-900 dark:text-zinc-100">
                  {formatRupiah(summary.availableBalance)}
                </strong>{' '}
                • Biaya admin flat:{' '}
                <strong className="font-mono text-zinc-900 dark:text-zinc-100">
                  {formatRupiah(adminFee)}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectChannel('bank')}
                className={`px-3 py-1.5 text-xs font-mono border flex items-center gap-1.5 ${
                  channelType === 'bank'
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>Transfer Bank</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectChannel('ewallet')}
                className={`px-3 py-1.5 text-xs font-mono border flex items-center gap-1.5 ${
                  channelType === 'ewallet'
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>E-Wallet</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 border border-[#E05A3A] bg-[#E05A3A]/10 text-xs text-[#E05A3A] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {channelType === 'bank' ? 'Bank Tujuan' : 'Penyedia E-Wallet'}
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#141417] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100"
              >
                {PAYOUT_PROVIDERS[channelType].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {channelType === 'bank'
                  ? 'Nomor Rekening *'
                  : 'Nomor HP E-Wallet *'}
              </label>
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) =>
                  setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))
                }
                placeholder={
                  channelType === 'bank'
                    ? 'Contoh: 8830192837'
                    : 'Contoh: 08123456789'
                }
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#3D7A5A]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Nama Pemilik Rekening *
              </label>
              <input
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Sesuai buku tabungan / akun"
                className="w-full px-3 py-2 text-sm bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#3D7A5A]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-zinc-700 dark:text-zinc-300">
                  Nominal Tarik (IDR) *
                </label>
                <button
                  type="button"
                  onClick={() => setAmount(String(summary.availableBalance))}
                  className="font-mono text-[11px] text-[#3D7A5A] hover:underline"
                >
                  Tarik Semua
                </button>
              </div>
              <input
                type="number"
                required
                min={minWithdrawal}
                max={summary.availableBalance}
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#3D7A5A]"
              />
            </div>
          </div>

          {/* Rincian Kalkulasi Pencairan */}
          <div className="p-3 bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-4 text-zinc-600 dark:text-zinc-400">
              <span>Potong Saldo: {formatRupiah(numericAmount)}</span>
              <span>•</span>
              <span>Biaya Admin: -{formatRupiah(adminFee)}</span>
            </div>
            <div className="font-semibold text-[#3D7A5A] dark:text-[#6CC094]">
              Dana Bersih Diterima: {formatRupiah(estimatedNetTransfer)}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold bg-[#3D7A5A] hover:bg-[#316449] disabled:opacity-50 text-white"
            >
              {submitting ? 'Memproses Penarikan...' : 'Konfirmasi Penarikan Dana'}
            </button>
          </div>
        </form>
      )}

      {/* Riwayat Penarikan Dana */}
      {withdrawals.length > 0 && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417]">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-mono uppercase text-zinc-500">
            Riwayat Penarikan Dana ({withdrawals.length})
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {withdrawals.map((wd) => (
              <div
                key={wd.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    {wd.provider} • {wd.accountNumber} ({wd.accountName})
                  </div>
                  <div className="font-mono text-zinc-500">
                    {wd.id} • {wd.time} • Potong saldo {formatRupiah(wd.amount)}{' '}
                    (Admin {formatRupiah(wd.adminFee)})
                  </div>
                </div>

                <div className="flex items-center gap-3">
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
                      : 'Sedang Diproses'}
                  </span>

                  <div className="text-right font-mono">
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      Terima {formatRupiah(wd.netTransferAmount)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}