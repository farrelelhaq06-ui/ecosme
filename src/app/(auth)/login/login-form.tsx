"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ClipboardCheck,
  DatabaseZap,
  FileText,
  Gauge,
  Landmark,
  LayoutDashboard,
  Leaf,
  Loader2,
  PiggyBank,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import { demoLoginAction, loginAction, type FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending ? "Memproses…" : children}
    </Button>
  );
}

interface RoleDimensionPreview {
  label: string;
  sub: string;
  nextHref: string;
  icon: typeof LayoutDashboard;
}

const ROLE_CONFIGS: {
  role: "ikm" | "bank" | "admin";
  title: string;
  desc: string;
  badge: string;
  icon: typeof Building2;
  defaultNext: string;
  dimensions: RoleDimensionPreview[];
}[] = [
  {
    role: "ikm",
    title: "Pemilik IKM · Rina Wulandari",
    desc: "CV Maju Logam Presisi (fiktif): monitoring, M&V, pembiayaan",
    badge: "10 Modul · 35 Sub-Dimensi",
    icon: Building2,
    defaultNext: "/app/overview",
    dimensions: [
      { label: "Monitoring Energi & Mesin", sub: "Tren 24 jam, WBP/LWBP & PF", nextHref: "/app/energy?dim=consumption", icon: Zap },
      { label: "Penghematan (M&V IPMVP)", sub: "Verifikasi regresi & simulator ROI", nextHref: "/app/savings?dim=verification", icon: PiggyBank },
      { label: "Keberlanjutan & PLTS", sub: "Emisi Scope 2 & simulasi dekarbonisasi", nextHref: "/app/sustainability?dim=footprint", icon: Leaf },
      { label: "Green Score & Pembiayaan", sub: "Simulator skor 0–100 & cicilan hijau", nextHref: "/app/green-score?dim=breakdown", icon: Gauge },
    ],
  },
  {
    role: "bank",
    title: "Analis Bank · Andi Pratama",
    desc: "Bank Mitra (Demo): pipeline & peninjauan pengajuan",
    badge: "4 Modul · 16 Sub-Dimensi",
    icon: Landmark,
    defaultNext: "/bank/overview",
    dimensions: [
      { label: "Ringkasan Portofolio Hijau", sub: "Distribusi kredit, dampak CO₂e & simulator kuota", nextHref: "/bank/overview?dim=portfolio", icon: LayoutDashboard },
      { label: "Pipeline & Matriks IKM", sub: "Komparasi skor, profil sektor & audit consent", nextHref: "/bank/pipeline?dim=candidates", icon: Workflow },
      { label: "Keputusan & Underwriting", sub: "Komite kredit, bedah M&V & kalkulator DSCR", nextHref: "/bank/applications?dim=queue", icon: ClipboardCheck },
      { label: "Laporan Komite & ESG Bank", sub: "Bundel taksonomi hijau, pratinjau PDF & CSV", nextHref: "/bank/reports?dim=bundles", icon: FileText },
    ],
  },
  {
    role: "admin",
    title: "Admin Platform · Sari Nugroho",
    desc: "Pengguna, perangkat, kualitas data, metodologi",
    badge: "6 Modul · 24 Sub-Dimensi",
    icon: ShieldCheck,
    defaultNext: "/admin/overview",
    dimensions: [
      { label: "Kesehatan Platform & Tenant", sub: "Performa sistem, pertumbuhan IKM & trafik IoT", nextHref: "/admin/overview?dim=health", icon: LayoutDashboard },
      { label: "Pengguna & Armada Sensor", sub: "Direktori RBAC, undangan & manajemen OTA firmware", nextHref: "/admin/users?dim=directory", icon: Users },
      { label: "Kualitas Data Lintas IKM", sub: "Kelengkapan interval, anomali & kepatuhan SLA", nextHref: "/admin/data-quality?dim=completeness", icon: DatabaseZap },
      { label: "Editor Bobot Score & Audit", sub: "Konfigurasi rumus Green Score & jejak audit global", nextHref: "/admin/green-score?dim=weights", icon: SlidersHorizontal },
    ],
  },
];

function RoleInteractiveCard({
  cfg,
  expanded,
  onToggleExpand,
  selectedNext,
  onSelectNext,
}: {
  cfg: (typeof ROLE_CONFIGS)[number];
  expanded: boolean;
  onToggleExpand: () => void;
  selectedNext: string;
  onSelectNext: (href: string) => void;
}) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("role") === cfg.role;
  const Icon = cfg.icon;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border transition-all",
        expanded
          ? "border-brand-400 bg-brand-50/35 shadow-sm ring-1 ring-brand-300/60"
          : "border-line bg-white hover:border-brand-300",
      )}
    >
      <div className="flex items-center justify-between gap-2 p-3.5">
        <button
          type="submit"
          name="role"
          value={cfg.role}
          disabled={pending}
          onClick={() => onSelectNext(cfg.defaultNext)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-60"
        >
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-lg transition-colors [&_svg]:size-5",
              expanded
                ? "bg-forest text-brand-300"
                : "bg-brand-50 text-brand-600",
            )}
          >
            {mine ? <Loader2 className="animate-spin" /> : <Icon />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-semibold text-ink">{cfg.title}</span>
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-bold text-brand-700 ring-1 ring-brand-200">
                {cfg.badge}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[12.5px] text-muted">
              {cfg.desc}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          title="Lihat dimensi fitur portal ini"
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition",
            expanded
              ? "border-brand-300 bg-white text-brand-800 shadow-2xs"
              : "border-line bg-canvas text-muted hover:border-brand-200 hover:text-ink",
          )}
        >
          <span className="hidden sm:inline">Dimensi</span>
          <ChevronDown
            className={cn("size-3.5 transition-transform", expanded && "rotate-180")}
            aria-hidden
          />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-brand-200/70 bg-white/90 px-3.5 py-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1 text-brand-800">
              <Sparkles className="size-3 text-brand-600" aria-hidden />
              Klik dimensi di bawah untuk langsung masuk &amp; membuka modulnya:
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {cfg.dimensions.map((d) => {
              const DimIcon = d.icon;
              const isTarget = selectedNext === d.nextHref && mine;
              return (
                <button
                  key={d.nextHref}
                  type="submit"
                  name="role"
                  value={cfg.role}
                  disabled={pending}
                  onClick={() => onSelectNext(d.nextHref)}
                  className="group flex items-start gap-2.5 rounded-lg border border-line bg-canvas/60 p-2.5 text-left transition hover:border-brand-400 hover:bg-brand-50/60 disabled:opacity-60"
                >
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-white text-brand-700 shadow-2xs ring-1 ring-line group-hover:bg-brand-600 group-hover:text-white">
                    {isTarget ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <DimIcon className="size-3.5" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1 text-[12px] font-semibold text-ink group-hover:text-brand-900">
                      <span className="truncate">{d.label}</span>
                      <ArrowRight className="size-3 shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </span>
                    <span className="block truncate text-[11px] text-muted">
                      {d.sub}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex justify-end">
            <button
              type="submit"
              name="role"
              value={cfg.role}
              disabled={pending}
              onClick={() => onSelectNext(cfg.defaultNext)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-brand-800 disabled:opacity-60"
            >
              Masuk ke Beranda {cfg.title.split("·")[0].trim()}
              <ArrowRight className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(loginAction, { ok: false });
  const [expandedRole, setExpandedRole] = useState<"ikm" | "bank" | "admin" | null>("bank");
  const [targetNext, setTargetNext] = useState<string>(next ?? "");
  const nextInputRef = useRef<HTMLInputElement>(null);

  function handleSelectNext(href: string) {
    const dest = next || href;
    if (nextInputRef.current) {
      nextInputRef.current.value = dest;
    }
    setTargetNext(dest);
  }

  return (
    <div className="space-y-8">
      <form action={demoLoginAction} className="space-y-2.5" aria-label="Masuk dengan akun demo">
        <input ref={nextInputRef} type="hidden" name="next" defaultValue={next ?? ""} />
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold text-ink">Masuk cepat dengan akun demo</p>
          <span className="text-[11.5px] text-muted">Klik &ldquo;Dimensi&rdquo; untuk pilih sub-fitur</span>
        </div>
        {ROLE_CONFIGS.map((cfg) => (
          <RoleInteractiveCard
            key={cfg.role}
            cfg={cfg}
            expanded={expandedRole === cfg.role}
            onToggleExpand={() =>
              setExpandedRole((prev) => (prev === cfg.role ? null : cfg.role))
            }
            selectedNext={targetNext}
            onSelectNext={handleSelectNext}
          />
        ))}
      </form>

      <div className="relative text-center text-[12px] text-muted">
        <span className="absolute inset-x-0 top-1/2 h-px bg-line" aria-hidden />
        <span className="relative bg-white px-3">atau masuk dengan email</span>
      </div>

      <form action={action} className="space-y-4" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        {state.message && <Callout tone="danger">{state.message}</Callout>}
        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="nama@usaha.co.id" aria-invalid={!!state.fieldErrors?.email} required />
        </Field>
        <Field label="Kata sandi" htmlFor="password" error={state.fieldErrors?.password} hint="Akun demo memakai kata sandi: ecosme-demo">
          <Input id="password" name="password" type="password" autoComplete="current-password" aria-invalid={!!state.fieldErrors?.password} required />
        </Field>
        <Submit>Masuk</Submit>
      </form>
    </div>
  );
}
