"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  GitCompareArrows,
  Lock,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import type { FinancingApplication } from "@/lib/domain/types";
import { cn, fmtIdr, fmtIdrCompact, fmtNumber, fmtRelative } from "@/lib/utils";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { DonutChart } from "@/components/charts/donut-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { MACHINE_COLORS, VIZ } from "@/components/charts/format";
import { DataTable, type Column } from "@/components/data/data-table";

export type BankPipelineDimensionKey =
  | "candidates"
  | "comparison"
  | "sector"
  | "consent";

const DIMENSIONS: {
  key: BankPipelineDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof Workflow;
}[] = [
  {
    key: "candidates",
    label: "Matriks Kandidat IKM & Filter",
    shortDesc: "Daftar kandidat pembiayaan hijau dengan filter tier & M&V",
    icon: Workflow,
  },
  {
    key: "comparison",
    label: "Komparasi Skor & Penghematan",
    shortDesc: "Bandingkan 2 kandidat IKM secara head-to-head",
    icon: GitCompareArrows,
  },
  {
    key: "sector",
    label: "Profil Risiko & Sektor Industri",
    shortDesc: "Distribusi eksposur kredit per sub-sektor manufaktur",
    icon: Building2,
  },
  {
    key: "consent",
    label: "Verifikasi Consent & Cakupan Data",
    shortDesc: "Audit cakupan izin berbagi data (PDP) tiap debitur IKM",
    icon: ShieldCheck,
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

const ALL_SCOPES = [
  "Ringkasan energi bulanan",
  "Laporan M&V",
  "Green Score & rinciannya",
  "Data per jam",
];

export function BankPipelineDimensionsView({
  initialDim,
  applications,
}: {
  initialDim: BankPipelineDimensionKey;
  applications: FinancingApplication[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as BankPipelineDimensionKey | null;
  const [activeDim, setActiveDim] = useState<BankPipelineDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<BankPipelineDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "candidates" ||
        urlDim === "comparison" ||
        urlDim === "sector" ||
        urlDim === "consent")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [tierFilter, setTierFilter] = useState<"all" | "tier1" | "verified" | "live">(
    "all",
  );
  const [leftId, setLeftId] = useState<string>(applications[0]?.id ?? "");
  const [rightId, setRightId] = useState<string>(
    applications[1]?.id ?? applications[0]?.id ?? "",
  );

  function selectDimension(dim: BankPipelineDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "candidates") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filteredApps = applications.filter((a) => {
    if (tierFilter === "tier1") return a.greenScore >= 70;
    if (tierFilter === "verified") return a.verifiedSavingsIdr !== null;
    if (tierFilter === "live") return !a.isDemoSeed;
    return true;
  });

  const leftApp = applications.find((a) => a.id === leftId) ?? applications[0];
  const rightApp = applications.find((a) => a.id === rightId) ?? applications[1] ?? applications[0];

  const sectorSlices = applications.map((a, i) => ({
    name: `${a.sector} (${a.businessName})`,
    value: a.requestedIdr,
    color: MACHINE_COLORS[i % MACHINE_COLORS.length],
  }));

  const candidateColumns: Column<FinancingApplication>[] = [
    {
      key: "businessName",
      header: "IKM & Kota",
      render: (a) => (
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink">
            <span>{a.businessName}</span>
            {!a.isDemoSeed ? (
              <Badge tone="brand">Live Dataset</Badge>
            ) : (
              <Badge tone="neutral">Seed Demo</Badge>
            )}
          </div>
          <div className="text-xs text-ink-muted">
            {a.sector} · {a.city}
          </div>
        </div>
      ),
    },
    {
      key: "project",
      header: "Proyek & Plafon",
      sortValue: (a) => a.requestedIdr,
      render: (a) => (
        <div>
          <div className="font-medium text-ink">{a.project}</div>
          <div className="text-xs font-semibold text-brand-800">
            {fmtIdr(a.requestedIdr)}
          </div>
        </div>
      ),
    },
    {
      key: "monthlyKwh",
      header: "Konsumsi / Bln",
      align: "right",
      sortValue: (a) => a.monthlyKwh,
      render: (a) => `${fmtNumber(a.monthlyKwh, 0)} kWh`,
    },
    {
      key: "verifiedSavingsIdr",
      header: "Hemat M&V / Bln",
      align: "right",
      sortValue: (a) => a.verifiedSavingsIdr ?? 0,
      render: (a) =>
        a.verifiedSavingsIdr ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
            <BadgeCheck className="size-3.5" aria-hidden />
            {fmtIdrCompact(a.verifiedSavingsIdr)}
          </span>
        ) : (
          <span className="text-xs text-ink-muted">Belum terverifikasi</span>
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
      key: "status",
      header: "Status",
      render: (a) => (
        <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      render: (a) => (
        <Link
          href={`/bank/applications?focus=${encodeURIComponent(a.id)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800 hover:underline"
        >
          Evaluasi <ArrowRight className="size-3" />
        </Link>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi evaluasi pipeline kandidat IKM">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Pipeline IKM</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk menyaring matriks kandidat, membandingkan 2 IKM secara head-to-head, melihat profil sektor, atau memeriksa cakupan consent:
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
      {/* DIMENSION 1: MATRIKS KANDIDAT IKM & FILTER                       */}
      {/* ================================================================ */}
      {activeDim === "candidates" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs">
              {(
                [
                  { k: "all", l: `Semua Kandidat (${applications.length})` },
                  {
                    k: "tier1",
                    l: `Skor ≥ 70 (${applications.filter((a) => a.greenScore >= 70).length})`,
                  },
                  {
                    k: "verified",
                    l: `M&V Terverifikasi (${applications.filter((a) => a.verifiedSavingsIdr !== null).length})`,
                  },
                  {
                    k: "live",
                    l: `Terhubung Live (${applications.filter((a) => !a.isDemoSeed).length})`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setTierFilter(t.k)}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    tierFilter === t.k
                      ? "bg-surface-raised text-ink shadow-2xs"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t.l}
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader
              title="Matriks Evaluasi Kandidat IKM Manufaktur"
              subtitle="Seluruh usaha di bawah ini telah memberikan izin berbagi data kepada Bank Mitra"
            />
            <CardBody className="p-0">
              <DataTable
                rows={filteredApps}
                columns={candidateColumns}
                getRowId={(a) => a.id}
                caption="Tabel matriks kandidat IKM dalam pipeline pembiayaan hijau"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: KOMPARASI SKOR & PENGHEMATAN                        */}
      {/* ================================================================ */}
      {activeDim === "comparison" && leftApp && rightApp && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Komparasi Head-to-Head Dua Kandidat IKM"
              subtitle="Pilih dua usaha dari pipeline untuk membandingkan kelayakan teknis dan arus kas penghematan"
            />
            <CardBody className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cmp-left" className="mb-1 block text-xs font-semibold text-ink">
                    Kandidat A
                  </label>
                  <Select
                    id="cmp-left"
                    value={leftApp.id}
                    onChange={(e) => setLeftId(e.target.value)}
                  >
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.businessName} ({a.sector}) — Skor {a.greenScore}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="cmp-right" className="mb-1 block text-xs font-semibold text-ink">
                    Kandidat B
                  </label>
                  <Select
                    id="cmp-right"
                    value={rightApp.id}
                    onChange={(e) => setRightId(e.target.value)}
                  >
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.businessName} ({a.sector}) — Skor {a.greenScore}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {[leftApp, rightApp].map((app, i) => (
                  <div
                    key={app.id + i}
                    className="rounded-2xl border border-border bg-surface-muted/30 p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-lg font-bold text-ink">
                          {app.businessName}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {app.sector} · {app.city}
                        </div>
                      </div>
                      <Badge tone={STATUS_TONE[app.status]}>
                        {STATUS_LABEL[app.status]}
                      </Badge>
                    </div>

                    <div className="rounded-xl border border-border bg-white p-3 text-xs">
                      <div className="text-ink-muted">Proyek yang Diajukan</div>
                      <div className="mt-0.5 font-semibold text-ink">{app.project}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-border bg-white p-3">
                        <div className="text-ink-muted">Plafon Kredit</div>
                        <div className="mt-1 font-display text-base font-bold text-ink">
                          {fmtIdrCompact(app.requestedIdr)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-white p-3">
                        <div className="text-ink-muted">EcoSME Green Score</div>
                        <div className="mt-1 font-display text-base font-bold text-emerald-800">
                          {app.greenScore} / 100
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-white p-3">
                        <div className="text-ink-muted">Konsumsi Listrik / Bln</div>
                        <div className="mt-1 font-mono font-semibold text-ink">
                          {fmtNumber(app.monthlyKwh, 0)} kWh
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-white p-3">
                        <div className="text-ink-muted">Hemat Terverifikasi M&amp;V</div>
                        <div className="mt-1 font-semibold text-ink">
                          {app.verifiedSavingsIdr
                            ? `${fmtIdrCompact(app.verifiedSavingsIdr)}/bln`
                            : "Belum ada"}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-medium">
                        <span>Indeks Kesiapan Dokumen</span>
                        <span>{app.readinessPct}%</span>
                      </div>
                      <div className="mt-1.5">
                        <Progress
                          value={app.readinessPct}
                          tone={app.readinessPct >= 75 ? "brand" : "warning"}
                          label={`Kesiapan ${app.businessName}`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Skala Konsumsi Energi Bulanan Kandidat IKM (kWh / bulan)"
              subtitle="Menggambarkan skala kapasitas fasilitas manufaktur masing-masing debitur"
              actions={<ProvenanceBadge kind="simulated" />}
            />
            <CardBody>
              <HorizontalBarChart
                data={[...applications]
                  .sort((a, b) => b.monthlyKwh - a.monthlyKwh)
                  .map((a) => ({
                    name: a.businessName,
                    value: a.monthlyKwh,
                    color: VIZ.navy,
                    note: a.sector,
                  }))}
                unit="kwh"
                height={240}
                ariaLabel="Perbandingan konsumsi kWh bulanan antar kandidat IKM"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: PROFIL RISIKO & SEKTOR INDUSTRI                     */}
      {/* ================================================================ */}
      {activeDim === "sector" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Eksposur Pipeline per Sub-Sektor Manufaktur"
              subtitle="Diversifikasi portofolio pembiayaan efisiensi energi"
            />
            <CardBody>
              <DonutChart
                data={sectorSlices}
                unit="idr"
                centerLabel="Total Sektor"
                centerValue={`${applications.length} IKM`}
                height={250}
                ariaLabel="Distribusi eksposur pembiayaan per sektor industri"
              />
            </CardBody>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Karakteristik Teknis & Mitigasi Risiko per Sub-Sektor"
              subtitle="Panduan cepat bagi analis kredit dalam menilai proyek konservasi energi IKM"
            />
            <CardBody className="divide-y divide-border-subtle text-xs">
              {applications.map((a) => (
                <div key={a.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {a.sector} — {a.businessName}
                    </span>
                    <Badge tone="brand">{fmtIdrCompact(a.requestedIdr)}</Badge>
                  </div>
                  <p className="mt-1 text-ink-muted">
                    Proyek: <strong className="text-ink">{a.project}</strong> · Karakteristik beban:{" "}
                    {a.monthlyKwh >= 20000
                      ? "Intensif termal/kontinu; potensi penghematan kWh dan pemangkasan beban puncak WBP sangat tinggi."
                      : "Dominan motor induktif & kompresor; pemasangan VSD dan kapasitor bank memiliki payback cepat (1,5–2,8 tahun)."}
                  </p>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: VERIFIKASI CONSENT & CAKUPAN DATA                   */}
      {/* ================================================================ */}
      {activeDim === "consent" && (
        <Card>
          <CardHeader
            title="Matriks Audit Persetujuan Berbagi Data (Data Consent Scope)"
            subtitle="Sesuai prinsip pelindungan data, bank hanya mengakses cakupan data yang telah disetujui secara eksplisit oleh pemilik IKM"
            icon={<Lock className="size-4" />}
          />
          <CardBody>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Debitur IKM</th>
                    <th className="px-4 py-3">Waktu Pengajuan</th>
                    {ALL_SCOPES.map((sc) => (
                      <th key={sc} className="px-3 py-3 text-center">
                        {sc}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{a.businessName}</div>
                        <div className="font-mono text-[11px] text-ink-muted">{a.id}</div>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {fmtRelative(a.submittedAt)}
                      </td>
                      {ALL_SCOPES.map((sc) => {
                        const allowed = a.consentScope.includes(sc);
                        return (
                          <td key={sc} className="px-3 py-3 text-center">
                            {allowed ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="size-3" aria-hidden />
                                Diizinkan
                              </span>
                            ) : (
                              <span className="text-[11px] text-ink-subtle">
                                Tidak dibagikan
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
