import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Cpu,
  DatabaseZap,
  Router,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getIkmContext, loadWindow, resolveAnyRange } from "@/lib/services/ikm";
import { assessQuality } from "@/lib/calc/quality";
import { store, type FleetDevice } from "@/lib/store/platform-store";
import { fmtPct } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  AdminDevicesDimensionsView,
  type AdminDevicesDimensionKey,
} from "@/app/admin/devices/admin-devices-dimensions";

export const metadata: Metadata = { title: "Armada Perangkat IoT" };

export default async function AdminDevicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const ctx = await getIkmContext();
  const s = store();

  const initialDim: AdminDevicesDimensionKey =
    sp.dim === "firmware" || sp.dim === "reliability" || sp.dim === "provisioning"
      ? sp.dim
      : "fleet";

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

  const allFleet = [...ikmFleet, ...s.fleet];
  const onlineCount = allFleet.filter((d) => d.status === "online").length;
  const offlineOrDegraded = allFleet.length - onlineCount;
  const latestFwCount = allFleet.filter((d) => d.firmware === "1.4.2").length;
  const avgCompletenessPct =
    allFleet.length > 0
      ? (allFleet.reduce((acc, d) => acc + d.completeness, 0) / allFleet.length) * 100
      : 98;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Operasi Armada Perangkat Keras &amp; Telemetri
          </span>
        }
        title="Armada Perangkat IoT Global"
        description={
          <>
            Pemantauan konektivitas, keandalan transmisi data, dan distribusi pembaruan firmware untuk seluruh unit <em>smart energy meter</em> lintas organisasi IKM.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Manajemen Armada Lintas Tenant.</strong> Tabel ini menggabungkan 6 unit sensor milik <strong>CV Maju Logam Presisi</strong> dengan 6 unit sensor dari organisasi IKM lainnya di dalam platform.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama armada perangkat IoT" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Unit Terpasang"
          value={`${onlineCount} / ${allFleet.length}`}
          unit="online"
          provenance="simulated"
          icon={<Router />}
          footnote="Tersebar pada 5 fasilitas pabrik IKM"
        />
        <KpiCard
          label="Perlu Perhatian Teknis"
          value={`${offlineOrDegraded}`}
          unit="unit sensor"
          provenance="simulated"
          icon={<Siren />}
          footnote="Status offline atau sinyal Wi-Fi/LTE lemah"
        />
        <KpiCard
          label="Kelengkapan Rata-rata"
          value={fmtPct(avgCompletenessPct, 1)}
          unit="7 hari"
          provenance="simulated"
          icon={<DatabaseZap />}
          footnote="Target SLA platform ≥ 95,0% interval diterima"
        />
        <KpiCard
          label="Kepatuhan Firmware v1.4.2"
          value={`${latestFwCount} / ${allFleet.length}`}
          unit="unit terbaru"
          provenance="verified"
          icon={<Cpu />}
          accent
          footnote="Siap pembaruan Over-The-Air (OTA) jarak jauh"
        />
      </section>

      <Suspense fallback={null}>
        <AdminDevicesDimensionsView
          initialDim={initialDim}
          fleet={allFleet}
          pairedDevices={s.pairedDevices}
        />
      </Suspense>
    </>
  );
}
