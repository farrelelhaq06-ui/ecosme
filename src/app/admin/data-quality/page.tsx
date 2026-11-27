import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CheckCircle2,
  DatabaseZap,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getIkmContext, loadWindow, resolveAnyRange } from "@/lib/services/ikm";
import { assessQuality } from "@/lib/calc/quality";
import { store, type FleetDevice } from "@/lib/store/platform-store";
import { fmtNumber, fmtPct } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  AdminQualityDimensionsView,
  type AdminGapRow,
  type AdminQualityDimensionKey,
} from "@/app/admin/data-quality/admin-quality-dimensions";

export const metadata: Metadata = { title: "Audit Kualitas Data" };

export default async function AdminDataQualityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const ctx = await getIkmContext();
  const s = store();

  const initialDim: AdminQualityDimensionKey =
    sp.dim === "anomalies" || sp.dim === "pipeline" || sp.dim === "sla"
      ? sp.dim
      : "completeness";

  const range30d = resolveAnyRange(ctx, { range: "30d" });
  const w = await loadWindow(ctx, range30d);
  const q = assessQuality(w.readings, ctx.machines, range30d.from, range30d.to);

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

  const allFleet = [...ikmFleet, ...s.fleet];
  const gaps: AdminGapRow[] = q.perDevice.flatMap((pq, idx) => {
    const m = ctx.machines.find((x) => x.id === pq.machineId);
    return pq.gaps.map((g, gIdx) => ({
      id: `ADM-GAP-${pq.deviceId}-${idx}-${gIdx}`,
      deviceId: pq.deviceId,
      organization: ctx.business.name,
      machineName: m?.name ?? pq.machineId,
      from: g.from,
      to: g.to,
      hours: g.hours,
    }));
  });

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Integritas Telemetri &amp; Validasi M&amp;V
          </span>
        }
        title="Audit Kualitas Data Platform"
        description={
          <>
            Pemantauan kelengkapan interval per jam, deteksi celah transmisi data, dan audit pembacaan di luar rentang (<em>out-of-range</em>).
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Transparansi Kualitas Data.</strong> Kualitas data menyumbang bobot <strong>{s.weights.data_quality}%</strong> pada EcoSME Green Score dan menjadi syarat wajib dalam checklist kesiapan pembiayaan hijau (ambang ≥ 95%).
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama kualitas data platform" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Kelengkapan 30 Hari"
          value={fmtPct(q.completeness * 100, 1)}
          unit="valid"
          provenance="simulated"
          icon={<DatabaseZap />}
          footnote={`${fmtNumber(q.received, 0)} dari ${fmtNumber(q.expected, 0)} interval diterima`}
        />
        <KpiCard
          label="Celah Transmisi (≥ 2 Jam)"
          value={`${q.gapCount}`}
          unit="celah"
          provenance="simulated"
          icon={<ShieldAlert />}
          footnote={`Celah terpanjang: ${q.longestGapHours} jam`}
        />
        <KpiCard
          label="Anomali Out-of-Range"
          value={`${q.outOfRange}`}
          unit="pembacaan"
          provenance="simulated"
          icon={<ShieldAlert />}
          footnote="Deviasi tegangan ditandai otomatis oleh validator"
        />
        <KpiCard
          label="Status Kepatuhan SLA"
          value={q.completeness >= 0.95 ? "Memenuhi SLA" : "Perlu Tinjauan"}
          unit="≥ 95%"
          provenance="verified"
          icon={<CheckCircle2 />}
          accent
          footnote="Standar kelayakan data M&V IPMVP Opsi C"
        />
      </section>

      <Suspense fallback={null}>
        <AdminQualityDimensionsView
          initialDim={initialDim}
          fleet={allFleet}
          gaps={gaps}
          expectedIntervals={q.expected}
          receivedIntervals={q.received}
          outOfRangeCount={q.outOfRange}
        />
      </Suspense>
    </>
  );
}
