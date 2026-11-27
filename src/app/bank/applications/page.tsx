import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Landmark,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getGreenScore, getSavings } from "@/lib/services/ikm";
import { getApplications } from "@/lib/services/platform";
import { store } from "@/lib/store/platform-store";
import { fmtIdrCompact } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { MascotAvatar } from "@/components/brand/logo";
import {
  BankApplicationsDimensionsView,
  type BankApplicationsDimensionKey,
} from "@/app/bank/applications/bank-applications-dimensions";

export const metadata: Metadata = { title: "Pengajuan Pembiayaan" };

export default async function BankApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("bank");
  const sp = await searchParams;
  const [apps, green, savings] = await Promise.all([
    getApplications(),
    getGreenScore(),
    getSavings(),
  ]);

  const initialDim: BankApplicationsDimensionKey =
    sp.dim === "dossier" || sp.dim === "underwriting" || sp.dim === "audit"
      ? sp.dim
      : "queue";

  const pendingReviewCount = apps.filter(
    (a) => a.status === "submitted" || a.status === "under_review",
  ).length;
  const approvedApps = apps.filter((a) => a.status === "approved_in_principle");
  const approvedVolumeIdr = approvedApps.reduce((s, a) => s + a.requestedIdr, 0);
  const infoReqCount = apps.filter((a) => a.status === "info_requested").length;
  const auditLogs = store().audit;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Landmark className="size-3.5" aria-hidden />
            {session.org} · Komite Kredit &amp; Underwriting Teknis
          </span>
        }
        title="Peninjauan & Keputusan Pengajuan"
        description={
          <>
            Evaluasi paket data teknis M&amp;V, simulasikan kemampuan bayar (DSCR), dan tetapkan keputusan prinsip yang langsung tersinkronisasi ke Portal IKM.
          </>
        }
        actions={
          <ButtonLink href="/bank/reports" variant="secondary" size="sm">
            <FileText className="size-4" aria-hidden />
            Cetak Memo Komite
          </ButtonLink>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Sinkronisasi Dua Arah.</strong> Saat Anda mengubah status pengajuan <strong>CV Maju Logam Presisi</strong> di bawah ini (misalnya menjadi <em>Disetujui prinsip</em>), status tersebut langsung berubah pada halaman Kesiapan Pembiayaan di Portal IKM.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama meja putusan kredit" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Menunggu Keputusan"
          value={`${pendingReviewCount}`}
          unit="berkas aktif"
          provenance="simulated"
          icon={<Clock />}
          footnote="Status Baru Diajukan & Dalam Peninjauan"
        />
        <KpiCard
          label="Disetujui Prinsip"
          value={`${approvedApps.length}`}
          unit="pengajuan"
          provenance="verified"
          icon={<CheckCircle2 />}
          footnote={`Volume disetujui ${fmtIdrCompact(approvedVolumeIdr)}`}
        />
        <KpiCard
          label="Menunggu Info Tambahan"
          value={`${infoReqCount}`}
          unit="berkas"
          provenance="simulated"
          icon={<ClipboardCheck />}
          footnote="Memerlukan kelengkapan dokumen legal/baseline"
        />
        <KpiCard
          label="Standar Underwriting"
          value="DSCR ≥ 1,3×"
          unit="Skor ≥ 65"
          provenance="verified"
          icon={<Landmark />}
          accent
          footnote="Didukung penghematan listrik M&V IPMVP Opsi C"
        />
      </section>

      <Suspense fallback={null}>
        <BankApplicationsDimensionsView
          initialDim={initialDim}
          initialFocusId={sp.focus}
          applications={apps}
          liveGreen={green.current.result}
          liveBaseline={savings.baseline}
          livePeriods={savings.periods}
          auditLogs={auditLogs}
        />
      </Suspense>
    </>
  );
}
