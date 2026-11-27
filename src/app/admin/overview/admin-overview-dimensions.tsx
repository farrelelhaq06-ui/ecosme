"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  DatabaseZap,
  Router,
  ShieldCheck,
} from "lucide-react";
import type { AuditLog, FinancingApplication, PlatformUser } from "@/lib/domain/types";
import type { FleetDevice } from "@/lib/store/platform-store";
import { cn, fmtDateTime, fmtIdrCompact, fmtNumber, fmtPct, fmtRelative } from "@/lib/utils";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { StatusDot } from "@/components/ui/feedback";
import { DonutChart } from "@/components/charts/donut-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { VIZ } from "@/components/charts/format";
import { DataTable, type Column } from "@/components/data/data-table";

export type AdminOverviewDimensionKey =
  | "health"
  | "tenants"
  | "telemetry"
  | "security";

const DIMENSIONS: {
  key: AdminOverviewDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof Activity;
}[] = [
  {
    key: "health",
    label: "Kesehatan Sistem & Telemetri",
    shortDesc: "Status subsistem ingestion IoT, mesin regresi M&V & armada sensor",
    icon: Activity,
  },
  {
    key: "tenants",
    label: "Pertumbuhan IKM & Mitra Bank",
    shortDesc: "Daftar organisasi IKM terdaftar, volume kWh & status pembiayaan",
    icon: Building2,
  },
  {
    key: "telemetry",
    label: "Trafik Paket IoT & Performa",
    shortDesc: "Perbandingan kelengkapan paket data lintas seluruh perangkat",
    icon: DatabaseZap,
  },
  {
    key: "security",
    label: "Ringkasan Tata Kelola & Keamanan",
    shortDesc: "Distribusi peran pengguna (RBAC) & log aktivitas sistem terbaru",
    icon: ShieldCheck,
  },
];

export function AdminOverviewDimensionsView({
  initialDim,
  fleet,
  users,
  applications,
  auditLogs,
}: {
  initialDim: AdminOverviewDimensionKey;
  fleet: FleetDevice[];
  users: PlatformUser[];
  applications: FinancingApplication[];
  auditLogs: AuditLog[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminOverviewDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminOverviewDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminOverviewDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "health" ||
        urlDim === "tenants" ||
        urlDim === "telemetry" ||
        urlDim === "security")
    ) {
      setActiveDim(urlDim);
    }
  }

  function selectDimension(dim: AdminOverviewDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "health") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const roleSlices = [
    {
      name: "Pengguna IKM",
      value: users.filter((u) => u.role === "ikm").length,
      color: VIZ.green,
    },
    {
      name: "Analis Bank Mitra",
      value: users.filter((u) => u.role === "bank").length,
      color: VIZ.blue,
    },
    {
      name: "Admin Platform",
      value: users.filter((u) => u.role === "admin").length,
      color: VIZ.navy,
    },
  ];

  const fleetColumns: Column<FleetDevice>[] = [
    {
      key: "id",
      header: "ID Sensor & Organisasi",
      render: (d) => (
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink">
            <StatusDot status={d.status} />
            <span>{d.id}</span>
          </div>
          <div className="text-xs text-ink-muted">{d.organization}</div>
        </div>
      ),
    },
    {
      key: "machine",
      header: "Titik Ukur Mesin",
      render: (d) => <span className="text-xs font-medium text-ink">{d.machine}</span>,
    },
    {
      key: "firmware",
      header: "Firmware",
      render: (d) => <Badge tone="neutral">v{d.firmware}</Badge>,
    },
    {
      key: "completeness",
      header: "Kelengkapan 7H",
      align: "right",
      sortValue: (d) => d.completeness,
      render: (d) => (
        <span
          className={cn(
            "font-mono text-xs font-semibold",
            d.completeness >= 0.95
              ? "text-emerald-800"
              : d.completeness >= 0.85
                ? "text-amber-800"
                : "text-danger",
          )}
        >
          {fmtPct(d.completeness * 100, 1)}
        </span>
      ),
    },
    {
      key: "lastSeen",
      header: "Heartbeat Terakhir",
      render: (d) => (
        <span className="text-xs text-ink-muted">{fmtRelative(d.lastSeen)}</span>
      ),
    },
  ];

  const tenantColumns: Column<FinancingApplication>[] = [
    {
      key: "businessName",
      header: "Organisasi IKM",
      render: (a) => (
        <div>
          <div className="font-semibold text-ink">{a.businessName}</div>
          <div className="text-xs text-ink-muted">
            {a.sector} · {a.city}
          </div>
        </div>
      ),
    },
    {
      key: "monthlyKwh",
      header: "Skala Energi / Bln",
      align: "right",
      sortValue: (a) => a.monthlyKwh,
      render: (a) => `${fmtNumber(a.monthlyKwh, 0)} kWh`,
    },
    {
      key: "greenScore",
      header: "Green Score",
      align: "right",
      sortValue: (a) => a.greenScore,
      render: (a) => (
        <Badge tone={a.greenScore >= 65 ? "success" : "warning"}>
          {a.greenScore} / 100
        </Badge>
      ),
    },
    {
      key: "requestedIdr",
      header: "Nilai Proyek Hijau",
      align: "right",
      sortValue: (a) => a.requestedIdr,
      render: (a) => fmtIdrCompact(a.requestedIdr),
    },
  ];

  const auditColumns: Column<AuditLog>[] = [
    {
      key: "at",
      header: "Waktu (WIB)",
      render: (l) => (
        <span className="font-mono text-xs text-ink-muted">{fmtDateTime(l.at)}</span>
      ),
    },
    {
      key: "actor",
      header: "Aktor",
      render: (l) => (
        <div>
          <span className="font-semibold text-ink">{l.actor}</span>{" "}
          <Badge tone="neutral">{l.role.toUpperCase()}</Badge>
        </div>
      ),
    },
    {
      key: "action",
      header: "Aktivitas",
      render: (l) => <span className="text-ink">{l.action}</span>,
    },
    {
      key: "target",
      header: "Target",
      render: (l) => (
        <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-ink">
          {l.target}
        </code>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi ringkasan tata kelola platform EcoSME">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Admin Platform</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk memantau kesehatan subsistem, daftar organisasi tenant IKM, performa paket telemetri IoT, atau keamanan &amp; audit:
            </span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {DIMENSIONS.map((dim, idx) => {
            const Icon = dim.icon;
            const active = activeDim === dim.key;
            return (
              <button
                key={dim.key}
                type="button"
                onClick={() => selectDimension(dim.key)}
                aria-pressed={active}
                className={cn(
                  "group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                  active
                    ? "border-brand-700 bg-brand-900 text-white shadow-sm"
                    : "border-border bg-surface-raised text-ink hover:border-brand-300 hover:bg-brand-50/40",
                )}
              >
                <div
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg border transition-colors",
                    active
                      ? "border-white/15 bg-white/10 text-emerald-300"
                      : "border-brand-100 bg-brand-50 text-brand-800 group-hover:bg-brand-100",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold tracking-tight">
                      {idx + 1}. {dim.label}
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-0.5 line-clamp-2 text-[11px] leading-relaxed",
                      active ? "text-white/75" : "text-ink-muted",
                    )}
                  >
                    {dim.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ================================================================ */}
      {/* DIMENSION 1: KESEHATAN SISTEM & TELEMETRI                        */}
      {/* ================================================================ */}
      {activeDim === "health" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "IoT Ingestion Gateway",
                metric: "99,94% Uptime",
                sub: "Protokol MQTT/TLS & HTTPS JSON",
              },
              {
                name: "M&V Regression Engine",
                metric: "IPMVP Opsi C",
                sub: "Kalkulasi OLS harian & uji R²/CV(RMSE)",
              },
              {
                name: "Green Score Evaluator",
                metric: "Rule-Based v1.4",
                sub: "5 komponen deterministik (total bobot 100%)",
              },
              {
                name: "Consent & Privacy Broker",
                metric: "Zero-Leakage",
                sub: "Filter otomatis berdasarkan izin debitur IKM",
              },
            ].map((svc) => (
              <div
                key={svc.name}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                  <span>{svc.name}</span>
                  <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
                </div>
                <div className="mt-2 font-display text-lg font-bold text-emerald-950">
                  {svc.metric}
                </div>
                <p className="mt-1 text-xs text-emerald-900/80">{svc.sub}</p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader
              title="Pemantauan Armada Sensor Lintas Organisasi IKM"
              subtitle="Status konektivitas dan kelengkapan paket 7 hari terakhir"
              icon={<Router className="size-4" />}
              actions={
                <Link
                  href="/admin/devices"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800 hover:underline"
                >
                  Kelola armada lengkap <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            <CardBody className="p-0">
              <DataTable
                rows={fleet}
                columns={fleetColumns}
                getRowId={(d) => d.id}
                caption="Tabel ringkasan armada perangkat lintas organisasi"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: PERTUMBUHAN IKM & MITRA BANK                        */}
      {/* ================================================================ */}
      {activeDim === "tenants" && (
        <Card>
          <CardHeader
            title="Direktori Organisasi IKM Terdaftar pada Platform EcoSME"
            subtitle="Ringkasan skala konsumsi listrik bulanan, Green Score, dan nilai proyek efisiensi"
            actions={<Badge tone="brand">{applications.length} Organisasi IKM</Badge>}
          />
          <CardBody className="p-0">
            <DataTable
              rows={applications}
              columns={tenantColumns}
              getRowId={(a) => a.id}
              caption="Tabel organisasi IKM terdaftar pada platform"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: TRAFIK PAKET IOT & PERFORMA                         */}
      {/* ================================================================ */}
      {activeDim === "telemetry" && (
        <Card>
          <CardHeader
            title="Kelengkapan Transmisi Data per Perangkat Lintas Tenant (%)"
            subtitle="Perangkat dengan kelengkapan < 90% otomatis ditandai untuk pemeliharaan lapangan"
            actions={<ProvenanceBadge kind="simulated" />}
          />
          <CardBody>
            <HorizontalBarChart
              data={fleet.map((d) => ({
                name: `${d.id} · ${d.organization}`,
                value: Math.round(d.completeness * 1000) / 10,
                color:
                  d.completeness >= 0.95
                    ? VIZ.green
                    : d.completeness >= 0.85
                      ? VIZ.amber
                      : VIZ.red,
                note: d.machine,
              }))}
              unit="pct"
              height={320}
              ariaLabel="Grafik kelengkapan transmisi data perangkat lintas tenant"
            />
          </CardBody>
          <CardFooter className="flex items-center justify-between text-xs text-ink-muted">
            <span>Target SLA kelengkapan data platform: ≥ 95,0%</span>
            <Link
              href="/admin/data-quality"
              className="font-semibold text-brand-800 hover:underline"
            >
              Buka audit kualitas data →
            </Link>
          </CardFooter>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: RINGKASAN TATA KELOLA & KEAMANAN                    */}
      {/* ================================================================ */}
      {activeDim === "security" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Distribusi Akun Pengguna berdasarkan Peran"
              subtitle={`Total ${users.length} akun terdaftar`}
            />
            <CardBody>
              <DonutChart
                data={roleSlices}
                unit="count"
                centerLabel="Pengguna"
                centerValue={`${users.length}`}
                height={230}
                ariaLabel="Proporsi pengguna platform berdasarkan peran"
              />
            </CardBody>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Aliran Log Audit Terbaru"
              subtitle="Aktivitas lintas peran (IKM, Bank Mitra, Admin, dan Sistem)"
              actions={
                <Link
                  href="/admin/audit-logs"
                  className="text-xs font-semibold text-brand-800 hover:underline"
                >
                  Lihat semua →
                </Link>
              }
            />
            <CardBody className="p-0">
              <DataTable
                rows={auditLogs.slice(0, 6)}
                columns={auditColumns}
                getRowId={(l) => l.id}
                caption="Tabel log audit terbaru pada ringkasan admin"
              />
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
