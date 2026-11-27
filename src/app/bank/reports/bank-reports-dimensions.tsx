"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  History,
  Printer,
  ShieldCheck,
} from "lucide-react";
import type { AuditLog, FinancingApplication } from "@/lib/domain/types";
import { logReportDownload } from "@/app/actions/platform";
import {
  cn,
  fmtDateTime,
  fmtIdr,
  fmtIdrCompact,
  fmtNumber,
} from "@/lib/utils";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/data/data-table";

export type BankReportsDimensionKey =
  | "bundles"
  | "preview"
  | "export"
  | "history";

const DIMENSIONS: {
  key: BankReportsDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof FileText;
}[] = [
  {
    key: "bundles",
    label: "Paket Laporan Portofolio Hijau",
    shortDesc: "Memo komite kredit, pelaporan TKBI/OJK & dampak karbon",
    icon: FileText,
  },
  {
    key: "preview",
    label: "Pratinjau Komite Kredit & ESG",
    shortDesc: "Lembar memorandum siap cetak (PDF) untuk komite kredit",
    icon: Eye,
  },
  {
    key: "export",
    label: "Ekspor CSV Pipeline & Emisi",
    shortDesc: "Unduh dataset CSV pipeline debitur IKM & reduksi CO₂e",
    icon: FileSpreadsheet,
  },
  {
    key: "history",
    label: "Jejak Unduhan Analis Bank",
    shortDesc: "Log audit pembuatan memorandum & akses laporan debitur",
    icon: History,
  },
];

export function BankReportsDimensionsView({
  initialDim,
  applications,
  emissionFactor,
  auditLogs,
  bankOrg,
}: {
  initialDim: BankReportsDimensionKey;
  applications: FinancingApplication[];
  emissionFactor: number;
  auditLogs: AuditLog[];
  bankOrg: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as BankReportsDimensionKey | null;
  const [activeDim, setActiveDim] = useState<BankReportsDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<BankReportsDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "bundles" ||
        urlDim === "preview" ||
        urlDim === "export" ||
        urlDim === "history")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [lastExport, setLastExport] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function selectDimension(dim: BankReportsDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "bundles") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handlePrint(code: string) {
    startTransition(async () => {
      await logReportDownload(code);
    });
    setLastExport(code);
    if (typeof window !== "undefined") window.print();
  }

  function handleDownloadPipelineCsv() {
    const headers = [
      "id_pengajuan",
      "nama_ikm",
      "sektor",
      "kota",
      "proyek",
      "plafon_idr",
      "green_score",
      "kesiapan_pct",
      "kwh_bulanan",
      "hemat_terverifikasi_idr",
      "status",
      "est_reduksi_co2_kg_thn",
    ];
    const rows = applications.map((a) => [
      a.id,
      a.businessName,
      a.sector,
      a.city,
      a.project,
      a.requestedIdr,
      a.greenScore,
      a.readinessPct,
      a.monthlyKwh,
      a.verifiedSavingsIdr ?? 0,
      a.status,
      Math.round(a.monthlyKwh * 0.16 * 12 * emissionFactor),
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        r
          .map((c) => {
            const s = String(c);
            return s.includes(",") ? `"${s}"` : s;
          })
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bank_pipeline_pembiayaan_hijau.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    startTransition(async () => {
      await logReportDownload("bank_pipeline_pembiayaan_hijau.csv");
    });
    setLastExport("bank_pipeline_pembiayaan_hijau.csv");
  }

  const totalVolumeIdr = applications.reduce((s, a) => s + a.requestedIdr, 0);
  const totalCo2Tons =
    applications.reduce(
      (s, a) => s + a.monthlyKwh * 0.16 * 12 * emissionFactor,
      0,
    ) / 1000;

  const appColumns: Column<FinancingApplication>[] = [
    {
      key: "id",
      header: "ID & Debitur",
      render: (a) => (
        <div>
          <div className="font-semibold text-ink">{a.businessName}</div>
          <div className="font-mono text-xs text-ink-muted">{a.id}</div>
        </div>
      ),
    },
    {
      key: "project",
      header: "Proyek",
      render: (a) => <span className="text-xs text-ink">{a.project}</span>,
    },
    {
      key: "requestedIdr",
      header: "Plafon",
      align: "right",
      sortValue: (a) => a.requestedIdr,
      render: (a) => fmtIdr(a.requestedIdr),
    },
    {
      key: "greenScore",
      header: "Green Score",
      align: "right",
      sortValue: (a) => a.greenScore,
      render: (a) => <span className="font-semibold text-ink">{a.greenScore}/100</span>,
    },
    {
      key: "co2",
      header: "Est. Reduksi CO₂e/Thn",
      align: "right",
      render: (a) =>
        `-${fmtNumber(
          (a.monthlyKwh * 0.16 * 12 * emissionFactor) / 1000,
          1,
        )} tCO₂e`,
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
      header: "Pelaku",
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
      <section aria-label="Dimensi laporan portofolio pembiayaan hijau">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Pelaporan Bank</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk mengunduh bundel laporan komite kredit, melihat pratinjau memorandum, mengekspor CSV, atau meninjau log unduhan:
            </span>
          </div>
          {lastExport && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Terakhir diproses: {lastExport}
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
      {/* DIMENSION 1: PAKET LAPORAN PORTOFOLIO HIJAU                      */}
      {/* ================================================================ */}
      {activeDim === "bundles" && (
        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              code: "MEMO-KOMITE-01",
              title: "Memorandum Komite Kredit Efisiensi Energi IKM",
              badge: "Komite Kredit",
              desc: "Ringkasan kelayakan teknis M&V, analisis self-funding cicilan dari penghematan PLN, serta rekomendasi keputusan prinsip untuk seluruh pipeline.",
            },
            {
              code: "LAP-TKBI-02",
              title: "Laporan Keselarasan Taksonomi Keuangan Berkelanjutan (TKBI)",
              badge: "Pelaporan ESG Bank",
              desc: "Klasifikasi proyek efisiensi energi dan PLTS atap IKM beserta estimasi pengurangan emisi GRK Scope 2 tahunan.",
            },
          ].map((b) => (
            <Card key={b.code} className="flex flex-col justify-between">
              <CardHeader
                title={b.title}
                subtitle={`Kode dokumen: ${b.code}`}
                actions={<Badge tone="brand">{b.badge}</Badge>}
              />
              <CardBody>
                <p className="text-xs leading-relaxed text-ink-muted">{b.desc}</p>
              </CardBody>
              <CardFooter className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => selectDimension("preview")}
                >
                  <Eye className="size-4" aria-hidden />
                  Buka Pratinjau
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handlePrint(b.code)}
                >
                  <Printer className="size-4" aria-hidden />
                  Cetak PDF
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: PRATINJAU KOMITE KREDIT & ESG                       */}
      {/* ================================================================ */}
      {activeDim === "preview" && (
        <Card className="border-2 border-brand-900/15 bg-white p-2 sm:p-4">
          <CardHeader
            title={`Memorandum Evaluasi Portofolio Kredit Hijau — ${bankOrg}`}
            subtitle={`Total Pipeline: ${fmtIdr(totalVolumeIdr)} (${applications.length} Debitur IKM) · Est. Reduksi Emisi: -${fmtNumber(totalCo2Tons, 1)} tCO₂e/tahun`}
            icon={<ShieldCheck className="size-4" />}
            actions={
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handlePrint("MEMO-KOMITE-PORTFOLIO")}
              >
                <Printer className="size-4" aria-hidden />
                Cetak Memorandum
              </Button>
            }
          />
          <CardBody className="p-0">
            <DataTable
              rows={applications}
              columns={appColumns}
              getRowId={(a) => a.id}
              caption="Tabel rekapitulasi portofolio pembiayaan hijau pada memorandum komite"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: EKSPOR CSV PIPELINE & EMISI                         */}
      {/* ================================================================ */}
      {activeDim === "export" && (
        <Card>
          <CardHeader
            title="Ekspor Dataset Pipeline Kredit Hijau (.CSV)"
            subtitle="Unduh tabel lengkap seluruh kandidat IKM beserta metrik Green Score, M&V, dan reduksi emisi"
            actions={
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleDownloadPipelineCsv}
              >
                <Download className="size-4" aria-hidden />
                Unduh CSV Portofolio
              </Button>
            }
          />
          <CardBody className="p-0">
            <DataTable
              rows={applications}
              columns={appColumns}
              getRowId={(a) => a.id}
              caption="Pratinjau dataset CSV pipeline pembiayaan hijau"
            />
          </CardBody>
          <CardFooter className="flex items-center justify-between text-xs text-ink-muted">
            <span>Format CSV UTF-8 kompatibel dengan sistem Core Banking &amp; Excel</span>
            <ProvenanceBadge kind="simulated" />
          </CardFooter>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: JEJAK UNDUHAN ANALIS BANK                           */}
      {/* ================================================================ */}
      {activeDim === "history" && (
        <Card>
          <CardHeader
            title="Log Audit Aktivitas Analis & Unduhan Laporan"
            subtitle="Mencatat setiap pengunduhan paket data debitur dan keputusan status pengajuan"
          />
          <CardBody className="p-0">
            <DataTable
              rows={auditLogs}
              columns={auditColumns}
              getRowId={(l) => l.id}
              caption="Tabel log audit aktivitas analis bank"
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
