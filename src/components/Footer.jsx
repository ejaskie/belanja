import { useState } from 'react';
import {
  ShieldCheck,
  FileText,
  RotateCcw,
  Lock,
  MessageCircle,
  Mail,
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

function normalizeWhatsappNumber(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export default function Footer({ platformSettings }) {
  const [activeDoc, setActiveDoc] = useState(null); // 'terms' | 'refund' | 'privacy' | 'support' | null

  const siteName = platformSettings?.siteName || 'belanja.cv';
  const supportEmail = platformSettings?.supportEmail || 'support@belanja.cv';
  const rawWhatsapp = platformSettings?.supportWhatsapp || '6281234567890';
  const cleanWhatsapp = normalizeWhatsappNumber(rawWhatsapp);

  const defaultWaText = encodeURIComponent(
    `Halo Admin ${siteName}, saya membutuhkan bantuan terkait transaksi / produk digital.`
  );
  const whatsappUrl = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${defaultWaText}`
    : null;
  const mailtoUrl = `mailto:${supportEmail}?subject=${encodeURIComponent(
    `Bantuan Transaksi / Laporan Produk - ${siteName}`
  )}`;

  const renderDocumentBody = () => {
    if (activeDoc === 'terms') {
      return (
        <div className="space-y-4 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <div className="p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
            Pembaruan Terakhir: Desember 2026 • Berlaku untuk seluruh Pengguna & Kreator {siteName}
          </div>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              1. Peran & Posisi {siteName}
            </h4>
            <p>
              <strong>{siteName}</strong> adalah platform etalase dan distributor produk digital yang menjembatani kreator independen (Penjual) dengan Pembeli. Seluruh aset digital (template, dokumen, kode sumber, aset desain, materi edukasi) diterbitkan dan dimiliki hak ciptanya oleh masing-masing Kreator.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              2. Kewajiban Kreator & Larangan Konten
            </h4>
            <p>
              Kreator menjamin memiliki hak distribusi sah atas setiap produk yang diunggah. {siteName} melarang keras penjualan:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Perangkat lunak bajakan (<em>cracked software</em>), <em>keygen</em>, atau aset berhak cipta tanpa izin.</li>
              <li>Akun curian, data pribadi ilegal, dokumen palsu, atau layanan perjudian/penipuan.</li>
              <li>File kosong, file rusak yang disengaja, atau tautan yang mengandung <em>malware/phishing</em>.</li>
            </ul>
            <p>
              Pelanggaran berakibat pada penghapusan produk permanen, pembekuan saldo <em>escrow</em>, dan pemblokiran akun Kreator.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              3. Sistem Pembayaran QRIS & Perlindungan Escrow 1×36 Jam
            </h4>
            <p>
              Seluruh transaksi diproses melalui kanal pembayaran QRIS resmi. Demi melindungi Pembeli, dana pembayaran tidak langsung dicairkan ke Kreator melainkan ditahan dalam sistem <strong>Escrow selama 1×36 jam</strong> sejak pembayaran terverifikasi lunas.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              4. Penyelesaian Sengketa
            </h4>
            <p>
              Apabila terjadi kendala pada produk atau akses unduhan, Pembeli wajib menghubungi Layanan Bantuan Admin {siteName} terlebih dahulu dalam masa tunggu 36 jam sebelum mengajukan sengketa ke pihak bank atau penyedia gerbang pembayaran.
            </p>
          </section>
        </div>
      );
    }

    if (activeDoc === 'refund') {
      return (
        <div className="space-y-4 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <div className="p-3 border border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Batas Waktu Klaim: 1×36 Jam.</strong> Pengajuan komplain atau pengembalian dana wajib dilakukan maksimal 36 jam setelah pembayaran QRIS berhasil sebelum dana dilepaskan ke saldo Kreator.
            </span>
          </div>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              1. Kriteria Pengajuan Refund yang Disetujui
            </h4>
            <ul className="list-disc pl-4 space-y-1">
              <li>File produk tidak dapat diunduh akibat tautan/arsip rusak di sisi server.</li>
              <li>File yang diterima korup (<em>corrupted</em>), kosong, atau tidak dapat dibuka sesuai format yang dijanjikan.</li>
              <li>Isi produk berbeda secara material dengan judul dan deskripsi yang tercantum di halaman penjualan.</li>
              <li>Terjadi pembayaran ganda (<em>double payment</em>) pada nomor invoice atau produk yang sama.</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              2. Kondisi yang Tidak Dapat Di-refund
            </h4>
            <ul className="list-disc pl-4 space-y-1">
              <li>Pembeli berubah pikiran setelah file produk digital berhasil diunduh dalam kondisi utuh dan sesuai deskripsi.</li>
              <li>Ketidakcocokan perangkat lunak di sisi Pembeli apabila spesifikasi/format file sudah dicantumkan secara jelas pada halaman produk.</li>
              <li>Laporan diajukan melewati jendela perlindungan 1×36 jam setelah transaksi lunas.</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              3. Prosedur Pengajuan & Pencairan Pengembalian Dana
            </h4>
            <p>
              Hubungi Admin {siteName} melalui tombol WhatsApp atau Email Bantuan dengan menyertakan <strong>Nomor Invoice (INV-XXXXXX)</strong>, email pembelian, serta bukti kendala file. Selama proses investigasi, dana transaksi akan dibekukan (<em>freeze</em>). Jika klaim valid, dana dikembalikan penuh ke rekening/e-wallet Pembeli maksimal 1×24 jam kerja.
            </p>
          </section>
        </div>
      );
    }

    if (activeDoc === 'privacy') {
      return (
        <div className="space-y-4 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              1. Data yang Kami Kumpulkan
            </h4>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>Data Pembeli:</strong> Alamat email untuk pengiriman bukti transaksi, verifikasi invoice, dan akses tautan unduhan sementara.
              </li>
              <li>
                <strong>Data Kreator:</strong> Alamat email akun, nama etalase, file produk digital, serta informasi rekening bank atau e-wallet tujuan pencairan dana.
              </li>
              <li>
                <strong>Data Transaksi:</strong> Nominal pembayaran, waktu transaksi, dan status penyelesaian dari mitra penyedia pembayaran QRIS resmi.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              2. Penggunaan & Keamanan Data
            </h4>
            <p>
              {siteName} tidak pernah menjual atau menyewakan data pribadi pengguna kepada pihak ketiga. Data hanya digunakan untuk memproses transaksi, mencegah tindak penipuan (<em>anti-fraud</em>), memenuhi kewajiban audit penyedia pembayaran, dan memfasilitasi dukungan pelanggan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
              3. Penyimpanan File Terproteksi
            </h4>
            <p>
              Aset produk digital disimpan di server penyimpanan terenkripsi dengan kontrol akses ketat dan hanya dapat diakses melalui tautan bertanda tangan (<em>Signed URL</em>) berbatas waktu setelah pembayaran terkonfirmasi.
            </p>
          </section>
        </div>
      );
    }

    // activeDoc === 'support'
    return (
      <div className="space-y-4 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
        <div className="p-3.5 border border-[#3D7A5A]/50 bg-[#3D7A5A]/10 text-[#2D6247] dark:text-[#7BD4A6] flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">
              Jalur Bantuan Prioritas & Penanganan Komplain
            </div>
            <p>
              Mengalami kendala unduhan, file rusak, atau salah nominal pembayaran? Hubungi Admin {siteName} secara langsung agar dana <em>escrow</em> dapat segera ditahan dan dibantu penyelesaiannya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 border border-[#3D7A5A] bg-[#3D7A5A] hover:bg-[#316449] text-white flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Admin</span>
              </div>
              <p className="text-[11px] opacity-90">
                Respon cepat untuk komplain file, cek status invoice, & mediasi escrow.
              </p>
              <span className="font-mono text-[11px] underline">
                +{cleanWhatsapp} →
              </span>
            </a>
          )}

          <a
            href={mailtoUrl}
            className="p-4 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181C] hover:border-[#E05A3A] text-zinc-900 dark:text-zinc-100 flex flex-col justify-between gap-2 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Mail className="w-4 h-4 text-[#E05A3A] shrink-0" />
              <span>Email Dukungan</span>
            </div>
            <p className="text-[11px] text-zinc-500">
              Kirim lampiran bukti pembayaran atau laporan pelanggaran hak cipta.
            </p>
            <span className="font-mono text-[11px] text-[#E05A3A] underline break-all">
              {supportEmail} →
            </span>
          </a>
        </div>

        <div className="p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-1 font-mono text-[11px] text-zinc-500">
          <div>Format Laporan Cepat:</div>
          <div>1. Nomor Invoice (contoh: INV-123456)</div>
          <div>2. Email yang digunakan saat checkout QRIS</div>
          <div>3. Kendala yang dialami (file rusak / tidak sesuai)</div>
        </div>
      </div>
    );
  };

  const modalTitles = {
    terms: 'Syarat & Ketentuan Layanan',
    refund: 'Kebijakan Pengembalian Dana (Refund)',
    privacy: 'Kebijakan Privasi Pengguna',
    support: 'Pusat Bantuan & Kontak Admin',
  };

  return (
    <>
      <footer className="w-full overflow-x-hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] mt-12">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
            {/* Kolom 1: Identitas Platform & Jaminan Escrow */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 bg-[#E05A3A] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  CV
                </span>
                <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-100 text-base">
                  {siteName}
                </span>
              </div>

              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md">
                Platform etalase dan distributor produk digital kreator Indonesia dengan pembayaran QRIS instan dan sistem perlindungan dana <strong>Escrow 1×36 jam</strong>.
              </p>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#3D7A5A]/40 bg-[#3D7A5A]/10 text-[11px] font-mono text-[#2D6247] dark:text-[#7BD4A6]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Proteksi Pembeli • Penahanan Dana 36 Jam</span>
              </div>
            </div>

            {/* Kolom 2: Tautan Legalitas & Kepatuhan */}
            <div className="md:col-span-4 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Legalitas & Kepatuhan
              </div>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc('terms')}
                    className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] transition-colors text-left"
                  >
                    <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>Syarat & Ketentuan</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc('refund')}
                    className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] transition-colors text-left"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>Kebijakan Pengembalian Dana (Refund)</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc('privacy')}
                    className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] transition-colors text-left"
                  >
                    <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>Kebijakan Privasi</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveDoc('support')}
                    className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300 hover:text-[#E05A3A] transition-colors text-left"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Laporkan Masalah Produk / Komplain</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Kolom 3: Kontak Bantuan Langsung (WA & Email Admin) */}
            <div className="md:col-span-3 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Kontak Bantuan Admin
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Ada kendala unduhan atau transaksi QRIS? Hubungi Admin terlebih dahulu untuk penanganan cepat.
              </p>

              <div className="flex flex-col gap-2 pt-0.5">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-[#3D7A5A] hover:bg-[#316449] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp Bantuan</span>
                  </a>
                )}

                <a
                  href={mailtoUrl}
                  className="px-3 py-2 border border-zinc-300 dark:border-zinc-700 hover:border-[#E05A3A] text-zinc-800 dark:text-zinc-200 text-xs font-mono flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#E05A3A] shrink-0" />
                  <span className="truncate">{supportEmail}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
            <span>
              © {new Date().getFullYear()} {siteName} — Digital Creator Storefront & Escrow Platform.
            </span>
            <span>Jam Operasional Bantuan: 09.00 – 21.00 WIB</span>
          </div>
        </div>
      </footer>

      {/* Modal Dokumen Legalitas & Pusat Bantuan */}
      {activeDoc && (
        <div
          onClick={() => setActiveDoc(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] bg-[#F6F4EF] dark:bg-[#141417] border border-zinc-300 dark:border-zinc-700 flex flex-col overflow-hidden"
          >
            {/* Header Modal */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-white dark:bg-[#111114]">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase text-[#E05A3A]">
                  {siteName} • Dokumen Kepatuhan
                </div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {modalTitles[activeDoc]}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Tutup modal"
                className="p-1.5 border border-zinc-300 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Navigasi Cepat Antar Dokumen */}
            <div className="px-4 sm:px-5 py-2 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto bg-zinc-50 dark:bg-[#111114]">
              {[
                { id: 'terms', label: 'Syarat & Ketentuan' },
                { id: 'refund', label: 'Kebijakan Refund' },
                { id: 'privacy', label: 'Kebijakan Privasi' },
                { id: 'support', label: 'Kontak Bantuan' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveDoc(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono border shrink-0 transition-colors ${
                    activeDoc === tab.id
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Konten Dokumen */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1">
              {renderDocumentBody()}
            </div>

            {/* Footer Modal dengan Aksi Bantuan */}
            <div className="px-4 sm:px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-[#3D7A5A] hover:bg-[#316449] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat WhatsApp Admin</span>
                  </a>
                )}
                <a
                  href={mailtoUrl}
                  className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:border-[#E05A3A] inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#E05A3A]" />
                  <span>Email Admin</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="px-3.5 py-1.5 text-xs font-mono border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}