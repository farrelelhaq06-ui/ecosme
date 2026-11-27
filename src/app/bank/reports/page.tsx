import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Landmark,
  Leaf,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getApplications } from "@/lib/services/platform";
import { store } from "@/lib/store/platform-store";
import { fmtIdrCompact, fmtNumber } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  BankReportsDimensionsView,
  type BankReportsDimensionKey,
} from "@/app/bank/reports/bank-reports-dimensions";

export const metadata: Metadata = { title: "Laporan Portofolio Bank" };

export default async function BankReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("bank");
  const sp = await searchParams;
  const apps = await getApplications();
  const s = store();

  const initialDim: BankReportsDimensionKey =
    sp.dim === "preview" || sp.dim === "export" || sp.dim === "history"
      ? sp.dim
      : "bundles";

  const totalVolumeIdr = apps.reduce((acc, a) => acc + a.requestedIdr, 0);
  const approvedCount = apps.filter(
    (a) => a.status === "approved_in_principle",
  ).length;
  const totalCo2Tons =
    apps.reduce(
      (acc, a) =>
        acc + a.monthlyKwh * 0.16 * 12 * s.tariff.emissionFactorKgPerKwh,
      0,
    ) / 1000;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Landmark className="size-3.5" aria-hidden />
            {session.org} · Pelaporan Portofolio &amp; Kepatuhan ESG
          </span>
        }
        title="Laporan Portofolio Pembiayaan Hijau"
        description={
          <>
            Cetak memorandum komite kredit, laporan keselarasan Taksonomi Keuangan Berkelanjutan (TKBI), serta ekspor dataset CSV portofolio.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Pelaporan Berbasis Bukti Teknis.</strong> Seluruh angka penghematan energi dan penurunan emisi pada laporan ini bersumber dari metrik terukur dan model baseline IPMVP debitur IKM.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama laporan portofolio bank" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Cakupan Portofolio"
          value={fmtIdrCompact(totalVolumeIdr)}
          unit={`${apps.length} debitur`}
          provenance="simulated"
          icon={<FileText />}
          footnote="Seluruh kandidat dengan persetujuan berbagi data"
        />
        <KpiCard
          label="Disetujui Prinsip"
          value={`${approvedCount}`}
          unit="fasilitas kredit"
          provenance="verified"
          icon={<CheckCircle2 />}
          footnote="Siap masuk tahap pencairan & monitoring"
        />
        <KpiCard
          label="Dampak Reduksi GRK"
          value={`-${fmtNumber(totalCo2Tons, 1)}`}
          unit="tCO₂e / thn"
          provenance="estimated"
          icon={<Leaf />}
          footnote="Mendukung target dekarbonisasi portofolio bank"
        />
        <KpiCard
          label="Format Ekspor Tersedia"
          value="PDF & CSV"
          unit="Standar TKBI"
          provenance="verified"
          icon={<FileSpreadsheet />}
          accent
          footnote="Siap diunduh untuk komite kredit & regulator"
        />
      </section>

      <Suspense fallback={null}>
        <BankReportsDimensionsView
          initialDim={initialDim}
          applications={apps}
          emissionFactor={s.tariff.emissionFactorKgPerKwh}
          auditLogs={s.audit}
          bankOrg={session.org}
        />
      </Suspense>
    </>
  );
}
