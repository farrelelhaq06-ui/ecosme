"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DatabaseZap,
  ShieldAlert,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import type { FleetDevice } from "@/lib/store/platform-store";
import { cn, fmtDateTime, fmtNumber, fmtPct } from "@/lib/utils";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/feedback";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { VIZ } from "@/components/charts/format";
import { DataTable, type Column } from "@/components/data/data-table";

export type AdminQualityDimensionKey =
  | "completeness"
  | "anomalies"
  | "pipeline"
  | "sla";

export interface AdminGapRow {
  id: string;
  deviceId: string;
  organization: string;
  machineName: string;
  from: string;
  to: string;
  hours: number;
}

const DIMENSIONS: {
  key: AdminQualityDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof DatabaseZap;
}[] = [
  {
    key: "completeness",
    label: "Kelengkapan Data Lintas Tenant",
    shortDesc: "Persentase interval per jam yang diterima per unit & organisasi",
    icon: DatabaseZap,
  },
  {
    key: "anomalies",
    label: "Deteksi Out-of-Range & Celah",
    shortDesc: "Log celah transmisi ≥ 2 jam & pembacaan tegangan anomali",
    icon: ShieldAlert,
  },
  {
    key: "pipeline",
    label: "Aturan Validasi & Sanitasi",
    shortDesc: "5 aturan deterministik pemeriksaan kualitas paket JSON IoT",
    icon: Workflow,
  },
  {
    key: "sla",
    label: "Kepatuhan SLA Data M&V",
    shortDesc: "Evaluasi ambang kelengkapan ≥ 95% untuk syarat pembiayaan hijau",
    icon: ShieldCheck,
  },
];

export function AdminQualityDimensionsView({
  initialDim,
  fleet,
  gaps,
  expectedIntervals,
  receivedIntervals,
  outOfRangeCount,
}: {
  initialDim: AdminQualityDimensionKey;
  fleet: FleetDevice[];
  gaps: AdminGapRow[];
  expectedIntervals: number;
  receivedIntervals: number;
  outOfRangeCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminQualityDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminQualityDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminQualityDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "completeness" ||
        urlDim === "anomalies" ||
        urlDim === "pipeline" ||
        urlDim === "sla")
    ) {
      setActiveDim(urlDim);
    }
  }

  function selectDimension(dim: AdminQualityDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "completeness") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Group completeness by organization
  const orgMap = new Map<string, { sum: number; count: number }>();
  for (const d of fleet) {
    const cur = orgMap.get(d.organization) ?? { sum: 0, count: 0 };
    cur.sum += d.completeness;
    cur.count += 1;
    orgMap.set(d.organization, cur);
  }
  const orgRows = Array.from(orgMap.entries()).map(([org, v]) => ({
    organization: org,
    deviceCount: v.count,
    completenessPct: (v.sum / Math.max(1, v.count)) * 100,
  }));

  const gapColumns: Column<AdminGapRow>[] = [
    {
      key: "device",
      header: "Sensor & Organisasi",
      render: (g) => (
        <div>
          <div className="font-semibold text-ink">
            {g.deviceId} · {g.machineName}
          </div>
          <div className="text-xs text-ink-muted">{g.organization}</div>
        </div>
      ),
    },
    {
      key: "from",
      header: "Mulai Celah (WIB)",
      render: (g) => <span className="text-xs text-ink">{fmtDateTime(g.from)}</span>,
    },
    {
      key: "to",
      header: "Selesai Celah (WIB)",
      render: (g) => <span className="text-xs text-ink">{fmtDateTime(g.to)}</span>,
    },
    {
      key: "hours",
      header: "Durasi",
      align: "right",
      sortValue: (g) => g.hours,
      render: (g) => (
        <Badge tone={g.hours >= 6 ? "danger" : "warning"}>{g.hours} jam</Badge>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi audit kualitas data platform">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Kualitas Data</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk memeriksa kelengkapan data lintas organisasi, log anomali &amp; celah transmisi, aturan validasi pipeline, atau kepatuhan SLA M&amp;V:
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
      {/* DIMENSION 1: KELENGKAPAN DATA LINTAS TENANT                      */}
      {/* ================================================================ */}
      {activeDim === "completeness" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="Kelengkapan Interval Per Jam per Organisasi IKM (%)"
              subtitle="Ambang minimum kelayakan pelaporan M&V adalah ≥ 95%"
              actions={<ProvenanceBadge kind="simulated" />}
            />
            <CardBody>
              <HorizontalBarChart
                data={orgRows.map((o) => ({
                  name: o.organization,
                  value: Math.round(o.completenessPct * 10) / 10,
                  color:
                    o.completenessPct >= 95
                      ? VIZ.green
                      : o.completenessPct >= 88
                        ? VIZ.amber
                        : VIZ.red,
                  note: `${o.deviceCount} perangkat terpasang`,
                }))}
                unit="pct"
                height={240}
                ariaLabel="Perbandingan kelengkapan data per organisasi IKM"
              />
            </CardBody>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader
              title="Statistik Paket Telemetri (30 Hari)"
              subtitle="Audit integritas data CV Maju Logam Presisi"
            />
            <CardBody className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3.5">
                <span className="text-ink-muted">Interval Diharapkan</span>
                <span className="font-mono font-bold text-ink">
                  {fmtNumber(expectedIntervals, 0)} paket
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3.5">
                <span className="text-ink-muted">Interval Valid Diterima</span>
                <span className="font-mono font-bold text-emerald-800">
                  {fmtNumber(receivedIntervals, 0)} paket
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3.5">
                <span className="text-ink-muted">Pembacaan Di Luar Rentang</span>
                <Badge tone="warning">{outOfRangeCount} interval ditandai</Badge>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: DETEKSI OUT-OF-RANGE & CELAH                        */}
      {/* ================================================================ */}
      {activeDim === "anomalies" && (
        <Card>
          <CardHeader
            title="Log Celah Transmisi Data (≥ 2 Jam Berturut-turut)"
            subtitle="Setiap celah dicatat secara transparan tanpa interpolasi sintetis pada periode M&V"
            actions={<Badge tone="warning">{gaps.length} Celah Tercatat</Badge>}
          />
          <CardBody className="p-0">
            <DataTable
              rows={gaps}
              columns={gapColumns}
              getRowId={(g) => g.id}
              caption="Tabel log celah transmisi data lintas perangkat"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: ATURAN VALIDASI & SANITASI                          */}
      {/* ================================================================ */}
      {activeDim === "pipeline" && (
        <Card>
          <CardHeader
            title="5 Aturan Validasi Pipeline Ingestion Telemetri IoT"
            subtitle="Pemeriksaan otomatis pada setiap paket JSON sebelum disimpan ke basis data time-series"
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            {[
              {
                code: "VAL-01",
                title: "Validasi Rentang Tegangan (195 V – 250 V)",
                desc: "Pembacaan tegangan di luar 195–250 V diberi flag quality = 'out_of_range' dan memicu peringatan deviasi tegangan.",
              },
              {
                code: "VAL-02",
                title: "Validasi Faktor Daya (0,40 ≤ cos φ ≤ 1,00)",
                desc: "Mencegah nilai faktor daya tidak valid akibat kesalahan arah pemasangan CT clamp.",
              },
              {
                code: "VAL-03",
                title: "Deteksi Celah Waktu (Gap ≥ 2 Interval Jam)",
                desc: "Mendeteksi jeda timestamp berurutan per mesin dan mencatatnya pada log celah audit.",
              },
              {
                code: "VAL-04",
                title: "Larangan Interpolasi pada Kalkulasi M&V",
                desc: "Untuk menjaga integritas IPMVP, interval kosong tidak diisi angka tebakan pada laporan penghematan terverifikasi.",
              },
            ].map((rule) => (
              <div
                key={rule.code}
                className="rounded-xl border border-border bg-surface-muted/35 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-brand-800">{rule.code}</span>
                  <Badge tone="success">Aktif</Badge>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-ink">{rule.title}</div>
                <p className="mt-1 leading-relaxed text-ink-muted">{rule.desc}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: KEPATUHAN SLA DATA M&V                              */}
      {/* ================================================================ */}
      {activeDim === "sla" && (
        <Card>
          <CardHeader
            title="Matriks Kepatuhan SLA Kualitas Data per Organisasi IKM"
            subtitle="Syarat kelengkapan ≥ 95% untuk pengajuan dossier pembiayaan hijau ke Bank Mitra"
          />
          <CardBody className="space-y-4">
            {orgRows.map((o) => {
              const pass = o.completenessPct >= 95;
              return (
                <div
                  key={o.organization}
                  className="rounded-xl border border-border bg-surface-muted/30 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {o.organization}
                      </span>
                      <Badge tone="neutral">{o.deviceCount} sensor</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-ink">
                        {fmtPct(o.completenessPct, 1)}
                      </span>
                      <Badge tone={pass ? "success" : "warning"}>
                        {pass ? "Memenuhi SLA Bank (≥ 95%)" : "Di Bawah SLA (< 95%)"}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <Progress
                      value={o.completenessPct}
                      tone={pass ? "brand" : "warning"}
                      label={`Kepatuhan SLA ${o.organization}`}
                    />
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
