import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DatabaseZap,
  Router,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getIkmContext, loadWindow, resolveAnyRange } from "@/lib/services/ikm";
import { getApplications } from "@/lib/services/platform";
import { assessQuality } from "@/lib/calc/quality";
import { store, type FleetDevice } from "@/lib/store/platform-store";
import { fmtPct } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { ButtonLink } from "@/components/ui/button";
import { MascotAvatar } from "@/components/brand/logo";
import { SmegoDashboardBanner } from "@/components/brand/smego-qr-card";
import {
  AdminOverviewDimensionsView,
  type AdminOverviewDimensionKey,
} from "@/app/admin/overview/admin-overview-dimensions";

export const metadata: Metadata = { title: "Ringkasan Admin Platform" };

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const [ctx, apps] = await Promise.all([getIkmContext(), getApplications()]);
  const s = store();

  const initialDim: AdminOverviewDimensionKey =
    sp.dim === "tenants" || sp.dim === "telemetry" || sp.dim === "security"
      ? sp.dim
      : "health";

  const range7d = resolveAnyRange(ctx, { range: "7d" });
  const w = await loadWindow(ctx, range7d);
  const q = assessQuality(w.readings, ctx.machines, range7d.from, range7d.to);

  const ikmFleet: FleetDevice[] = ctx.devices.map((d) => {
    const m = ctx.machines.find((x) => x.id === d.machineId);
    const pq = q.perDevice.find((x) => x.deviceId === d.id);
    return {
      id: d.id,
      organization: ctx.business.name,
      machine: m?.name ?? "Panel produksi",
      status: d.status,
      lastSeen: d.lastSeen,
      completeness: pq?.completeness ?? 0.99,
      firmware: d.firmware,
    };
  });

  const combinedFleet = [...ikmFleet, ...s.fleet];
  const onlineCount = combinedFleet.filter((d) => d.status === "online").length;
  const avgCompletenessPct =
    combinedFleet.length > 0
      ? (combinedFleet.reduce((acc, d) => acc + d.completeness, 0) /
          combinedFleet.length) *
        100
      : 98;
  const activeUsersCount = s.users.filter((u) => u.status === "active").length;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Pusat Kendali Operasional &amp; Tata Kelola Platform
          </span>
        }
        title={`Panel Kontrol Admin — ${session.name.split(" ")[0]}`}
        description={
          <>
            Pemantauan kesehatan armada sensor IoT lintas perusahaan IKM, manajemen pengguna &amp; mitra bank, serta tata kelola metodologi EcoSME Green Score.
          </>
        }
        actions={
          <ButtonLink href="/admin/green-score" variant="primary" size="sm">
            <SlidersHorizontal className="size-4" aria-hidden />
            Atur Bobot Green Score
          </ButtonLink>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Portal Admin Platform (DEMO).</strong> Anda dapat mengelola status pengguna, memantau seluruh perangkat IoT lintas organisasi, dan mengubah bobot metodologi EcoSME Green Score yang langsung berlaku di Portal IKM maupun Portal Bank Mitra.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama kesehatan platform EcoSME" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Pengguna Platform Aktif"
          value={`${activeUsersCount}`}
          unit={`dari ${s.users.length} akun`}
          provenance="simulated"
          icon={<Users />}
          footnote="Meliputi pemilik IKM, analis bank mitra & admin"
        />
        <KpiCard
          label="Armada Sensor Lintas IKM"
          value={`${onlineCount} / ${combinedFleet.length}`}
          unit="online"
          provenance="simulated"
          icon={<Router />}
          footnote="Tersebar pada 5 organisasi IKM manufaktur"
        />
        <KpiCard
          label="Kelengkapan Data Global"
          value={fmtPct(avgCompletenessPct, 1)}
          unit="interval 7H"
          provenance="simulated"
          icon={<DatabaseZap />}
          footnote="Rata-rata penerimaan paket per jam seluruh tenant"
        />
        <KpiCard
          label="Metodologi Green Score"
          value="100%"
          unit="5 komponen"
          provenance="verified"
          icon={<SlidersHorizontal />}
          accent
          footnote={`Bobot: Intensitas ${s.weights.intensity}% · M&V ${s.weights.verified_savings}% · Data ${s.weights.data_quality}%`}
        />
      </section>

      <Suspense fallback={null}>
        <AdminOverviewDimensionsView
          initialDim={initialDim}
          fleet={combinedFleet}
          users={s.users}
          applications={apps}
          auditLogs={s.audit}
        />
      </Suspense>

      <SmegoDashboardBanner />
    </>
  );
}
