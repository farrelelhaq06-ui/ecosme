"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  History,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  ApplicationStatus,
  AuditLog,
  Baseline,
  FinancingApplication,
  GreenScoreResult,
  SavingsPeriod,
} from "@/lib/domain/types";
import { updateApplicationStatus } from "@/app/actions/platform";
import {
  cn,
  fmtDate,
  fmtDateTime,
  fmtIdr,
  fmtIdrCompact,
  fmtNumber,
  fmtPct,
  fmtRelative,
} from "@/lib/utils";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Callout, Progress } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { ScoreRing } from "@/components/data/score-ring";
import { DataTable, type Column } from "@/components/data/data-table";

export type BankApplicationsDimensionKey =
  | "queue"
  | "dossier"
  | "underwriting"
  | "audit";

const DIMENSIONS: {
  key: BankApplicationsDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof ClipboardCheck;
}[] = [
  {
    key: "queue",
    label: "Antrean & Keputusan Kredit",
    shortDesc: "Tinjau berkas, beri catatan analis & putuskan status pengajuan",
    icon: ClipboardCheck,
  },
  {
    key: "dossier",
    label: "Bedah Teknis M&V & Green Score",
    shortDesc: "Audit 5 komponen Green Score & regresi baseline IPMVP Opsi C",
    icon: FileSearch,
  },
  {
    key: "underwriting",
    label: "Kalkulator DSCR & Self-Funding",
    shortDesc: "Uji kemampuan bayar cicilan dari penghematan tagihan listrik",
    icon: Calculator,
  },
  {
    key: "audit",
    label: "Riwayat Keputusan & Catatan",
    shortDesc: "Jejak audit perubahan status pengajuan & aktivitas komite",
    icon: History,
  },
];

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: "Baru diajukan",
  under_review: "Dalam peninjauan",
  info_requested: "Perlu info tambahan",
  approved_in_principle: "Disetujui prinsip",
  declined: "Tidak dilanjutkan",
};

const STATUS_TONE: Record<
  ApplicationStatus,
  "info" | "warning" | "brand" | "danger" | "neutral"
> = {
  submitted: "info",
  under_review: "neutral",
  info_requested: "warning",
  approved_in_principle: "brand",
  declined: "danger",
};

export function BankApplicationsDimensionsView({
  initialDim,
  initialFocusId,
  applications,
  liveGreen,
  liveBaseline,
  livePeriods,
  auditLogs,
}: {
  initialDim: BankApplicationsDimensionKey;
  initialFocusId?: string;
  applications: FinancingApplication[];
  liveGreen: GreenScoreResult;
  liveBaseline: Baseline | null;
  livePeriods: SavingsPeriod[];
  auditLogs: AuditLog[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as BankApplicationsDimensionKey | null;
  const [activeDim, setActiveDim] = useState<BankApplicationsDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<BankApplicationsDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "queue" ||
        urlDim === "dossier" ||
        urlDim === "underwriting" ||
        urlDim === "audit")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [selectedId, setSelectedId] = useState<string>(
    initialFocusId && applications.some((a) => a.id === initialFocusId)
      ? initialFocusId
      : applications[0]?.id ?? "",
  );
  const [analystNote, setAnalystNote] = useState<string>(
    "Regresi baseline M&V memenuhi R² ≥ 0,75 dan Green Score ≥ 65.",
  );
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Underwriting DSCR Simulator state
  const selectedApp =
    applications.find((a) => a.id === selectedId) ?? applications[0];
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [interestPct, setInterestPct] = useState<number>(7.75);
  const [otherCashflowIdr, setOtherCashflowIdr] = useState<number>(4_500_000);

  function selectDimension(dim: BankApplicationsDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "queue") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleDecision(newStatus: ApplicationStatus) {
    if (!selectedApp) return;
    startTransition(async () => {
      const res = await updateApplicationStatus(
        selectedApp.id,
        newStatus,
        analystNote,
      );
      setDecisionFeedback(
        `${selectedApp.id} (${selectedApp.businessName}) → ${STATUS_LABEL[newStatus]}. ${res.message}`,
      );
    });
  }

  // Underwriting calculation for selectedApp
  const principal = selectedApp?.requestedIdr ?? 145_000_000;
  const monthlyRate = interestPct / 100 / 12;
  const monthlyInstallmentIdr =
    monthlyRate > 0
      ? Math.round(
          (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -tenorMonths)),
        )
      : Math.round(principal / Math.max(1, tenorMonths));
  const estEnergySavingsIdr =
    selectedApp?.verifiedSavingsIdr ??
    Math.round((selectedApp?.monthlyKwh ?? 12000) * 0.15 * 1180);
  const selfFundingPct =
    monthlyInstallmentIdr > 0
      ? (estEnergySavingsIdr / monthlyInstallmentIdr) * 100
      : 0;
  const dscr =
    monthlyInstallmentIdr > 0
      ? (estEnergySavingsIdr + otherCashflowIdr) / monthlyInstallmentIdr
      : 0;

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
      header: "Analis / Pelaku",
      render: (l) => (
        <div>
          <span className="font-semibold text-ink">{l.actor}</span>{" "}
          <Badge tone="neutral">{l.role.toUpperCase()}</Badge>
        </div>
      ),
    },
    {
      key: "action",
      header: "Keputusan / Aktivitas",
      render: (l) => <span className="text-ink">{l.action}</span>,
    },
    {
      key: "target",
      header: "ID Pengajuan",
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
      <section aria-label="Dimensi evaluasi dan keputusan pengajuan pembiayaan">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Underwriting &amp; Komite</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk memproses keputusan kredit, membedah dossier M&amp;V &amp; Green Score, menghitung DSCR, atau melihat log keputusan:
            </span>
          </div>
          {selectedApp && (
            <span className="text-xs font-medium text-ink-muted">
              Debitur aktif:{" "}
              <strong className="text-ink">
                {selectedApp.businessName} ({selectedApp.id})
              </strong>
            </span>
          )}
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
      {/* DIMENSION 1: ANTREAN & KEPUTUSAN KREDIT                          */}
      {/* ================================================================ */}
      {activeDim === "queue" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="Daftar Pengajuan Pembiayaan Hijau"
              subtitle="Klik baris pengajuan untuk memuat berkas ke Meja Putusan di sebelah kanan"
              actions={<Badge tone="brand">{applications.length} Berkas</Badge>}
            />
            <CardBody className="divide-y divide-border-subtle">
              {applications.map((a) => {
                const isSelected = selectedApp?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(a.id);
                      setDecisionFeedback(null);
                    }}
                    className={cn(
                      "flex w-full flex-wrap items-center justify-between gap-3 px-3 py-3.5 text-left transition-colors first:pt-2",
                      isSelected
                        ? "rounded-xl bg-brand-50/80 ring-1 ring-brand-300"
                        : "hover:bg-surface-muted/50",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-800">
                          {a.id}
                        </span>
                        <span className="text-sm font-semibold text-ink">
                          {a.businessName}
                        </span>
                        {!a.isDemoSeed && <Badge tone="brand">Live IKM</Badge>}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {a.project} · {a.sector} ({a.city})
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
                        <span>
                          Plafon: <strong className="text-ink">{fmtIdr(a.requestedIdr)}</strong>
                        </span>
                        <span>
                          Green Score:{" "}
                          <strong className="text-emerald-800">{a.greenScore}/100</strong>
                        </span>
                        <span>
                          Kesiapan: <strong className="text-ink">{a.readinessPct}%</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={STATUS_TONE[a.status]}>
                        {STATUS_LABEL[a.status]}
                      </Badge>
                      <span className="text-[11px] text-ink-muted">
                        {fmtRelative(a.submittedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </CardBody>
          </Card>

          {selectedApp && (
            <Card className="lg:col-span-5">
              <CardHeader
                title={`Meja Putusan: ${selectedApp.businessName}`}
                subtitle={`${selectedApp.id} · Diajukan ${fmtRelative(selectedApp.submittedAt)}`}
                actions={
                  <Badge tone={STATUS_TONE[selectedApp.status]}>
                    {STATUS_LABEL[selectedApp.status]}
                  </Badge>
                }
              />
              <CardBody className="space-y-4 text-xs">
                <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Proyek Efisiensi</span>
                    <span className="font-semibold text-ink">{selectedApp.project}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Nilai Pengajuan</span>
                    <span className="font-mono font-bold text-ink">
                      {fmtIdr(selectedApp.requestedIdr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">EcoSME Green Score</span>
                    <span className="font-bold text-emerald-800">
                      {selectedApp.greenScore} / 100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Penghematan M&amp;V Terverifikasi</span>
                    <span className="font-semibold text-ink">
                      {selectedApp.verifiedSavingsIdr
                        ? `${fmtIdr(selectedApp.verifiedSavingsIdr)} / bulan`
                        : "Belum ada periode terverifikasi"}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="analyst-note"
                    className="mb-1 block text-xs font-semibold text-ink"
                  >
                    Catatan Analis / Risalah Komite Kredit
                  </label>
                  <Input
                    id="analyst-note"
                    value={analystNote}
                    onChange={(e) => setAnalystNote(e.target.value)}
                    placeholder="Tambahkan catatan keputusan..."
                  />
                </div>

                {decisionFeedback && (
                  <Callout tone="brand" icon={<CheckCircle2 />}>
                    {decisionFeedback}
                  </Callout>
                )}

                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Ubah Status Pengajuan (Tersinkron ke Portal IKM):
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleDecision("approved_in_principle")}
                    >
                      <CheckCircle2 className="size-3.5" aria-hidden />
                      Setujui Prinsip
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleDecision("under_review")}
                    >
                      Dalam Peninjauan
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleDecision("info_requested")}
                    >
                      Minta Info Tambahan
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleDecision("declined")}
                    >
                      <XCircle className="size-3.5" aria-hidden />
                      Tolak Pengajuan
                    </Button>
                  </div>
                </div>
              </CardBody>
              <CardFooter className="flex items-center justify-between text-xs text-ink-muted">
                <span>Ingin memeriksa bukti M&amp;V?</span>
                <button
                  type="button"
                  onClick={() => selectDimension("dossier")}
                  className="font-semibold text-brand-800 hover:underline"
                >
                  Buka Bedah Teknis M&amp;V →
                </button>
              </CardFooter>
            </Card>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: BEDAH TEKNIS M&V & GREEN SCORE                      */}
      {/* ================================================================ */}
      {activeDim === "dossier" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader
                title="Audit 5 Komponen EcoSME Green Score (CV Maju Logam Presisi)"
                subtitle="Rincian indikator teknis yang dibagikan secara real-time berdasarkan persetujuan debitur"
                actions={<ProvenanceBadge kind="verified" />}
              />
              <CardBody className="divide-y divide-border-subtle">
                {liveGreen.components.map((c) => (
                  <div key={c.key} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{c.label}</span>
                        <Badge tone="neutral">Bobot {c.weight}%</Badge>
                        <Badge tone="brand">{c.rawValue}</Badge>
                      </div>
                      <span className="font-mono text-sm font-bold text-ink">
                        {c.score} / 100
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{c.explanation}</p>
                    <div className="mt-2">
                      <Progress
                        value={c.score}
                        tone={c.score >= 70 ? "brand" : "warning"}
                        label={c.label}
                      />
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>

            <Card className="lg:col-span-4">
              <CardHeader
                title="Skor Kelayakan Teknis"
                subtitle={liveGreen.periodLabel}
              />
              <CardBody className="flex flex-col items-center text-center">
                <ScoreRing
                  value={liveGreen.total}
                  grade={liveGreen.grade}
                  size={144}
                />
                {liveBaseline && (
                  <div className="mt-4 w-full rounded-xl border border-border bg-surface-muted/40 p-3.5 text-left text-xs">
                    <div className="font-semibold text-ink">
                      Parameter Model Baseline IPMVP Opsi C
                    </div>
                    <div className="mt-1.5 space-y-1 text-ink-muted">
                      <div className="flex justify-between">
                        <span>Koefisien Determinasi (R²)</span>
                        <strong className="text-emerald-800">
                          {fmtNumber(liveBaseline.r2, 2)} (≥ 0,75)
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Galat CV(RMSE)</span>
                        <strong className="text-emerald-800">
                          {fmtPct(liveBaseline.cvRmsePct, 1)} (≤ 25%)
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Durasi Baseline</span>
                        <strong className="text-ink">{liveBaseline.days} hari</strong>
                      </div>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Bukti Periode Penghematan Energi Terverifikasi (M&V)"
              subtitle="Arus kas penghematan listrik ini mengurangi risiko gagal bayar debitur"
            />
            <CardBody>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-surface-muted text-ink-muted">
                    <tr>
                      <th className="px-3 py-2.5">ID Periode</th>
                      <th className="px-3 py-2.5">Rentang Waktu</th>
                      <th className="px-3 py-2.5 text-right">Baseline Terkoreksi</th>
                      <th className="px-3 py-2.5 text-right">Konsumsi Aktual</th>
                      <th className="px-3 py-2.5 text-right">Penghematan (Rp)</th>
                      <th className="px-3 py-2.5">Status Verifikator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {livePeriods.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2.5 font-mono font-semibold text-ink">
                          {p.id}
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">
                          {fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {fmtNumber(p.adjustedBaselineKwh, 0)} kWh
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {fmtNumber(p.actualKwh, 0)} kWh
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-800 tabular-nums">
                          {fmtIdr(p.savedIdr)} ({fmtPct(p.savedPct, 1)})
                        </td>
                        <td className="px-3 py-2.5">
                          {p.status === "verified" ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                              <BadgeCheck className="size-3.5" aria-hidden />
                              {p.verifier}
                            </span>
                          ) : (
                            <span className="text-ink-muted">Terhitung otomatis</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: KALKULATOR DSCR & SELF-FUNDING                      */}
      {/* ================================================================ */}
      {activeDim === "underwriting" && selectedApp && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Parameter Underwriting Kredit Hijau"
              subtitle="Pilih debitur dan sesuaikan struktur fasilitas kredit"
              icon={<SlidersHorizontal className="size-4" />}
            />
            <CardBody className="space-y-4">
              <div>
                <label htmlFor="uw-app" className="mb-1 block text-xs font-semibold text-ink">
                  Pilih Debitur IKM
                </label>
                <Select
                  id="uw-app"
                  value={selectedApp.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.businessName} — {fmtIdrCompact(a.requestedIdr)}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="uw-tenor" className="text-ink">
                    Tenor Fasilitas Kredit
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    {tenorMonths} bulan
                  </span>
                </div>
                <input
                  id="uw-tenor"
                  type="range"
                  min={12}
                  max={60}
                  step={6}
                  value={tenorMonths}
                  onChange={(e) => setTenorMonths(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="uw-rate" className="text-ink">
                    Suku Bunga Efektif (% p.a.)
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    {fmtPct(interestPct, 1)} p.a.
                  </span>
                </div>
                <input
                  id="uw-rate"
                  type="range"
                  min={6.0}
                  max={12.0}
                  step={0.25}
                  value={interestPct}
                  onChange={(e) => setInterestPct(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <label htmlFor="uw-ebitda" className="text-ink">
                    Arus Kas Operasional Non-Energi / Bulan
                  </label>
                  <span className="font-mono font-semibold text-brand-800">
                    {fmtIdrCompact(otherCashflowIdr)}
                  </span>
                </div>
                <input
                  id="uw-ebitda"
                  type="range"
                  min={1_000_000}
                  max={25_000_000}
                  step={500_000}
                  value={otherCashflowIdr}
                  onChange={(e) => setOtherCashflowIdr(Number(e.target.value))}
                  className="mt-2 w-full accent-brand-700"
                />
              </div>
            </CardBody>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title={`Hasil Analisis DSCR: ${selectedApp.businessName}`}
              subtitle={`Proyek: ${selectedApp.project} (${fmtIdr(selectedApp.requestedIdr)})`}
              actions={
                <Badge tone={dscr >= 1.3 ? "success" : dscr >= 1.0 ? "warning" : "danger"}>
                  DSCR {fmtNumber(dscr, 2)}×
                </Badge>
              }
            />
            <CardBody className="space-y-5">
              <div className="grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
                  <div className="text-xs font-medium text-ink-muted">
                    Kewajiban Cicilan / Bulan
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
                    {fmtIdrCompact(monthlyInstallmentIdr)}
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">
                    {fmtIdr(monthlyInstallmentIdr)}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="text-xs font-medium text-emerald-900">
                    Penghematan Listrik / Bulan
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-emerald-950 tabular-nums">
                    {fmtIdrCompact(estEnergySavingsIdr)}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-800">
                    Menutup {fmtPct(selfFundingPct, 0)} cicilan
                  </div>
                </div>

                <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
                  <div className="text-xs font-medium text-brand-900">
                    Debt Service Coverage (DSCR)
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-brand-950 tabular-nums">
                    {fmtNumber(dscr, 2)}×
                  </div>
                  <div className="mt-1 text-[11px] text-brand-800">
                    {dscr >= 1.3 ? "Layak Kredit (≥ 1,30×)" : "Perlu Tenor Lebih Panjang"}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-muted/30 p-4 text-xs">
                <div className="flex justify-between font-semibold text-ink">
                  <span>Rasio Self-Funding dari Penghematan Tagihan Listrik PLN</span>
                  <span>{fmtPct(Math.min(100, selfFundingPct), 1)}</span>
                </div>
                <div className="mt-2">
                  <Progress
                    value={Math.min(100, selfFundingPct)}
                    tone="brand"
                    label="Self funding coverage ratio"
                  />
                </div>
                <p className="mt-2.5 flex items-center gap-1.5 text-ink-muted">
                  <Sparkles className="size-3.5 text-brand-700" aria-hidden />
                  Semakin tinggi rasio <em>self-funding</em> dari penghematan energi terverifikasi, semakin rendah risiko arus kas debitur.
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: RIWAYAT KEPUTUSAN & CATATAN                         */}
      {/* ================================================================ */}
      {activeDim === "audit" && (
        <Card>
          <CardHeader
            title="Jejak Audit Keputusan Analis & Aktivitas Pengajuan"
            subtitle="Rekam jejak seluruh perubahan status pengajuan dan akses laporan kesiapan pembiayaan"
          />
          <CardBody className="p-0">
            <DataTable
              rows={auditLogs}
              columns={auditColumns}
              getRowId={(l) => l.id}
              caption="Tabel log audit keputusan kredit analis bank"
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
