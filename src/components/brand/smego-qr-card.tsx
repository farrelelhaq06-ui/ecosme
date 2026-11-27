"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  PhoneCall,
  QrCode,
  Smartphone,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { MascotAvatar } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export const SMEGO_DEFAULT_GREETING =
  "Halo SMEGO, saya ingin bertanya tentang produk";

export const SMEGO_WHATSAPP_NUMBER = "082277812389";

export const SMEGO_WHATSAPP_URL =
  "https://wa.me/6282277812389?text=Halo%20SMEGO%2C%20saya%20ingin%20bertanya%20tentang%20produk";

const SMEGO_QA_FLOWS = [
  {
    id: "intro",
    prompt: "Halo SMEGO, saya ingin bertanya tentang produk",
    badge: "Pengenalan Produk",
    replyTitle: "Halo! Saya SMEGO, Asisten Pintar Energi & Pembiayaan Hijau EcoSME 👋",
    replyBody:
      "EcoSME adalah platform Smart Energy Monitoring & Green Financing Readiness untuk Industri Kecil dan Menengah (IKM) manufaktur di Indonesia. Kami menghubungkan pembacaan smart meter 3-fasa per mesin dengan verifikasi penghematan energi (IPMVP Opsi C), perhitungan jejak karbon Scope 2, EcoSME Green Score (0–100), hingga kesiapan dokumen pengajuan pembiayaan hijau ke bank mitra.",
    highlights: [
      "Monitoring kWh, biaya WBP/LWBP, & kualitas daya (PF, V, A) per mesin",
      "Verifikasi penghematan M&V berbasis regresi produksi harian",
      "EcoSME Green Score transparan & paket data siap-bank (Bank-Ready Dossier)",
    ],
  },
  {
    id: "flow",
    prompt: "Bagaimana alur penggunaan EcoSME dari awal hingga siap pembiayaan?",
    badge: "5 Langkah Penggunaan",
    replyTitle: "Alur Penggunaan EcoSME (Connect → Monitor → Identify → Measure → Prepare)",
    replyBody:
      "Anda dapat memulai hanya dari 1 panel mesin utama tanpa menghentikan produksi. Berikut 5 tahapan alur penggunaannya:",
    highlights: [
      "1. Connect & Pairing: Jepit sensor CT clamp non-intrusif pada panel mesin & daftarkan serial di menu Perangkat IoT.",
      "2. Monitor & Alert: Pantau profil beban 24 jam, porsi jam puncak WBP, faktor daya, dan peringatan anomali otomatis.",
      "3. Measure & Verify (M&V): Bandingkan konsumsi aktual terhadap model regresi baseline untuk membuktikan penghematan Rp & CO₂e.",
      "4. Green Score & Financing: Lengkapi checklist dokumen legalitas, berikan izin berbagi data (consent), dan kirim paket pengajuan ke Bank Mitra.",
    ],
  },
  {
    id: "demo",
    prompt: "Apa saja dimensi fitur yang bisa saya coba di Dashboard Demo?",
    badge: "Panduan Fitur Multi-Dimensi",
    replyTitle: "Seluruh Menu Sidebar Kini Memiliki Tampilan Multi-Dimensi Interaktif",
    replyBody:
      "Setiap menu pada sidebar aplikasi IKM dilengkapi 3–4 sub-dimensi analitik dan simulator interaktif:",
    highlights: [
      "Grup Monitoring: Ringkasan KPI, Monitoring Energi (4 dimensi), Mesin (4 dimensi), & Peringatan (3 dimensi).",
      "Grup Kinerja: Penghematan M&V (4 dimensi), Keberlanjutan & PLTS (4 dimensi), & Green Score (4 dimensi).",
      "Grup Pembiayaan & Sistem: Kesiapan Pembiayaan (4 dimensi), Laporan PDF/CSV (4 dimensi), Perangkat IoT (4 dimensi), & Pengaturan (4 dimensi).",
    ],
  },
];

const SCAN_STEPS = [
  {
    step: "01",
    title: "Scan Kode QR SMEGO",
    desc: "Buka kamera ponsel atau pemindai QR Anda dan arahkan langsung ke kode QR berlogo EcoSME di samping.",
  },
  {
    step: "02",
    title: "Kirim Sapaan Otomatis",
    desc: 'Mulai percakapan dengan pesan: "Halo SMEGO, saya ingin bertanya tentang produk".',
  },
  {
    step: "03",
    title: "Ikuti Alur Penggunaan",
    desc: "SMEGO akan memandu pengenalan fitur dari instalasi sensor IoT, analitik M&V, hingga Green Score.",
  },
  {
    step: "04",
    title: "Praktikkan di Dashboard",
    desc: "Masuk ke mode Demo IKM, Bank Mitra, atau Admin untuk mencoba langsung seluruh simulator.",
  },
];

export function SmegoQrSection({ className }: { className?: string }) {
  const [selectedQa, setSelectedQa] = useState<string>("intro");
  const [copied, setCopied] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const currentFlow =
    SMEGO_QA_FLOWS.find((q) => q.id === selectedQa) ?? SMEGO_QA_FLOWS[0];

  function copyGreeting(text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <section
      id="tanya-smego"
      aria-label="Pengenalan produk dan alur penggunaan bersama SMEGO melalui kode QR"
      className={cn("py-16 lg:py-24", className)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-brand-200/90 bg-gradient-to-br from-forest via-forest to-forest-950 text-white shadow-2xl">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:p-12">
            {/* LEFT 5 COLS: SCANNABLE QR CARD + GREETING PROMPT */}
            <div className="flex flex-col items-center text-center lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-200">
                <QrCode className="size-3.5 text-brand-300" aria-hidden />
                Scan Langsung · Asisten Produk SMEGO
              </div>

              {/* High-Contrast Quiet-Zone QR Box for Instant Camera Scanning */}
              <div className="group relative mt-5 rounded-3xl bg-white p-5 shadow-2xl ring-4 ring-brand-400/30 transition-transform duration-200 hover:scale-[1.02]">
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Perbesar kode QR SMEGO untuk dipindai"
                  className="block focus:outline-none"
                >
                  <Image
                    src="/brand/qr-smego.png"
                    alt="Kode QR SMEGO — Scan untuk pengenalan produk EcoSME dan alur penggunaan"
                    width={250}
                    height={250}
                    className="size-[220px] object-contain sm:size-[248px]"
                    priority
                  />
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-left">
                  <div className="flex items-center gap-2">
                    <MascotAvatar size={28} className="ring-1 ring-brand-300" />
                    <div>
                      <p className="text-[11.5px] font-extrabold text-forest">
                        SCAN TANYA SMEGO
                      </p>
                      <p className="text-[10px] font-medium text-muted">
                        Pengenalan &amp; Alur Produk
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-800 hover:bg-brand-100"
                  >
                    <Maximize2 className="size-3" aria-hidden />
                    Perbesar
                  </button>
                </div>
              </div>

              {/* Greeting Prompt Copy Box */}
              <div className="mt-5 w-full max-w-md rounded-2xl border border-white/15 bg-white/[0.07] p-3.5 text-left backdrop-blur-xs">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-brand-200">
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquareText className="size-3.5 text-brand-300" aria-hidden />
                    Pesan Sapaan Saat Scan QR:
                  </span>
                  <button
                    type="button"
                    onClick={() => copyGreeting(SMEGO_DEFAULT_GREETING)}
                    className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    {copied ? (
                      <>
                        <Check className="size-3 text-brand-300" aria-hidden />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" aria-hidden />
                        Salin Sapaan
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 rounded-xl bg-black/30 px-3 py-2 font-mono text-xs font-semibold text-emerald-200">
                  &ldquo;{SMEGO_DEFAULT_GREETING}&rdquo;
                </p>
                <a
                  href={SMEGO_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-brand-400"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Hubungi WhatsApp Langsung: {SMEGO_WHATSAPP_NUMBER}
                </a>
              </div>
            </div>

            {/* RIGHT 7 COLS: PRODUCT INTRODUCTION, FLOW STEPS & INTERACTIVE SMEGO PREVIEW */}
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-300">
                  Pengenalan Produk &amp; Alur Penggunaan Interaktif
                </p>
                <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                  Kenali EcoSME Lebih Cepat: Scan QR &amp; Sapa{" "}
                  <span className="text-brand-300">&ldquo;Halo SMEGO!&rdquo;</span>
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                  Pindai kode QR di samping menggunakan kamera ponsel Anda untuk memulai sesi pengenalan produk dan panduan alur penggunaan bersama asisten virtual{" "}
                  <strong className="text-white">SMEGO</strong>, atau klik topik pertanyaan di bawah ini untuk melihat simulasi panduannya secara langsung:
                </p>
              </div>

              {/* Interactive Topic Selector Pills */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {SMEGO_QA_FLOWS.map((item) => {
                    const active = item.id === currentFlow.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedQa(item.id)}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all",
                          active
                            ? "border-brand-300 bg-brand-500 text-white shadow-md"
                            : "border-white/15 bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white",
                        )}
                      >
                        &ldquo;{item.prompt}&rdquo;
                      </button>
                    );
                  })}
                </div>

                {/* Simulated SMEGO Reply Bubble */}
                <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-xs">
                  <div className="flex items-start gap-3.5">
                    <MascotAvatar size={42} className="ring-2 ring-brand-300" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-brand-300">
                          SMEGO · Asisten Produk EcoSME
                        </span>
                        <span className="rounded-full bg-brand-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-brand-200 ring-1 ring-brand-400/30">
                          {currentFlow.badge}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-white">
                        {currentFlow.replyTitle}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                        {currentFlow.replyBody}
                      </p>
                      <ul className="mt-3 space-y-1.5 text-xs text-emerald-100">
                        {currentFlow.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <CheckCircle2
                              className="mt-0.5 size-3.5 shrink-0 text-brand-300"
                              aria-hidden
                            />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-Step Usage Flow Strip */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SCAN_STEPS.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl border border-white/10 bg-black/20 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-brand-300">
                        LANGKAH {s.step}
                      </span>
                      <Smartphone className="size-3.5 text-white/45" aria-hidden />
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-white">{s.title}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/65">
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Scannable QR Modal */}
      {zoomOpen && (
        <SmegoQrModal onClose={() => setZoomOpen(false)} />
      )}
    </section>
  );
}

export function SmegoQrModal({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SMEGO_DEFAULT_GREETING);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kode QR Pengenalan Produk & Alur Penggunaan SMEGO"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-brand-200 bg-white p-6 text-ink shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal QR SMEGO"
          className="absolute right-4 top-4 rounded-full bg-gray-100 p-2 text-gray-600 hover:bg-gray-200 hover:text-ink"
        >
          <X className="size-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800 ring-1 ring-brand-200">
            <QrCode className="size-3.5" aria-hidden />
            Scan Kode QR Pengenalan Produk
          </div>

          <h3 className="mt-3 text-xl font-extrabold text-forest">
            Tanya SMEGO: Pengenalan &amp; Alur Produk
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
            Arahkan kamera smartphone Anda ke kode QR di bawah ini untuk langsung memulai percakapan pengenalan produk dan panduan alur penggunaan EcoSME.
          </p>

          {/* Extra-large crisp scannable QR image */}
          <div className="mt-5 rounded-3xl border-2 border-brand-200 bg-white p-5 shadow-lg">
            <Image
              src="/brand/qr-smego.png"
              alt="Kode QR SMEGO berukuran besar untuk dipindai"
              width={300}
              height={300}
              className="size-[260px] object-contain sm:size-[290px]"
              priority
            />
          </div>

          {/* Greeting Prompt Box */}
          <div className="mt-5 w-full rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold text-forest">
                <MascotAvatar size={24} className="ring-1 ring-brand-400" />
                Format Sapaan Otomatis:
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand-800 shadow-2xs ring-1 ring-brand-200 hover:bg-brand-100"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" aria-hidden />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden />
                    Salin Teks
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 rounded-xl bg-white px-3.5 py-2.5 font-mono text-xs font-bold text-brand-900 ring-1 ring-brand-200">
              &ldquo;{SMEGO_DEFAULT_GREETING}&rdquo;
            </p>
            <a
              href={SMEGO_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-500"
            >
              <MessageCircle className="size-4" aria-hidden />
              Chat WhatsApp Langsung: {SMEGO_WHATSAPP_NUMBER}
            </a>
          </div>

          <div className="mt-4 grid w-full grid-cols-2 gap-2.5 text-left text-xs">
            <div className="rounded-xl border border-line bg-canvas p-3">
              <div className="font-bold text-ink">1. Pengenalan Produk</div>
              <p className="mt-0.5 text-[11px] text-muted">
                Penjelasan fitur Smart Energy IoT, M&amp;V IPMVP, &amp; Green Score.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <div className="font-bold text-ink">2. Alur Penggunaan</div>
              <p className="mt-0.5 text-[11px] text-muted">
                Panduan 5 langkah dari pasang sensor hingga pengajuan ke bank mitra.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SmegoQrTopbarTrigger() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title='Scan QR: "Halo SMEGO, saya ingin bertanya tentang produk"'
        className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-bold text-brand-800 ring-1 ring-inset ring-brand-300 transition hover:bg-brand-100"
      >
        <QrCode className="size-3.5 text-brand-700" aria-hidden />
        <span className="hidden sm:inline">Tanya SMEGO (QR)</span>
        <span className="sm:hidden">QR</span>
      </button>
      {open && <SmegoQrModal onClose={() => setOpen(false)} />}
    </>
  );
}

export function SmegoDashboardBanner() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  function copyPrompt() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SMEGO_DEFAULT_GREETING);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <>
      <section
        aria-label="Panduan QR Pengenalan Produk & Alur Penggunaan SMEGO"
        className="mt-6 overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-r from-forest via-forest to-brand-900 p-5 text-white shadow-lg sm:p-6"
      >
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            {/* Scannable QR Thumbnail */}
            <button
              type="button"
              onClick={() => setOpen(true)}
              title="Klik untuk memperbesar kode QR SMEGO"
              className="group relative shrink-0 rounded-2xl bg-white p-3 shadow-xl ring-2 ring-brand-300 transition hover:scale-105"
            >
              <Image
                src="/brand/qr-smego.png"
                alt="Kode QR SMEGO — Scan untuk bertanya tentang produk"
                width={132}
                height={132}
                className="size-[124px] object-contain"
              />
              <span className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-extrabold text-forest">
                <QrCode className="size-3 text-brand-700" aria-hidden />
                SCAN QR SMEGO
              </span>
            </button>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-brand-200 ring-1 ring-white/15">
                <Sparkles className="size-3.5 text-brand-300" aria-hidden />
                Pengenalan Produk &amp; Alur Penggunaan Interaktif
              </div>
              <h3 className="text-lg font-extrabold text-white sm:text-xl">
                Butuh Panduan Cepat? Scan QR &amp; Sapa Asisten SMEGO!
              </h3>
              <p className="max-w-2xl text-xs leading-relaxed text-white/80">
                Pindai kode QR di samping menggunakan ponsel Anda untuk membuka panduan pengenalan produk dan 5 langkah alur penggunaan EcoSME dengan pesan otomatis:{" "}
                <code className="rounded bg-black/30 px-2 py-0.5 font-mono font-semibold text-emerald-200">
                  &ldquo;{SMEGO_DEFAULT_GREETING}&rdquo;
                </code>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
                <a
                  href={SMEGO_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-400"
                >
                  <PhoneCall className="size-3.5" aria-hidden />
                  WhatsApp: {SMEGO_WHATSAPP_NUMBER}
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-white/20"
                >
                  <Maximize2 className="size-3.5" aria-hidden />
                  Perbesar Kode QR
                </button>
                <button
                  type="button"
                  onClick={copyPrompt}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-brand-300" aria-hidden />
                      Sapaan Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden />
                      Salin &ldquo;Halo SMEGO...&rdquo;
                    </>
                  )}
                </button>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-brand-200 hover:text-white hover:underline"
                >
                  <Workflow className="size-3.5" aria-hidden />
                  Lihat Alur Lengkap <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      {open && <SmegoQrModal onClose={() => setOpen(false)} />}
    </>
  );
}
