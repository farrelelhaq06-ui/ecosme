"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  ScrollText,
  SlidersHorizontal,
} from "lucide-react";
import type { AuditLog, Role } from "@/lib/domain/types";
import type { ConsentState } from "@/lib/store/platform-store";
import { logReportDownload } from "@/app/actions/platform";
import { cn, fmtDateTime } from "@/lib/utils";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/data/data-table";

export type AdminAuditDimensionKey =
  | "stream"
  | "consent"
  | "changes"
  | "export";

const DIMENSIONS: {
  key: AdminAuditDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof ScrollText;
}[] = [
  {
    key: "stream",
    label: "Aliran Log Aktivitas Global",
    shortDesc: "Seluruh jejak aktivitas pengguna IKM, Bank Mitra, Admin & Sistem",
    icon: ScrollText,
  },
  {
    key: "consent",
    label: "Jejak Persetujuan Data (Consent)",
    shortDesc: "Audit pemberian & pencabutan izin berbagi data ke bank mitra",
    icon: Lock,
  },
  {
    key: "changes",
    label: "Perubahan Metodologi & Tarif",
    shortDesc: "Riwayat modifikasi bobot Green Score, tarif & keputusan kredit",
    icon: SlidersHorizontal,
  },
  {
    key: "export",
    label: "Ekspor Bukti Audit & Kepatuhan",
    shortDesc: "Unduh berkas CSV jejak audit lengkap untuk pemeriksaan kepatuhan",
    icon: FileSpreadsheet,
  },
];

export function AdminAuditDimensionsView({
  initialDim,
  auditLogs,
  consent,
}: {
  initialDim: AdminAuditDimensionKey;
  auditLogs: AuditLog[];
  consent: ConsentState;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminAuditDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminAuditDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminAuditDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "stream" ||
        urlDim === "consent" ||
        urlDim === "changes" ||
        urlDim === "export")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [roleFilter, setRoleFilter] = useState<"all" | Role | "system">("all");
  const [exported, setExported] = useState(false);
  const [, startTransition] = useTransition();

  function selectDimension(dim: AdminAuditDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "stream") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleExportCsv() {
    const headers = ["id_log", "waktu_iso", "aktor", "peran", "aktivitas", "target"];
    const rows = auditLogs.map((l) => [
      l.id,
      l.at,
      l.actor,
      l.role,
      l.action,
      l.target,
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        r
          .map((c) => {
            const s = String(c);
            return s.includes(",") || s.includes('"')
              ? `"${s.replace(/"/g, '""')}"`
              : s;
          })
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ecosme_global_audit_log.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    startTransition(async () => {
      await logReportDownload("ecosme_global_audit_log.csv");
    });
    setExported(true);
  }

  const filteredLogs = auditLogs.filter((l) =>
    roleFilter === "all" ? true : l.role === roleFilter,
  );

  const consentLogs = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes("persetujuan") ||
      l.action.toLowerCase().includes("paket data") ||
      l.action.toLowerCase().includes("laporan"),
  );

  const configLogs = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes("bobot") ||
      l.action.toLowerCase().includes("tarif") ||
      l.action.toLowerCase().includes("status") ||
      l.action.toLowerCase().includes("mengundang"),
  );

  const columns: Column<AuditLog>[] = [
    {
      key: "id",
      header: "ID & Waktu (WIB)",
      sortValue: (l) => l.at,
      render: (l) => (
        <div>
          <div className="font-mono text-xs font-semibold text-ink">
            {fmtDateTime(l.at)}
          </div>
          <div className="font-mono text-[11px] text-ink-muted">{l.id}</div>
        </div>
      ),
    },
    {
      key: "actor",
      header: "Aktor & Peran",
      render: (l) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-ink">{l.actor}</span>
          <Badge
            tone={
              l.role === "admin"
                ? "navy"
                : l.role === "bank"
                  ? "info"
                  : l.role === "ikm"
                    ? "brand"
                    : "neutral"
            }
          >
            {l.role.toUpperCase()}
          </Badge>
        </div>
      ),
    },
    {
      key: "action",
      header: "Deskripsi Aktivitas",
      render: (l) => <span className="text-ink">{l.action}</span>,
    },
    {
      key: "target",
      header: "Objek Target",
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
      <section aria-label="Dimensi log audit dan kepatuhan platform">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Audit &amp; Kepatuhan</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk menelusuri aliran log global, audit persetujuan berbagi data (consent), riwayat perubahan konfigurasi, atau ekspor CSV:
            </span>
          </div>
          {exported && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="size-3.5" aria-hidden />
              ecosme_global_audit_log.csv berhasil diunduh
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
      {/* DIMENSION 1: ALIRAN LOG AKTIVITAS GLOBAL                         */}
      {/* ================================================================ */}
      {activeDim === "stream" && (
        <div className="space-y-4">
          <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs">
            {(
              [
                { k: "all", l: `Semua (${auditLogs.length})` },
                {
                  k: "ikm",
                  l: `IKM (${auditLogs.filter((l) => l.role === "ikm").length})`,
                },
                {
                  k: "bank",
                  l: `Bank Mitra (${auditLogs.filter((l) => l.role === "bank").length})`,
                },
                {
                  k: "admin",
                  l: `Admin (${auditLogs.filter((l) => l.role === "admin").length})`,
                },
                {
                  k: "system",
                  l: `Sistem (${auditLogs.filter((l) => l.role === "system").length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setRoleFilter(t.k)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  roleFilter === t.k
                    ? "bg-surface-raised text-ink shadow-2xs"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {t.l}
              </button>
            ))}
          </div>

          <Card>
            <CardHeader
              title="Aliran Log Audit Kronologis (Immutable Event Trail)"
              subtitle="Seluruh tindakan lintas portal tercatat dengan stempel waktu WIB"
            />
            <CardBody className="p-0">
              <DataTable
                rows={filteredLogs}
                columns={columns}
                getRowId={(l) => l.id}
                caption="Tabel aliran log audit aktivitas global"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: JEJAK PERSETUJUAN DATA (CONSENT)                    */}
      {/* ================================================================ */}
      {activeDim === "consent" && (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Status Persetujuan Berbagi Data Aktif (CV Maju Logam Presisi)"
              subtitle={`Mitra penerima: ${consent.partner}`}
              actions={
                <Badge tone={consent.granted ? "success" : "danger"}>
                  {consent.granted ? "Consent Aktif" : "Consent Dicabut"}
                </Badge>
              }
            />
            <CardBody className="text-xs text-ink-muted">
              <p>
                Cakupan yang diizinkan:{" "}
                <strong className="text-ink">{consent.scope.join(" · ")}</strong>
              </p>
              {consent.grantedAt && (
                <p className="mt-1">
                  Diaktifkan pada: <strong>{fmtDateTime(consent.grantedAt)} WIB</strong>
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Riwayat Pemberian, Pencabutan & Akses Paket Data Pembiayaan"
              subtitle="Bukti kepatuhan pelindungan data antara pelaku IKM dan lembaga keuangan"
            />
            <CardBody className="p-0">
              <DataTable
                rows={consentLogs}
                columns={columns}
                getRowId={(l) => l.id}
                caption="Tabel riwayat persetujuan berbagi data"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: PERUBAHAN METODOLOGI & TARIF                        */}
      {/* ================================================================ */}
      {activeDim === "changes" && (
        <Card>
          <CardHeader
            title="Log Perubahan Parameter Metodologi, Tarif & Keputusan Kredit"
            subtitle="Memastikan setiap perubahan bobot skor atau asumsi finansial dapat ditelusuri"
          />
          <CardBody className="p-0">
            <DataTable
              rows={configLogs}
              columns={columns}
              getRowId={(l) => l.id}
              caption="Tabel log perubahan metodologi, tarif, dan keputusan"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: EKSPOR BUKTI AUDIT & KEPATUHAN                      */}
      {/* ================================================================ */}
      {activeDim === "export" && (
        <Card>
          <CardHeader
            title="Ekspor Berkas Log Audit Lengkap (.CSV)"
            subtitle="Unduh seluruh baris jejak audit untuk keperluan pemeriksaan internal maupun regulator"
            actions={
              <Button type="button" variant="primary" size="sm" onClick={handleExportCsv}>
                <Download className="size-4" aria-hidden />
                Unduh CSV Log Audit ({auditLogs.length} Baris)
              </Button>
            }
          />
          <CardBody className="p-0">
            <DataTable
              rows={auditLogs}
              columns={columns}
              getRowId={(l) => l.id}
              caption="Pratinjau tabel ekspor CSV log audit global"
            />
          </CardBody>
          <CardFooter className="flex items-center justify-between text-xs text-ink-muted">
            <span>Format CSV UTF-8 dengan timestamp ISO-8601</span>
            <ProvenanceBadge kind="verified" />
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
