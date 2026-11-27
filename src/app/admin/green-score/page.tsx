import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BookOpenCheck,
  Gauge,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getGreenScore } from "@/lib/services/ikm";
import { store } from "@/lib/store/platform-store";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  AdminScoreDimensionsView,
  type AdminScoreDimensionKey,
} from "@/app/admin/green-score/admin-score-dimensions";

export const metadata: Metadata = { title: "Metodologi Green Score" };

export default async function AdminGreenScorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const green = await getGreenScore();
  const s = store();

  const initialDim: AdminScoreDimensionKey =
    sp.dim === "thresholds" || sp.dim === "impact" || sp.dim === "governance"
      ? sp.dim
      : "weights";

  const w = s.weights;
  const totalW =
    w.intensity +
    w.verified_savings +
    w.data_quality +
    w.peak_load +
    w.power_factor;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Tata Kelola Metodologi &amp; Parameter Penilaian
          </span>
        }
        title="Metodologi & Bobot EcoSME Green Score"
        description={
          <>
            Konfigurasi bobot 5 komponen indikator efisiensi energi dan kurva normalisasi linier yang digunakan di seluruh platform.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Kalkulasi Real-Time Lintas Portal.</strong> Saat Anda mengubah dan menyimpan bobot komponen di bawah ini, nilai Green Score pada Portal IKM dan antrean Portal Bank Mitra akan langsung dihitung ulang.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama metodologi Green Score" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Bobot Komponen"
          value={`${totalW}%`}
          unit="5 indikator"
          provenance="verified"
          icon={<SlidersHorizontal />}
          footnote="Wajib berjumlah tepat 100%"
        />
        <KpiCard
          label="Bobot Kinerja & M&V"
          value={`${w.intensity + w.verified_savings}%`}
          unit="gabungan"
          provenance="verified"
          icon={<Gauge />}
          footnote={`Intensitas ${w.intensity}% + Hemat Terverifikasi ${w.verified_savings}%`}
        />
        <KpiCard
          label="Bobot Kualitas & Beban"
          value={`${w.data_quality + w.peak_load + w.power_factor}%`}
          unit="gabungan"
          provenance="verified"
          icon={<BookOpenCheck />}
          footnote={`Data ${w.data_quality}% · WBP ${w.peak_load}% · PF ${w.power_factor}%`}
        />
        <KpiCard
          label="Skor Referensi IKM Demo"
          value={`${green.current.result.total}`}
          unit={`/ 100 · ${green.current.result.grade}`}
          provenance="estimated"
          icon={<ShieldCheck />}
          accent
          footnote="CV Maju Logam Presisi dengan bobot aktif saat ini"
        />
      </section>

      <Suspense fallback={null}>
        <AdminScoreDimensionsView
          initialDim={initialDim}
          weights={s.weights}
          liveResult={green.current.result}
        />
      </Suspense>
    </>
  );
}
