import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BadgeCheck,
  Building2,
  Landmark,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getApplications } from "@/lib/services/platform";
import { fmtIdrCompact } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  BankPipelineDimensionsView,
  type BankPipelineDimensionKey,
} from "@/app/bank/pipeline/bank-pipeline-dimensions";

export const metadata: Metadata = { title: "Pipeline IKM" };

export default async function BankPipelinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("bank");
  const sp = await searchParams;
  const apps = await getApplications();

  const initialDim: BankPipelineDimensionKey =
    sp.dim === "comparison" || sp.dim === "sector" || sp.dim === "consent"
      ? sp.dim
      : "candidates";

  const tier1Count = apps.filter((a) => a.greenScore >= 70).length;
  const verifiedMvCount = apps.filter((a) => a.verifiedSavingsIdr !== null).length;
  const sectorsCount = new Set(apps.map((a) => a.sector)).size;
  const totalIdr = apps.reduce((s, a) => s + a.requestedIdr, 0);

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Landmark className="size-3.5" aria-hidden />
            {session.org} · Evaluasi Pipeline &amp; Penyaringan Kandidat
          </span>
        }
        title="Pipeline IKM & Komparasi Kandidat"
        description={
          <>
            Daftar perusahaan IKM manufaktur yang telah membagikan paket data kesiapan pembiayaan hijau beserta matriks perbandingan teknis.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Kepatuhan Privasi Data (Consent-Based Sharing).</strong> Apabila pemilik IKM mencabut izin berbagi data di Portal IKM, data perusahaan tersebut otomatis menghilang dari daftar pipeline ini.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama pipeline kandidat IKM" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Kandidat IKM Aktif"
          value={`${apps.length}`}
          unit="perusahaan"
          provenance="simulated"
          icon={<Workflow />}
          footnote={`Total plafon diajukan ${fmtIdrCompact(totalIdr)}`}
        />
        <KpiCard
          label="Kandidat Tier 1 (Skor ≥ 70)"
          value={`${tier1Count}`}
          unit={`dari ${apps.length} IKM`}
          provenance="estimated"
          icon={<ShieldCheck />}
          footnote="Memenuhi kualifikasi bunga hijau preferensial"
        />
        <KpiCard
          label="Dengan Bukti M&V Terverifikasi"
          value={`${verifiedMvCount}`}
          unit="debitur"
          provenance="verified"
          icon={<BadgeCheck />}
          footnote="Memiliki penghematan IPMVP yang ditinjau verifikator"
        />
        <KpiCard
          label="Diversifikasi Sub-Sektor"
          value={`${sectorsCount}`}
          unit="sektor industri"
          provenance="verified"
          icon={<Building2 />}
          accent
          footnote="Logam, tekstil, makanan, furnitur, plastik & keramik"
        />
      </section>

      <Suspense fallback={null}>
        <BankPipelineDimensionsView
          initialDim={initialDim}
          applications={apps}
        />
      </Suspense>
    </>
  );
}
