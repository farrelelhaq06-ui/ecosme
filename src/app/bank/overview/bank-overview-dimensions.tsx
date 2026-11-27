"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  Gauge,
  Landmark,
  Leaf,
  SlidersHorizontal,
} from "lucide-react";
import type { FinancingApplication } from "@/lib/domain/types";
import {
  cn,
  fmtIdr,
  fmtIdrCompact,
  fmtNumber,
  fmtPct,
} from "@/lib/utils";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/feedback";
import { DonutChart } from "@/components/charts/donut-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { MACHINE_COLORS, VIZ } from "@/components/charts/format";
import { DataTable, type Column } from "@/components/data/data-table";

export type BankOverviewDimensionKey =
  | "portfolio"
  | "quality"
  | "impact"
  | "simulator";

const DIMENSIONS: {
  key: BankOverviewDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof Landmark;
}[] = [
  {
    key: "portfolio",
    label: "Metrik Portofolio & Distribusi",
    shortDesc: "Sebaran plafon pengajuan per IKM & status pipeline kredit",
    icon: Landmark,
  },
  {
    key: "quality",
    label: "Sebaran Green Score & Kesiapan",
    shortDesc: "Peringkat kelayakan teknis & kelengkapan berkas kandidat",
    icon: Gauge,
  },
  {
    key: "impact",
    label: "Dampak Energi & Reduksi CO₂e",
    shortDesc: "Estimasi penurunan emisi GRK & penghematan listrik portofolio",
    icon: Leaf,
  },
  {
    key: "simulator",
    label: "Simulator Kuota Kredit Hijau",
    shortDesc: "Simulasi kriteria skor minimum, alokasi kuota & bunga hijau",
    icon: Calculator,
  },
];

const STATUS_LABEL: Record<FinancingApplication["status"], string> = {
  submitted: "Baru diajukan",
  under_review: "Dalam peninjauan",
  info_requested: "Perlu info tambahan",
  approved_in_principle: "Disetujui prinsip",
  declined: "Tidak dilanjutkan",
};

const STATUS_TONE: Record<
  FinancingApplication["status"],
  "info" | "warning" | "brand" | "danger" | "neutral"
> = {
  submitted: "info",
  under_review: "neutral",
  info_requested: "warning",
  approved_in_principle: "brand",
  declined: "danger",
};

export function BankOverviewDimensionsView({
  initialDim,
  applications,
  emissionFactor,
}: {
  initialDim: BankOverviewDimensionKey;
  applications: FinancingApplication[];
  emissionFactor: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as BankOverviewDimensionKey | null;
  const [activeDim, setActiveDim] = useState<BankOverviewDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<BankOverviewDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "portfolio" ||
        urlDim === "quality" ||
        urlDim === "impact" ||
        urlDim === "simulator")
    ) {
      setActiveDim(urlDim);
    }
  }

  // Simulator state for Dimension 4
  const [minScoreCutoff, setMinScoreCutoff] = useState<number>(64);
  const [minReadinessCutoff, setMinReadinessCutoff] = useState<number>(70);
  const [quotaIdrMillions, setQuotaIdrMillions] = useState<number>(1200);

  function selectDimension(dim: BankOverviewDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "portfolio") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const totalRequestedIdr = applications.reduce((s, a) => s + a.requestedIdr, 0);

  // Status donut slices
  const statusGroups: { status: FinancingApplication["status"]; color: string }[] = [
    { status: "approved_in_principle", color: VIZ.green },
    { status: "under_review", color: VIZ.blue },
    { status: "submitted", color: VIZ.mint },
    { status: "info_requested", color: VIZ.amber },
    { status: "declined", color: VIZ.red },
  ];
  const statusSlices = statusGroups
    .map((g) => ({
      name: STATUS_LABEL[g.status],
      value: applications
        .filter((a) => a.status === g.status)
        .reduce((s, a) => s + a.requestedIdr, 0),
      color: g.color,
    }))
    .filter((s) => s.value > 0);

  // Environmental impact calculations per application (estimated 16% energy cut if no verified savings yet)
  const impactRows = applications.map((a) => {
    const annualSavedKwh = a.verifiedSavingsIdr
      ? Math.round((a.verifiedSavingsIdr / 1180) * 12)
      : Math.round(a.monthlyKwh * 0.16 * 12);
    const annualAbatedCo2Kg = Math.round(annualSavedKwh * emissionFactor);
    const annualSavedIdr = a.verifiedSavingsIdr
      ? a.verifiedSavingsIdr * 12
      : Math.round(annualSavedKwh * 1180);
    return {
      ...a,
      annualSavedKwh,
      annualAbatedCo2Kg,
      annualSavedIdr,
    };
  });

  const totalPortfolioSavedKwh = impactRows.reduce((s, r) => s + r.annualSavedKwh, 0);
  const totalPortfolioCo2Kg = impactRows.reduce((s, r) => s + r.annualAbatedCo2Kg, 0);

  // Simulator calculations
  const eligibleApps = impactRows.filter(
    (a) =>
      a.greenScore >= minScoreCutoff &&
      a.readinessPct >= minReadinessCutoff &&
      a.status !== "declined",
  );
  const eligibleVolumeIdr = eligibleApps.reduce((s, a) => s + a.requestedIdr, 0);
  const eligibleCo2Tons =
    eligibleApps.reduce((s, a) => s + a.annualAbatedCo2Kg, 0) / 1000;
  const quotaUtilizationPct =
    quotaIdrMillions > 0
      ? Math.min(100, (eligibleVolumeIdr / (quotaIdrMillions * 1_000_000)) * 100)
      : 0;

  const columns: Column<FinancingApplication>[] = [
    {
      key: "businessName",
      header: "Debitur IKM & Sektor",
      render: (a) => (
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink">
            <span>{a.businessName}</span>
            {!a.isDemoSeed && <Badge tone="brand">Data Live IKM</Badge>}
          </div>
          <div className="text-xs text-ink-muted">
            {a.id} · {a.sector} · {a.city}
          </div>
        </div>
      ),
    },
    {
      key: "project",
      header: "Proyek Efisiensi",
      render: (a) => <span className="text-xs font-medium text-ink">{a.project}</span>,
    },
    {
      key: "requestedIdr",
      header: "Plafon",
      align: "right",
      sortValue: (a) => a.requestedIdr,
      render: (a) => (
        <span className="font-semibold text-ink tabular-nums">
          {fmtIdrCompact(a.requestedIdr)}
        </span>
      ),
    },
    {
      key: "greenScore",
      header: "Green Score",
      align: "right",
      sortValue: (a) => a.greenScore,
      render: (a) => (
        <Badge
          tone={
            a.greenScore >= 75
              ? "success"
              : a.greenScore >= 65
                ? "brand"
                : a.greenScore >= 55
                  ? "warning"
                  : "danger"
          }
        >
          {a.greenScore} / 100
        </Badge>
      ),
    },
    {
      key: "readinessPct",
      header: "Kesiapan",
      align: "right",
      sortValue: (a) => a.readinessPct,
      render: (a) => (
        <span className="font-mono text-xs font-semibold text-ink">
          {a.readinessPct}%
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (a) => (
        <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge>
      ),
    },
    {
      key: "action",
      header: "Tindakan",
      align: "right",
      render: (a) => (
        <Link
          href={`/bank/applications?focus=${encodeURIComponent(a.id)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800 hover:underline"
        >
          Tinjau <ArrowRight className="size-3" />
        </Link>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi analisis portofolio pembiayaan hijau">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Portofolio Bank</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk menganalisis distribusi plafon kredit, kualitas Green Score kandidat, proyeksi reduksi CO₂e, atau simulasi kuota:
            </span>
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Total pipeline aktif:{" "}
            <strong className="text-ink">{fmtIdrCompact(totalRequestedIdr)} ({applications.length} IKM)</strong>
          </span>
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
      {/* DIMENSION 1: METRIK PORTOFOLIO & DISTRIBUSI                      */}
      {/* ================================================================ */}
      {activeDim === "portfolio" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Nilai Pengajuan Pembiayaan Hijau per Debitur IKM"
                subtitle="Diurutkan berdasarkan plafon pengajuan proyek efisiensi energi"
                actions={<ProvenanceBadge kind="simulated" />}
              />
              <CardBody>
                <HorizontalBarChart
                  data={[...applications]
                    .sort((a, b) => b.requestedIdr - a.requestedIdr)
                    .map((a, i) => ({
                      name: a.businessName,
                      value: a.requestedIdr,
                      color: MACHINE_COLORS[i % MACHINE_COLORS.length],
                      note: a.project,
                    }))}
                  unit="idr"
                  height={270}
                  ariaLabel="Grafik nilai pengajuan pembiayaan per IKM"
                />
              </CardBody>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Komposisi Status Pipeline"
                subtitle="Distribusi nilai pengajuan berdasarkan tahapan review"
              />
              <CardBody>
                <DonutChart
                  data={statusSlices}
                  unit="idr"
                  centerLabel="Total Pipeline"
                  centerValue={fmtIdrCompact(totalRequestedIdr)}
                  height={240}
                  ariaLabel="Proporsi nilai pipeline berdasarkan status pengajuan"
                />
              </CardBody>
              <CardFooter className="flex items-center justify-between text-xs text-ink-muted">
                <span>Hanya menampilkan IKM dengan izin berbagi data aktif</span>
                <Link
                  href="/bank/applications"
                  className="font-semibold text-brand-800 hover:underline"
                >
                  Ke meja putusan →
                </Link>
              </CardFooter>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Ringkasan Antrean Pengajuan Pembiayaan Hijau"
              subtitle="Klik Tinjau untuk memeriksa rincian M&V dan memperbarui status keputusan kredit"
            />
            <CardBody className="p-0">
              <DataTable
                rows={applications}
                columns={columns}
                getRowId={(a) => a.id}
                caption="Tabel ringkasan pipeline pengajuan pembiayaan hijau"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: SEBARAN GREEN SCORE & KESIAPAN                      */}
      {/* ================================================================ */}
      {activeDim === "quality" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="Perbandingan EcoSME Green Score Antar-Kandidat IKM"
              subtitle="Ambang kelayakan pembiayaan hijau disarankan ≥ 65 poin (Grade B)"
              actions={<Badge tone="brand">Skala 0–100</Badge>}
            />
            <CardBody>
              <HorizontalBarChart
                data={[...applications]
                  .sort((a, b) => b.greenScore - a.greenScore)
                  .map((a) => ({
                    name: a.businessName,
                    value: a.greenScore,
                    color:
                      a.greenScore >= 75
                        ? VIZ.green
                        : a.greenScore >= 65
                          ? VIZ.blue
                          : a.greenScore >= 55
                            ? VIZ.amber
                            : VIZ.red,
                    note: `Kesiapan dokumen: ${a.readinessPct}%`,
                  }))}
                unit="score"
                height={270}
                ariaLabel="Perbandingan Green Score kandidat IKM"
              />
            </CardBody>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader
              title="Matriks Kelengkapan Berkas & Verifikasi M&V"
              subtitle="Status kesiapan due diligence teknis & legal"
            />
            <CardBody className="space-y-3.5 text-xs">
              {applications.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{a.businessName}</span>
                    <div className="flex items-center gap-1.5">
                      {a.verifiedSavingsIdr ? (
                        <Badge tone="success">
                          M&amp;V: {fmtIdrCompact(a.verifiedSavingsIdr)}/bln
                        </Badge>
                      ) : (
                        <Badge tone="neutral">M&amp;V belum terverifikasi</Badge>
                      )}
                      <span className="font-mono font-bold text-ink">
                        {a.readinessPct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-2">
                    <Progress
                      value={a.readinessPct}
                      tone={
                        a.readinessPct >= 80
                          ? "brand"
                          : a.readinessPct >= 65
                            ? "warning"
                            : "danger"
                      }
                      label={`Kesiapan berkas ${a.businessName}`}
                    />
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: DAMPAK ENERGI & REDUKSI CO2e                        */}
      {/* ================================================================ */}
      {activeDim === "impact" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="text-xs font-semibold text-emerald-900">
                Potensi Reduksi Emisi Portofolio / Tahun
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-emerald-950 tabular-nums">
                -{fmtNumber(totalPortfolioCo2Kg / 1000, 1)} tCO₂e
              </div>
              <p className="mt-1 text-xs text-emerald-900/80">
                Dari {applications.length} proyek efisiensi energi &amp; PLTS atap di dalam pipeline.
              </p>
            </div>

            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
              <div className="text-xs font-semibold text-brand-900">
                Energi Listrik Terhindarkan / Tahun
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-brand-950 tabular-nums">
                {fmtNumber(totalPortfolioSavedKwh, 0)} kWh
              </div>
              <p className="mt-1 text-xs text-brand-900/80">
                Setara penghematan biaya operasional IKM ±
                {fmtIdrCompact(
                  impactRows.reduce((s, r) => s + r.annualSavedIdr, 0),
                )}
                /tahun.
              </p>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
              <div className="text-xs font-semibold text-blue-900">
                Intensitas Karbon Kredit Hijau
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-blue-950 tabular-nums">
                {fmtNumber(
                  totalPortfolioCo2Kg /
                    Math.max(1, totalRequestedIdr / 1_000_000),
                  1,
                )}{" "}
                kg
              </div>
              <p className="mt-1 text-xs text-blue-900/80">
                Reduksi CO₂e tahunan per Rp1 juta pembiayaan yang disalurkan.
              </p>
            </div>
          </div>

          <Card>
            <CardHeader
              title="Kontribusi Reduksi Emisi Tahunan per Proyek IKM (kg CO₂e / tahun)"
              subtitle="Mendukung pelaporan Taksonomi Keuangan Berkelanjutan Indonesia (TKBI) milik bank"
              actions={<ProvenanceBadge kind="estimated" />}
            />
            <CardBody>
              <HorizontalBarChart
                data={[...impactRows]
                  .sort((a, b) => b.annualAbatedCo2Kg - a.annualAbatedCo2Kg)
                  .map((r, i) => ({
                    name: `${r.businessName}`,
                    value: r.annualAbatedCo2Kg,
                    color: MACHINE_COLORS[i % MACHINE_COLORS.length],
                    note: r.project,
                  }))}
                unit="kg"
                height={260}
                ariaLabel="Grafik reduksi emisi karbon tahunan per proyek IKM"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: SIMULATOR KUOTA KREDIT HIJAU                        */}
      {/* ================================================================ */}
      {activeDim === "simulator" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Parameter Seleksi & Kuota Portofolio"
              subtitle="Simulasikan kriteria underwriting untuk penyaluran kredit hijau"
              icon={<SlidersHorizontal className="size-4" />}
            />
            <CardBody className="space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="bk-score" className="text-ink">
                    Ambang Minimum EcoSME Green Score
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    ≥ {minScoreCutoff} poin
                  </span>
                </div>
                <input
                  id="bk-score"
                  type="range"
                  min={45}
                  max={80}
                  step={1}
                  value={minScoreCutoff}
                  onChange={(e) => setMinScoreCutoff(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="bk-ready" className="text-ink">
                    Ambang Minimum Kesiapan Berkas (%)
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    ≥ {minReadinessCutoff}%
                  </span>
                </div>
                <input
                  id="bk-ready"
                  type="range"
                  min={50}
                  max={90}
                  step={5}
                  value={minReadinessCutoff}
                  onChange={(e) => setMinReadinessCutoff(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="bk-quota" className="text-ink">
                    Target Kuota Kredit Hijau Kuartal Ini
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    {fmtIdrCompact(quotaIdrMillions * 1_000_000)}
                  </span>
                </div>
                <input
                  id="bk-quota"
                  type="range"
                  min={500}
                  max={3000}
                  step={100}
                  value={quotaIdrMillions}
                  onChange={(e) => setQuotaIdrMillions(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>
            </CardBody>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Hasil Penyaringan Pipeline Berdasarkan Kriteria"
              subtitle={`${eligibleApps.length} dari ${applications.length} IKM memenuhi ambang kelayakan yang dipilih`}
              actions={<Badge tone="brand">{eligibleApps.length} Debitur Lolos</Badge>}
            />
            <CardBody className="space-y-5">
              <div className="grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
                  <div className="text-xs font-medium text-brand-900">
                    Volume Kredit Lolos Seleksi
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-brand-950 tabular-nums">
                    {fmtIdrCompact(eligibleVolumeIdr)}
                  </div>
                  <div className="mt-1 text-[11px] text-brand-800">
                    {fmtIdr(eligibleVolumeIdr)}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="text-xs font-medium text-emerald-900">
                    Dampak Reduksi Emisi
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-emerald-950 tabular-nums">
                    -{fmtNumber(eligibleCo2Tons, 1)} tCO₂e
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-800">
                    Reduksi GRK Scope 2 per tahun
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
                  <div className="text-xs font-medium text-ink-muted">
                    Penyerapan Kuota
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
                    {fmtPct(quotaUtilizationPct, 1)}
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">
                    Dari kuota {fmtIdrCompact(quotaIdrMillions * 1_000_000)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-ink">
                  Daftar Kandidat IKM yang Memenuhi Kriteria Simulasi:
                </div>
                {eligibleApps.length === 0 ? (
                  <p className="rounded-xl border border-border bg-surface-muted/40 p-4 text-xs text-ink-muted">
                    Tidak ada kandidat yang memenuhi ambang skor ≥ {minScoreCutoff} dan kesiapan ≥{" "}
                    {minReadinessCutoff}%. Turunkan slider di samping untuk memperluas cakupan.
                  </p>
                ) : (
                  <div className="divide-y divide-border-subtle rounded-xl border border-border">
                    {eligibleApps.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-ink">{a.businessName}</span>{" "}
                          <span className="text-ink-muted">· {a.project}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone="success">Skor {a.greenScore}</Badge>
                          <span className="font-mono font-semibold text-ink">
                            {fmtIdrCompact(a.requestedIdr)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
