import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone, QrCode } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import {
  SMEGO_DEFAULT_GREETING,
  SMEGO_WHATSAPP_NUMBER,
  SMEGO_WHATSAPP_URL,
} from "@/components/brand/smego-qr-card";

const COLS = [
  {
    title: "Produk",
    links: [
      { href: "/solutions", label: "Solusi" },
      { href: "/how-it-works", label: "Cara Kerja" },
      { href: "/pricing", label: "Harga" },
      { href: "/login", label: "Jelajahi Dashboard Demo" },
    ],
  },
  {
    title: "Perusahaan",
    links: [
      { href: "/about", label: "Tentang EcoSME" },
      { href: "/about#transparansi", label: "Transparansi Data" },
      { href: "/register", label: "Daftar" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Kebijakan Privasi" },
      { href: "/terms", label: "Syarat Layanan" },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="bg-forest-950 text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.35fr_repeat(3,0.75fr)_1.25fr] lg:px-8">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-[14px] leading-6">Smart Energy. Measurable Savings. Smarter Green Financing.</p>
          <p className="mt-1 text-[13px] text-white/50">Pantau Energi, Optimalkan Biaya, Siapkan Pembiayaan Hijau.</p>
          <ul className="mt-6 space-y-2 text-[13px]">
            <li className="flex items-center gap-2">
              <Mail className="size-4 text-brand-400" aria-hidden /> halo@ecosme.example <span className="text-white/40">(placeholder)</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-4 text-brand-400" aria-hidden />
              <a
                href={SMEGO_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-300 underline-offset-2 hover:text-white hover:underline"
              >
                WhatsApp: {SMEGO_WHATSAPP_NUMBER}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-brand-400" aria-hidden /> Indonesia <span className="text-white/40">(alamat menyusul)</span>
            </li>
          </ul>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        {/* Scannable SMEGO QR Card in Footer */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-brand-300">
            <QrCode className="size-3.5" aria-hidden />
            Scan Tanya SMEGO
          </div>
          <div className="mt-3 flex items-center gap-3.5">
            <div className="shrink-0 rounded-xl bg-white p-2 shadow-md">
              <Image
                src="/brand/qr-smego.png"
                alt="Kode QR SMEGO — Pengenalan Produk & Alur Penggunaan"
                width={92}
                height={92}
                className="size-[88px] object-contain"
              />
            </div>
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-white">
                Pengenalan Produk &amp; Alur Penggunaan
              </p>
              <p className="mt-1 rounded-lg bg-black/30 px-2 py-1.5 font-mono text-[11px] text-emerald-200">
                &ldquo;{SMEGO_DEFAULT_GREETING}&rdquo;
              </p>
              <a
                href={SMEGO_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-brand-400"
              >
                <MessageCircle className="size-3.5" aria-hidden />
                WA: {SMEGO_WHATSAPP_NUMBER}
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-[12px] text-white/50 sm:px-6 md:flex-row md:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} EcoSME. Prototipe untuk kompetisi inovasi.</p>
          <p className="max-w-2xl md:text-right">
            Disclaimer demo: data, angka, dan nama usaha pada dashboard adalah simulasi. Harga paket bersifat usulan. EcoSME belum memiliki kemitraan resmi dengan
            lembaga keuangan mana pun; nama &quot;Bank Mitra (Demo)&quot; adalah fiktif.
          </p>
        </div>
      </div>
    </footer>
  );
}
