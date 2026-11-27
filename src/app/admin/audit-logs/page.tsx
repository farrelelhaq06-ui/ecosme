import type { Metadata } from "next";
import { Suspense } from "react";
import {
  FileSpreadsheet,
  Lock,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { store } from "@/lib/store/platform-store";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  AdminAuditDimensionsView,
  type AdminAuditDimensionKey,
} from "@/app/admin/audit-logs/admin-audit-dimensions";

export const metadata: Metadata = { title: "Log Audit Platform" };

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const s = store();

  const initialDim: AdminAuditDimensionKey =
    sp.dim === "consent" || sp.dim === "changes" || sp.dim === "export"
      ? sp.dim
      : "stream";

  const ikmEvents = s.audit.filter((l) => l.role === "ikm").length;
  const bankEvents = s.audit.filter((l) => l.role === "bank").length;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Keamanan Informasi &amp; Kepatuhan Data
          </span>
        }
        title="Log Audit & Jejak Persetujuan Data"
        description={
          <>
            Rekam jejak kronologis untuk setiap aktivitas pengguna IKM, analis bank mitra, perubahan parameter metodologi, dan peristiwa sistem.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Keterlacakan Penuh (End-to-End Traceability).</strong> Setiap tindakan yang Anda lakukan di Portal IKM, Portal Bank Mitra, maupun Portal Admin otomatis ditambahkan ke bagian atas tabel log ini.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama log audit platform" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Peristiwa Tercatat"
          value={`${s.audit.length}`}
          unit="entri log"
          provenance="verified"
          icon={<ScrollText />}
          footnote="Tercatat secara kronologis dengan stempel waktu"
        />
        <KpiCard
          label="Aktivitas Pelaku IKM"
          value={`${ikmEvents}`}
          unit="tindakan"
          provenance="verified"
          icon={<Lock />}
          footnote="Pengajuan paket, izin consent & pengaturan tarif"
        />
        <KpiCard
          label="Aktivitas Analis Bank"
          value={`${bankEvents}`}
          unit="tindakan"
          provenance="verified"
          icon={<ShieldCheck />}
          footnote="Keputusan status kredit & unduhan laporan"
        />
        <KpiCard
          label="Status Consent Demo"
          value={s.consent.granted ? "Diizinkan" : "Dicabut"}
          unit="Bank Mitra"
          provenance="verified"
          icon={<FileSpreadsheet />}
          accent
          footnote={`CV Maju Logam Presisi → ${s.consent.partner}`}
        />
      </section>

      <Suspense fallback={null}>
        <AdminAuditDimensionsView
          initialDim={initialDim}
          auditLogs={s.audit}
          consent={s.consent}
        />
      </Suspense>
    </>
  );
}
