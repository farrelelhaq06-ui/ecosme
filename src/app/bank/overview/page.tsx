import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ClipboardCheck,
  Gauge,
  Landmark,
  Leaf,
  Workflow,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getApplications } from "@/lib/services/platform";
import { store } from "@/lib/store/platform-store";
import { fmtIdrCompact, fmtNumber } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { MascotAvatar } from "@/components/brand/logo";
import { SmegoDashboardBanner } from "@/components/brand/smego-qr-card";
import {
  BankOverviewDimensionsView,
  type BankOverviewDimensionKey,
} from "@/app/bank/overview/bank-overview-dimensions";

export const metadata: Metadata = { title: "Ringkasan Portofolio Bank" };

export default async function BankOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("bank");
  const sp = await searchParams;
  const apps = await getApplications();
  const s = store();

  const initialDim: BankOverviewDimensionKey =
    sp.dim === "quality" || sp.dim === "impact" || sp.dim === "simulator"
      ? sp.dim
      : "portfolio";

  const totalVolumeIdr = apps.reduce((acc, a) => acc + a.requestedIdr, 0);
  const approvedIdr = apps
    .filter((a) => a.status === "approved_in_principle")
    .reduce((acc, a) => acc + a.requestedIdr, 0);
  const avgGreenScore = apps.length
    ? Math.round(apps.reduce((acc, a) => acc + a.greenScore, 0) / apps.length)
    : 0;
  const avgReadiness = apps.length
    ? Math.round(apps.reduce((acc, a) => acc + a.readinessPct, 0) / apps.length)
    : 0;
  const bankableCount = apps.filter((a) => a.greenScore >= 65).length;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Landmark className="size-3.5" aria-hidden />
            {session.org} · Divisi Pembiayaan Hijau &amp; UKM Manufaktur
          </span>
        }
        title={`Selamat bertugas, ${session.name.split(" ")[0]}`}
        description={
          <>
            Ringkasan eksekutif pipeline pembiayaan efisiensi energi dari IKM yang telah memberikan persetujuan berbagi data (<em>data consent</em>).
          </>
        }
        actions={
          <ButtonLink href="/bank/applications" variant="primary" size="sm">
            <ClipboardCheck className="size-4" aria-hidden />
            Buka Meja Putusan Kredit
          </ButtonLink>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Portal Mitra Keuangan (DEMO).</strong> Pengajuan milik <strong>CV Maju Logam Presisi</strong> terhubung secara <em>live</em> dengan dataset dan izin <em>consent</em> di Portal IKM. Lima pengajuan lainnya merupakan data benih demonstrasi (<em>seed</em>) untuk mengilustrasikan evaluasi portofolio.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama portofolio pembiayaan hijau" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Pipeline Kredit Hijau"
          value={fmtIdrCompact(totalVolumeIdr)}
          unit={`${apps.length} IKM`}
          provenance="simulated"
          icon={<Workflow />}
          footnote={`Disetujui prinsip: ${fmtIdrCompact(approvedIdr)}`}
        />
        <KpiCard
          label="Rata-rata Green Score"
          value={`${avgGreenScore}`}
          unit="/ 100"
          provenance="estimated"
          icon={<Gauge />}
          footnote={`${bankableCount} dari ${apps.length} IKM memenuhi skor ≥ 65 (Grade B)`}
        />
        <KpiCard
          label="Rata-rata Kesiapan Berkas"
          value={`${avgReadiness}%`}
          unit="indeks"
          provenance="estimated"
          icon={<ClipboardCheck />}
          footnote="Kelengkapan M&V, kualitas telemetri & dokumen legal"
        />
        <KpiCard
          label="Potensi Reduksi Emisi"
          value={`-${fmtNumber(
            apps.reduce((acc, a) => acc + a.monthlyKwh * 0.16 * 12 * s.tariff.emissionFactorKgPerKwh, 0) / 1000,
            1,
          )}`}
          unit="tCO₂e / thn"
          provenance="estimated"
          icon={<Leaf />}
          accent
          footnote="Kontribusi portofolio terhadap Taksonomi Hijau (TKBI)"
        />
      </section>

      <Suspense fallback={null}>
        <BankOverviewDimensionsView
          initialDim={initialDim}
          applications={apps}
          emissionFactor={s.tariff.emissionFactorKgPerKwh}
        />
      </Suspense>

      <SmegoDashboardBanner />
    </>
  );
}
