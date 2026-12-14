import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const DEFAULT_MIN_WITHDRAWAL = 50000;
export const DEFAULT_WITHDRAWAL_ADMIN_FEE = 3000;
export const DEFAULT_PLATFORM_FEE_PERCENT = 4;

export const HOLD_DURATION_HOURS = 36;
export const HOLD_DURATION_MS = HOLD_DURATION_HOURS * 60 * 60 * 1000;

export const PAYOUT_PROVIDERS = {
  bank: ['BCA', 'Mandiri', 'BNI', 'BRI', 'SeaBank', 'Bank Jago'],
  ewallet: ['GoPay', 'DANA', 'OVO', 'ShopeePay'],
};

function formatRelativeTime(isoString) {
  if (!isoString) return 'Baru saja';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

export function mapWithdrawalFromDb(row) {
  const amount = Number(row.amount || 0);
  const adminFee = Number(row.admin_fee ?? DEFAULT_WITHDRAWAL_ADMIN_FEE);
  const netTransferAmount =
    row.net_transfer_amount != null
      ? Number(row.net_transfer_amount)
      : Math.max(0, amount - adminFee);

  return {
    id: row.id,
    creatorUsername: row.creator_username,
    amount,
    adminFee,
    netTransferAmount,
    channelType: row.channel_type,
    provider: row.provider,
    accountNumber: row.account_number,
    accountName: row.account_name,
    status: row.status, // 'pending' | 'paid' | 'rejected'
    note: row.note || null,
    createdAt: row.created_at,
    time: formatRelativeTime(row.created_at),
  };
}

export function isOrderDisputed(order) {
  return (order?.disputeStatus || 'none') === 'disputed';
}

export function isOrderRefunded(order) {
  return (order?.disputeStatus || 'none') === 'refunded';
}

export function isOrderSettled(availableAtIso, nowMs = Date.now()) {
  if (!availableAtIso) return true;
  return nowMs >= new Date(availableAtIso).getTime();
}

export function formatHoldCountdown(availableAtIso, nowMs = Date.now()) {
  if (!availableAtIso) return 'Tersedia';
  const remainingMs = new Date(availableAtIso).getTime() - nowMs;
  if (remainingMs <= 0) return 'Tersedia';

  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}j ${minutes}m lagi`;
  }
  return `${minutes}m lagi`;
}

export function formatUnlockDate(availableAtIso) {
  if (!availableAtIso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(availableAtIso));
}

export function calculateWalletSummary(
  orders = [],
  withdrawals = [],
  nowMs = Date.now()
) {
  let settledNetEarned = 0;
  let heldNetBalance = 0;
  let heldCount = 0;
  let frozenAmount = 0;
  let frozenCount = 0;
  let refundedAmount = 0;
  let totalGrossEarned = 0;
  let totalPlatformFee = 0;

  for (const ord of orders) {
    const gross = Number(ord.amount || 0);
    const fee = Number(ord.platformFee || 0);
    const net =
      ord.netAmount != null
        ? Number(ord.netAmount)
        : Math.max(0, gross - fee);

    const dStatus = ord.disputeStatus || 'none';

    if (dStatus === 'refunded') {
      refundedAmount += net;
      continue;
    }

    totalGrossEarned += gross;
    totalPlatformFee += fee;

    if (dStatus === 'disputed') {
      frozenAmount += net;
      frozenCount += 1;
      continue;
    }

    if (isOrderSettled(ord.availableAt, nowMs)) {
      settledNetEarned += net;
    } else {
      heldNetBalance += net;
      heldCount += 1;
    }
  }

  let activeWithdrawn = 0;
  let pendingWithdrawal = 0;
  let completedWithdrawal = 0;

  for (const wd of withdrawals) {
    const amount = Number(wd.amount || 0);
    if (wd.status === 'pending') {
      activeWithdrawn += amount;
      pendingWithdrawal += amount;
    } else if (wd.status === 'paid') {
      activeWithdrawn += amount;
      completedWithdrawal += amount;
    }
  }

  const availableBalance = Math.max(0, settledNetEarned - activeWithdrawn);
  const totalNetEarned = settledNetEarned + heldNetBalance;

  return {
    availableBalance,
    heldBalance: heldNetBalance,
    heldCount,
    frozenAmount,
    frozenBalance: frozenAmount,
    frozenCount,
    refundedAmount,
    disputeAdjusted: true,
    totalGrossEarned,
    totalPlatformFee,
    totalNetEarned,
    activeWithdrawn,
    pendingWithdrawal,
    completedWithdrawal,
  };
}

export async function fetchCreatorWithdrawals(creatorUsername) {
  if (!isSupabaseConfigured || !supabase || !creatorUsername) {
    return [];
  }

  const { data, error } = await supabase
    .from('withdrawals')
    .select('*')
    .eq('creator_username', creatorUsername)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    console.warn('Gagal mengambil riwayat withdrawal:', error.message);
    return [];
  }

  return data.map(mapWithdrawalFromDb);
}

export async function submitWithdrawalRequest({
  amount,
  channelType,
  provider,
  accountNumber,
  accountName,
  minWithdrawal = DEFAULT_MIN_WITHDRAWAL,
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum terhubung.');
  }

  const numericAmount = Math.floor(Number(amount) || 0);
  if (numericAmount < minWithdrawal) {
    throw new Error(
      `Minimal penarikan dana adalah Rp ${minWithdrawal.toLocaleString('id-ID')}.`
    );
  }

  const { data, error } = await supabase.rpc('request_creator_withdrawal', {
    p_amount: numericAmount,
    p_channel_type: channelType,
    p_provider: provider,
    p_account_number: accountNumber,
    p_account_name: accountName,
  });

  if (error) {
    throw new Error(error.message || 'Gagal mengajukan penarikan dana.');
  }

  return mapWithdrawalFromDb(data);
}