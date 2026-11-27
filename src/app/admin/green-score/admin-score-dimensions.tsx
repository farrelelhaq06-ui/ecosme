"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpenCheck,
  Gauge,
  GitCompareArrows,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { GreenScoreComponent, GreenScoreResult } from "@/lib/domain/types";
import type { GreenScoreWeights } from "@/lib/config";
import { DEFAULT_GREEN_SCORE_WEIGHTS, GREEN_SCORE_DISCLAIMER } from "@/lib/config";
import { saveWeights } from "@/app/actions/platform";
import type { FormState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { DonutChart } from "@/components/charts/donut-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { MACHINE_COLORS, VIZ } from "@/components/charts/format";
import { ScoreRing } from "@/components/data/score-ring";

export type AdminScoreDimensionKey =
  | "weights"
  | "thresholds"
  | "impact"
  | "governance";

const DIMENSIONS: {
  key: AdminScoreDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof SlidersHorizontal;
}[] = [
  {
    key: "weights",
    label: "Editor Bobot 5 Komponen",
    shortDesc: "Ubah bobot kalkulasi Green Score (total wajib 100%)",
    icon: SlidersHorizontal,
  },
  {
    key: "thresholds",
    label: "Kurva Normalisasi & Ambang",
    shortDesc: "Batas nilai 0 hingga 100 poin untuk setiap indikator teknis",
    icon: Gauge,
  },
  {
    key: "impact",
    label: "Simulasi Dampak ke Portofolio",
    shortDesc: "Efek perubahan bobot terhadap skor kandidat IKM di pipeline",
    icon: GitCompareArrows,
  },
  {
    key: "governance",
    label: "Standar Metodologi & Disclaimer",
    shortDesc: "Prinsip transparansi rule-based & batas tanggung jawab kredit",
    icon: BookOpenCheck,
  },
];

const initialFormState: FormState = { ok: false };

export function AdminScoreDimensionsView({
  initialDim,
  weights,
  liveResult,
}: {
  initialDim: AdminScoreDimensionKey;
  weights: GreenScoreWeights;
  liveResult: GreenScoreResult;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminScoreDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminScoreDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminScoreDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "weights" ||
        urlDim === "thresholds" ||
        urlDim === "impact" ||
        urlDim === "governance")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [formState, formAction, formPending] = useActionState(
    saveWeights,
    initialFormState,
  );

  const [wIntensity, setWIntensity] = useState<number>(weights.intensity);
  const [wVerified, setWVerified] = useState<number>(weights.verified_savings);
  const [wQuality, setWQuality] = useState<number>(weights.data_quality);
  const [wPeak, setWPeak] = useState<number>(weights.peak_load);
  const [wPf, setWPf] = useState<number>(weights.power_factor);

  function selectDimension(dim: AdminScoreDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "weights") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const totalWeight = wIntensity + wVerified + wQuality + wPeak + wPf;
  const validSum = totalWeight === 100;

  // Live preview score on CV Maju Logam Presisi using current slider weights
  const scoreMap: Record<GreenScoreComponent["key"], number> = {
    intensity: 70,
    verified_savings: 70,
    data_quality: 90,
    peak_load: 65,
    power_factor: 60,
  };
  for (const c of liveResult.components) {
    scoreMap[c.key] = c.score;
  }

  const simulatedTotal =
    totalWeight > 0
      ? Math.round(
          (scoreMap.intensity * wIntensity +
            scoreMap.verified_savings * wVerified +
            scoreMap.data_quality * wQuality +
            scoreMap.peak_load * wPeak +
            scoreMap.power_factor * wPf) /
            totalWeight,
        )
      : 0;
  const simulatedGrade =
    simulatedTotal >= 80
      ? "A"
      : simulatedTotal >= 65
        ? "B"
        : simulatedTotal >= 50
          ? "C"
          : "D";

  const weightSlices = [
    { name: "Intensitas Energi", value: wIntensity, color: MACHINE_COLORS[0] },
    { name: "Penghematan M&V", value: wVerified, color: MACHINE_COLORS[1] },
    { name: "Kualitas Data", value: wQuality, color: MACHINE_COLORS[2] },
    { name: "Beban Puncak WBP", value: wPeak, color: MACHINE_COLORS[3] },
    { name: "Faktor Daya (PF)", value: wPf, color: MACHINE_COLORS[4] },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi tata kelola metodologi EcoSME Green Score">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Metodologi Score</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk mengubah bobot 5 komponen, memeriksa ambang normalisasi, menguji dampak ke portofolio, atau meninjau tata kelola:
            </span>
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Total bobot saat ini:{" "}
            <strong className={validSum ? "text-emerald-800" : "text-danger"}>
              {totalWeight}% {validSum ? "(Valid)" : "(Wajib 100%)"}
            </strong>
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
      {/* DIMENSION 1: EDITOR BOBOT 5 KOMPONEN                             */}
      {/* ================================================================ */}
      {activeDim === "weights" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="Konfigurasi Bobot 5 Komponen EcoSME Green Score"
              subtitle="Perubahan yang disimpan akan langsung mengubah perhitungan Green Score di Portal IKM dan Portal Bank Mitra"
              icon={<SlidersHorizontal className="size-4" />}
              actions={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setWIntensity(DEFAULT_GREEN_SCORE_WEIGHTS.intensity);
                    setWVerified(DEFAULT_GREEN_SCORE_WEIGHTS.verified_savings);
                    setWQuality(DEFAULT_GREEN_SCORE_WEIGHTS.data_quality);
                    setWPeak(DEFAULT_GREEN_SCORE_WEIGHTS.peak_load);
                    setWPf(DEFAULT_GREEN_SCORE_WEIGHTS.power_factor);
                  }}
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Reset Default
                </Button>
              }
            />
            <CardBody>
              <form action={formAction} className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/50 p-3">
                  <span className="text-xs font-semibold text-brand-950">Skema Preset:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setWIntensity(30);
                      setWVerified(25);
                      setWQuality(20);
                      setWPeak(15);
                      setWPf(10);
                    }}
                    className="rounded-lg border border-brand-300 bg-white px-2.5 py-1 text-xs font-medium text-brand-900 hover:bg-brand-100"
                  >
                    Default Seimbang (30/25/20/15/10)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWIntensity(25);
                      setWVerified(35);
                      setWQuality(20);
                      setWPeak(10);
                      setWPf(10);
                    }}
                    className="rounded-lg border border-brand-300 bg-white px-2.5 py-1 text-xs font-medium text-brand-900 hover:bg-brand-100"
                  >
                    Fokus Verifikasi M&amp;V (25/35/20/10/10)
                  </button>
                </div>

                {[
                  {
                    name: "intensity",
                    label: "1. Perbaikan Intensitas Energi (kWh/unit vs Baseline)",
                    val: wIntensity,
                    set: setWIntensity,
                  },
                  {
                    name: "verified_savings",
                    label: "2. Penghematan M&V Terverifikasi (IPMVP Opsi C)",
                    val: wVerified,
                    set: setWVerified,
                  },
                  {
                    name: "data_quality",
                    label: "3. Kelengkapan & Kualitas Data Telemetri IoT",
                    val: wQuality,
                    set: setWQuality,
                  },
                  {
                    name: "peak_load",
                    label: "4. Manajemen Beban Puncak (Porsi Jam WBP)",
                    val: wPeak,
                    set: setWPeak,
                  },
                  {
                    name: "power_factor",
                    label: "5. Faktor Daya Rata-rata Tertimbang (cos φ)",
                    val: wPf,
                    set: setWPf,
                  },
                ].map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-xs font-medium">
                      <label htmlFor={`w-${item.name}`} className="text-ink">
                        {item.label}
                      </label>
                      <span className="font-mono font-bold text-brand-800">
                        {item.val}%
                      </span>
                    </div>
                    <input
                      id={`w-${item.name}`}
                      name={item.name}
                      type="range"
                      min={0}
                      max={60}
                      step={5}
                      value={item.val}
                      onChange={(e) => item.set(Number(e.target.value))}
                      className="mt-1.5 w-full accent-brand-700"
                    />
                  </div>
                ))}

                <div
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold",
                    validSum
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-danger/30 bg-danger-50 text-danger-700",
                  )}
                >
                  <span>Total Bobot 5 Komponen:</span>
                  <span className="font-mono text-sm">
                    {totalWeight}% {validSum ? "✓ (Tepat 100%)" : "✗ (Harus 100%)"}
                  </span>
                </div>

                {formState.message && (
                  <Callout tone={formState.ok ? "brand" : "danger"}>
                    {formState.message}
                  </Callout>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={!validSum || formPending}
                >
                  <Save className="size-4" aria-hidden />
                  {formPending
                    ? "Menyimpan Bobot Metodologi…"
                    : "Simpan & Terapkan Bobot ke Seluruh Platform"}
                </Button>
              </form>
            </CardBody>
          </Card>

          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader
                title="Pratinjau Dampak pada IKM Demo"
                subtitle="CV Maju Logam Presisi (30 hari terakhir)"
              />
              <CardBody className="flex flex-col items-center text-center">
                <ScoreRing
                  value={simulatedTotal}
                  grade={simulatedGrade}
                  size={140}
                />
                <p className="mt-3 text-xs text-ink-muted">
                  Skor dengan bobot tersimpan: <strong>{liveResult.total}/100</strong> → Skor dengan slider saat ini:{" "}
                  <strong className="text-brand-800">
                    {simulatedTotal}/100 (Grade {simulatedGrade})
                  </strong>
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Proporsi Bobot Komponen"
                subtitle="Distribusi kontribusi maksimum (100%)"
              />
              <CardBody>
                <DonutChart
                  data={weightSlices}
                  unit="pct"
                  centerLabel="Total Bobot"
                  centerValue={`${totalWeight}%`}
                  height={210}
                  ariaLabel="Proporsi bobot 5 komponen Green Score"
                />
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: KURVA NORMALISASI & AMBANG                          */}
      {/* ================================================================ */}
      {activeDim === "thresholds" && (
        <Card>
          <CardHeader
            title="Parameter Normalisasi Linier (0 – 100 Poin) per Komponen"
            subtitle="Setiap nilai mentah dinormalisasi secara linier dan di-clamp pada rentang [0, 100]"
          />
          <CardBody>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Komponen</th>
                    <th className="px-4 py-3">Ambang 0 Poin</th>
                    <th className="px-4 py-3">Ambang 100 Poin</th>
                    <th className="px-4 py-3 text-right">Skor Aktual Demo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {liveResult.components.map((c) => (
                    <tr key={c.key}>
                      <td className="px-4 py-3 font-semibold text-ink">{c.label}</td>
                      <td className="px-4 py-3 text-ink-muted">
                        {c.key === "intensity"
                          ? "0% perbaikan vs baseline"
                          : c.key === "verified_savings"
                            ? "0% atau belum terverifikasi"
                            : c.key === "data_quality"
                              ? "≤ 85% kelengkapan interval"
                              : c.key === "peak_load"
                                ? "≥ 40% kWh di jam WBP"
                                : "PF rata-rata ≤ 0,75"}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-800">
                        {c.key === "intensity"
                          ? "≥ 25% penurunan kWh/unit"
                          : c.key === "verified_savings"
                            ? "≥ 20% hemat terverifikasi"
                            : c.key === "data_quality"
                              ? "100% interval lengkap"
                              : c.key === "peak_load"
                                ? "≤ 10% kWh di jam WBP"
                                : "PF rata-rata ≥ 0,95"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-ink">
                        {c.score} / 100 ({c.rawValue})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: SIMULASI DAMPAK KE PORTOFOLIO                       */}
      {/* ================================================================ */}
      {activeDim === "impact" && (
        <Card>
          <CardHeader
            title="Distribusi Skor Komponen pada Fasilitas Referensi"
            subtitle="Perbandingan skor 0–100 antar-komponen pada CV Maju Logam Presisi"
          />
          <CardBody>
            <HorizontalBarChart
              data={liveResult.components.map((c) => ({
                name: `${c.label} (${c.weight}%)`,
                value: c.score,
                color: c.score >= 75 ? VIZ.green : c.score >= 60 ? VIZ.blue : VIZ.amber,
                note: c.rawValue,
              }))}
              unit="score"
              height={250}
              ariaLabel="Grafik skor 5 komponen pada fasilitas referensi"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: STANDAR METODOLOGI & DISCLAIMER                     */}
      {/* ================================================================ */}
      {activeDim === "governance" && (
        <Card>
          <CardHeader
            title="Prinsip Tata Kelola Metodologi & Penafian Resmi"
            subtitle="Aturan transparansi yang wajib ditampilkan kepada pengguna IKM dan analis bank mitra"
            icon={<ShieldCheck className="size-4" />}
          />
          <CardBody className="space-y-4 text-xs leading-relaxed text-ink-muted">
            <Callout tone="brand" title="Penafian Resmi EcoSME Green Score">
              {GREEN_SCORE_DISCLAIMER}
            </Callout>
            <p>
              Metodologi EcoSME dirancang agar <strong>100% deterministik dan bebas kotak hitam (no black-box AI)</strong>. Setiap angka penghematan dan skor efisiensi dapat direproduksi secara matematis oleh tim manajemen risiko bank mitra dari data telemetri per jam dan catatan output produksi.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
