"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Cpu,
  Gauge,
  RefreshCw,
  Router,
  Wrench,
} from "lucide-react";
import type { FleetDevice, PairedDevice } from "@/lib/store/platform-store";
import { cn, fmtPct, fmtRelative } from "@/lib/utils";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, ProvenanceBadge } from "@/components/ui/badge";
import { Callout, Progress, StatusDot } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { DonutChart } from "@/components/charts/donut-chart";
import { HorizontalBarChart } from "@/components/charts/horizontal-bar-chart";
import { VIZ } from "@/components/charts/format";
import { DataTable, type Column } from "@/components/data/data-table";

export type AdminDevicesDimensionKey =
  | "fleet"
  | "firmware"
  | "reliability"
  | "provisioning";

const DIMENSIONS: {
  key: AdminDevicesDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof Router;
}[] = [
  {
    key: "fleet",
    label: "Status Armada Lintas IKM",
    shortDesc: "Pemantauan seluruh unit smart meter di semua pabrik IKM",
    icon: Router,
  },
  {
    key: "firmware",
    label: "Manajemen Firmware & OTA",
    shortDesc: "Distribusi versi firmware & pemicu pembaruan Over-The-Air",
    icon: Cpu,
  },
  {
    key: "reliability",
    label: "Peringkat Keandalan & Uptime",
    shortDesc: "Perbandingan kelengkapan paket data per unit & organisasi",
    icon: Gauge,
  },
  {
    key: "provisioning",
    label: "Registrasi & Kalibrasi Batch",
    shortDesc: "Standar akurasi CT Kelas 0.5S & antrean pairing perangkat baru",
    icon: Wrench,
  },
];

export function AdminDevicesDimensionsView({
  initialDim,
  fleet,
  pairedDevices,
}: {
  initialDim: AdminDevicesDimensionKey;
  fleet: FleetDevice[];
  pairedDevices: PairedDevice[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminDevicesDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminDevicesDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminDevicesDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "fleet" ||
        urlDim === "firmware" ||
        urlDim === "reliability" ||
        urlDim === "provisioning")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [statusFilter, setStatusFilter] = useState<
    "all" | "online" | "degraded" | "offline"
  >("all");
  const [otaMessage, setOtaMessage] = useState<string | null>(null);

  function selectDimension(dim: AdminDevicesDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "fleet") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filteredFleet = fleet.filter((d) =>
    statusFilter === "all" ? true : d.status === statusFilter,
  );

  const fwCounts = new Map<string, number>();
  for (const d of fleet) {
    fwCounts.set(d.firmware, (fwCounts.get(d.firmware) ?? 0) + 1);
  }
  const fwSlices = Array.from(fwCounts.entries()).map(([fw, count], i) => ({
    name: `Firmware v${fw}`,
    value: count,
    color: [VIZ.green, VIZ.amber, VIZ.red][i % 3],
  }));

  const fleetColumns: Column<FleetDevice>[] = [
    {
      key: "id",
      header: "ID Perangkat",
      render: (d) => (
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-ink">
          <StatusDot status={d.status} />
          <span>{d.id}</span>
        </div>
      ),
    },
    {
      key: "organization",
      header: "Organisasi IKM",
      render: (d) => <span className="font-semibold text-ink">{d.organization}</span>,
    },
    {
      key: "machine",
      header: "Mesin / Panel",
      render: (d) => <span className="text-xs text-ink">{d.machine}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (d) => (
        <Badge
          tone={
            d.status === "online"
              ? "success"
              : d.status === "degraded"
                ? "warning"
                : "danger"
          }
        >
          {d.status === "online"
            ? "Online"
            : d.status === "degraded"
              ? "Sinyal Lemah"
              : "Offline"}
        </Badge>
      ),
    },
    {
      key: "completeness",
      header: "Kelengkapan 7H",
      align: "right",
      sortValue: (d) => d.completeness,
      render: (d) => (
        <span className="font-mono text-xs font-semibold text-ink">
          {fmtPct(d.completeness * 100, 1)}
        </span>
      ),
    },
    {
      key: "firmware",
      header: "Firmware",
      render: (d) => (
        <Badge tone={d.firmware === "1.4.2" ? "brand" : "warning"}>
          v{d.firmware}
        </Badge>
      ),
    },
    {
      key: "lastSeen",
      header: "Heartbeat Terakhir",
      render: (d) => (
        <span className="text-xs text-ink-muted">{fmtRelative(d.lastSeen)}</span>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi manajemen armada perangkat IoT">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Armada IoT Global</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk memantau status seluruh sensor, manajemen OTA firmware, peringkat keandalan, atau kalibrasi batch:
            </span>
          </div>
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
      {/* DIMENSION 1: STATUS ARMADA LINTAS IKM                            */}
      {/* ================================================================ */}
      {activeDim === "fleet" && (
        <div className="space-y-4">
          <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs">
            {(
              [
                { k: "all", l: `Semua Unit (${fleet.length})` },
                {
                  k: "online",
                  l: `Online (${fleet.filter((d) => d.status === "online").length})`,
                },
                {
                  k: "degraded",
                  l: `Sinyal Lemah (${fleet.filter((d) => d.status === "degraded").length})`,
                },
                {
                  k: "offline",
                  l: `Offline (${fleet.filter((d) => d.status === "offline").length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setStatusFilter(t.k)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  statusFilter === t.k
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
              title="Inventaris Armada Smart Meter Lintas Organisasi IKM"
              subtitle="Pemantauan terpusat kondisi perangkat keras dan penerimaan paket data"
            />
            <CardBody className="p-0">
              <DataTable
                rows={filteredFleet}
                columns={fleetColumns}
                getRowId={(d) => d.id}
                caption="Tabel armada sensor IoT lintas organisasi IKM"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: MANAJEMEN FIRMWARE & OTA                            */}
      {/* ================================================================ */}
      {activeDim === "firmware" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="Distribusi Versi Firmware Armada"
              subtitle="Rilis stabil terbaru: v1.4.2"
            />
            <CardBody>
              <DonutChart
                data={fwSlices}
                unit="count"
                centerLabel="Total Unit"
                centerValue={`${fleet.length}`}
                height={230}
                ariaLabel="Proporsi versi firmware perangkat IoT"
              />
            </CardBody>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Pusat Pembaruan Firmware Over-The-Air (OTA)"
              subtitle="Kirim paket pembaruan firmware v1.4.2 ke perangkat yang masih menggunakan versi lama"
              actions={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setOtaMessage(
                      `Jadwal OTA v1.4.2 berhasil dikirim ke ${fleet.filter((d) => d.firmware !== "1.4.2").length} perangkat. Pembaruan akan dieksekusi otomatis saat perangkat online.`,
                    )
                  }
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Jadwalkan Broadcast OTA v1.4.2
                </Button>
              }
            />
            <CardBody className="space-y-4 text-xs">
              {otaMessage && (
                <Callout tone="brand" icon={<CheckCircle2 />}>
                  {otaMessage}
                </Callout>
              )}

              <div className="divide-y divide-border-subtle rounded-xl border border-border">
                {fleet.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div>
                      <span className="font-mono font-bold text-ink">{d.id}</span>{" "}
                      <span className="font-medium text-ink">· {d.organization}</span>{" "}
                      <span className="text-ink-muted">({d.machine})</span>
                    </div>
                    <Badge tone={d.firmware === "1.4.2" ? "success" : "warning"}>
                      v{d.firmware} {d.firmware === "1.4.2" ? "· Terbaru" : "· Perlu Update"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: PERINGKAT KEANDALAN & UPTIME                        */}
      {/* ================================================================ */}
      {activeDim === "reliability" && (
        <Card>
          <CardHeader
            title="Peringkat Kelengkapan Paket Data 7 Hari per Perangkat (%)"
            subtitle="Digunakan untuk mengevaluasi SLA perangkat keras sebelum periode M&V ditutup"
            actions={<ProvenanceBadge kind="simulated" />}
          />
          <CardBody>
            <HorizontalBarChart
              data={[...fleet]
                .sort((a, b) => b.completeness - a.completeness)
                .map((d) => ({
                  name: `${d.id} (${d.organization})`,
                  value: Math.round(d.completeness * 1000) / 10,
                  color:
                    d.completeness >= 0.95
                      ? VIZ.green
                      : d.completeness >= 0.85
                        ? VIZ.amber
                        : VIZ.red,
                  note: d.machine,
                }))}
              unit="pct"
              height={320}
              ariaLabel="Peringkat kelengkapan paket data perangkat IoT"
            />
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: REGISTRASI & KALIBRASI BATCH                        */}
      {/* ================================================================ */}
      {activeDim === "provisioning" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Spesifikasi Standar Perangkat Keras EcoSME"
              subtitle="Standarisasi sensor untuk menjamin akurasi data M&V lintas IKM"
            />
            <CardBody className="space-y-3 text-xs">
              {[
                {
                  model: "EcoSME Meter 3P-CT100",
                  spec: "3-Fasa, Split-Core CT hingga 100A, Kelas Akurasi IEC 62053-22 Kelas 0.5S",
                  pct: 100,
                },
                {
                  model: "EcoSME Meter 3P-CT250",
                  spec: "3-Fasa, Split-Core CT hingga 250A untuk panel utama & oven industri",
                  pct: 100,
                },
              ].map((hw) => (
                <div
                  key={hw.model}
                  className="rounded-xl border border-border bg-surface-muted/40 p-3.5"
                >
                  <div className="flex items-center justify-between font-semibold text-ink">
                    <span>{hw.model}</span>
                    <Badge tone="success">Terkalibrasi Pabrik</Badge>
                  </div>
                  <p className="mt-1 text-ink-muted">{hw.spec}</p>
                  <div className="mt-2">
                    <Progress value={hw.pct} tone="brand" label={hw.model} />
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Antrean Pairing Perangkat Baru Lintas Tenant"
              subtitle="Perangkat yang baru didaftarkan oleh pemilik IKM dan menunggu paket pertama"
              actions={<Badge tone="brand">{pairedDevices.length} Antrean</Badge>}
            />
            <CardBody className="text-xs">
              {pairedDevices.length === 0 ? (
                <p className="rounded-xl border border-border bg-surface-muted/40 p-4 text-ink-muted">
                  Saat ini tidak ada perangkat dalam antrean <em>pending pairing</em>. Pendaftaran baru dari Portal IKM akan langsung muncul di sini.
                </p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {pairedDevices.map((pd) => (
                    <div key={pd.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="font-mono font-bold text-ink">{pd.serial}</div>
                      <div className="text-ink-muted">
                        Mesin: {pd.machineName} ({pd.ratedPowerKw} kW) ·{" "}
                        {fmtRelative(pd.pairedAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
