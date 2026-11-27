"use client";

import { useActionState, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import type { AuditLog, PlatformUser, Role } from "@/lib/domain/types";
import { inviteUser, setUserStatus } from "@/app/actions/platform";
import type { FormState } from "@/app/actions/auth";
import { cn, fmtDateTime, fmtRelative } from "@/lib/utils";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { DataTable, type Column } from "@/components/data/data-table";

export type AdminUsersDimensionKey =
  | "directory"
  | "invite"
  | "roles"
  | "sessions";

const DIMENSIONS: {
  key: AdminUsersDimensionKey;
  label: string;
  shortDesc: string;
  icon: typeof Users;
}[] = [
  {
    key: "directory",
    label: "Direktori Akun & Organisasi",
    shortDesc: "Kelola akun pemilik IKM, analis bank & status aktif/tangguhkan",
    icon: Users,
  },
  {
    key: "invite",
    label: "Undang Pengguna & Mitra Baru",
    shortDesc: "Kirim undangan akun IKM manufaktur atau analis bank mitra",
    icon: UserPlus,
  },
  {
    key: "roles",
    label: "Matriks Hak Akses (RBAC)",
    shortDesc: "Pemisahan wewenang antara IKM, Bank Mitra, dan Admin",
    icon: ShieldCheck,
  },
  {
    key: "sessions",
    label: "Monitoring Aktivitas & Sesi",
    shortDesc: "Riwayat login, aktivitas pengguna & audit manajemen akun",
    icon: Lock,
  },
];

const initialFormState: FormState = { ok: false };

export function AdminUsersDimensionsView({
  initialDim,
  users,
  currentAdminId,
  auditLogs,
}: {
  initialDim: AdminUsersDimensionKey;
  users: PlatformUser[];
  currentAdminId: string;
  auditLogs: AuditLog[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlDim = searchParams.get("dim") as AdminUsersDimensionKey | null;
  const [activeDim, setActiveDim] = useState<AdminUsersDimensionKey>(
    urlDim || initialDim,
  );
  const [prevUrlDim, setPrevUrlDim] = useState<AdminUsersDimensionKey | null>(
    urlDim,
  );
  if (urlDim !== prevUrlDim) {
    setPrevUrlDim(urlDim);
    if (
      urlDim &&
      (urlDim === "directory" ||
        urlDim === "invite" ||
        urlDim === "roles" ||
        urlDim === "sessions")
    ) {
      setActiveDim(urlDim);
    }
  }

  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [isPending, startTransition] = useTransition();

  // Invite form state
  const [inviteState, inviteAction, invitePending] = useActionState(
    inviteUser,
    initialFormState,
  );
  const [nameInput, setNameInput] = useState("Budi Prakoso");
  const [emailInput, setEmailInput] = useState("budi@logammulia.demo");
  const [roleInput, setRoleInput] = useState<Role>("ikm");
  const [orgInput, setOrgInput] = useState("PT Logam Mulia Sejahtera");

  function selectDimension(dim: AdminUsersDimensionKey) {
    setActiveDim(dim);
    const params = new URLSearchParams(searchParams.toString());
    if (dim === "directory") params.delete("dim");
    else params.set("dim", dim);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filteredUsers = users.filter((u) =>
    roleFilter === "all" ? true : u.role === roleFilter,
  );

  const userColumns: Column<PlatformUser>[] = [
    {
      key: "name",
      header: "Nama & Email",
      render: (u) => (
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink">
            <span>{u.name}</span>
            {u.id === currentAdminId && <Badge tone="brand">Anda</Badge>}
          </div>
          <div className="text-xs text-ink-muted">{u.email}</div>
        </div>
      ),
    },
    {
      key: "organization",
      header: "Organisasi",
      render: (u) => <span className="text-xs font-medium text-ink">{u.organization}</span>,
    },
    {
      key: "role",
      header: "Peran",
      render: (u) => (
        <Badge
          tone={
            u.role === "admin"
              ? "navy"
              : u.role === "bank"
                ? "info"
                : "brand"
          }
        >
          {u.role.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <Badge
          tone={
            u.status === "active"
              ? "success"
              : u.status === "invited"
                ? "warning"
                : "danger"
          }
        >
          {u.status === "active"
            ? "Aktif"
            : u.status === "invited"
              ? "Diundang"
              : "Ditangguhkan"}
        </Badge>
      ),
    },
    {
      key: "lastActive",
      header: "Aktivitas Terakhir",
      render: (u) => (
        <span className="text-xs text-ink-muted">{fmtRelative(u.lastActive)}</span>
      ),
    },
    {
      key: "action",
      header: "Tindakan",
      align: "right",
      render: (u) =>
        u.id === currentAdminId ? (
          <span className="text-xs text-ink-subtle">Akun sendiri</span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                await setUserStatus(
                  u.id,
                  u.status === "suspended" ? "active" : "suspended",
                );
              })
            }
          >
            {u.status === "suspended" ? (
              <>
                <UserCheck className="size-3.5 text-emerald-600" aria-hidden />
                Aktifkan
              </>
            ) : (
              <>
                <UserX className="size-3.5 text-danger" aria-hidden />
                Tangguhkan
              </>
            )}
          </Button>
        ),
    },
  ];

  const auditColumns: Column<AuditLog>[] = [
    {
      key: "at",
      header: "Waktu (WIB)",
      render: (l) => (
        <span className="font-mono text-xs text-ink-muted">{fmtDateTime(l.at)}</span>
      ),
    },
    {
      key: "actor",
      header: "Aktor",
      render: (l) => <span className="font-semibold text-ink">{l.actor}</span>,
    },
    {
      key: "action",
      header: "Aktivitas Akun",
      render: (l) => <span className="text-ink">{l.action}</span>,
    },
    {
      key: "target",
      header: "Target",
      render: (l) => (
        <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-ink">
          {l.target}
        </code>
      ),
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Multi-Dimensional Selector Bar */}
      <section aria-label="Dimensi manajemen pengguna dan hak akses">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">Multi-Dimensi Pengguna &amp; RBAC</Badge>
            <span className="text-xs text-ink-muted">
              Pilih dimensi untuk mengelola direktori pengguna, mengundang akun baru, meninjau matriks RBAC, atau memeriksa log sesi:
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
      {/* DIMENSION 1: DIREKTORI AKUN & ORGANISASI                         */}
      {/* ================================================================ */}
      {activeDim === "directory" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-xs">
              {(
                [
                  { k: "all", l: `Semua (${users.length})` },
                  {
                    k: "ikm",
                    l: `IKM (${users.filter((u) => u.role === "ikm").length})`,
                  },
                  {
                    k: "bank",
                    l: `Bank Mitra (${users.filter((u) => u.role === "bank").length})`,
                  },
                  {
                    k: "admin",
                    l: `Admin (${users.filter((u) => u.role === "admin").length})`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => setRoleFilter(t.k)}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    roleFilter === t.k
                      ? "bg-surface-raised text-ink shadow-2xs"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {t.l}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => selectDimension("invite")}
            >
              <UserPlus className="size-4" aria-hidden />
              Undang Pengguna Baru
            </Button>
          </div>

          <Card>
            <CardHeader
              title="Direktori Pengguna Platform EcoSME"
              subtitle="Kelola status akses pengguna lintas organisasi IKM dan lembaga keuangan mitra"
            />
            <CardBody className="p-0">
              <DataTable
                rows={filteredUsers}
                columns={userColumns}
                getRowId={(u) => u.id}
                caption="Tabel direktori pengguna platform EcoSME"
              />
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 2: UNDANG PENGGUNA & MITRA BARU                        */}
      {/* ================================================================ */}
      {activeDim === "invite" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader
              title="Formulir Undangan Akun Baru"
              subtitle="Tambahkan pengguna baru untuk organisasi IKM, Bank Mitra, atau tim internal Admin"
              icon={<UserPlus className="size-4" />}
            />
            <CardBody>
              <form action={inviteAction} className="space-y-4">
                <Field
                  label="Nama Lengkap"
                  htmlFor="inv-name"
                  error={inviteState.fieldErrors?.name}
                >
                  <Input
                    id="inv-name"
                    name="name"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    required
                  />
                </Field>

                <Field
                  label="Alamat Email"
                  htmlFor="inv-email"
                  error={inviteState.fieldErrors?.email}
                >
                  <Input
                    id="inv-email"
                    name="email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    required
                  />
                </Field>

                <Field
                  label="Peran Akses (Role)"
                  htmlFor="inv-role"
                  error={inviteState.fieldErrors?.role}
                >
                  <Select
                    id="inv-role"
                    name="role"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value as Role)}
                  >
                    <option value="ikm">IKM Manufaktur (Pemilik / Teknisi)</option>
                    <option value="bank">Bank Mitra (Analis Kredit Hijau)</option>
                    <option value="admin">Admin Platform EcoSME</option>
                  </Select>
                </Field>

                <Field
                  label="Nama Organisasi / Perusahaan"
                  htmlFor="inv-org"
                  error={inviteState.fieldErrors?.organization}
                >
                  <Input
                    id="inv-org"
                    name="organization"
                    value={orgInput}
                    onChange={(e) => setOrgInput(e.target.value)}
                    required
                  />
                </Field>

                {inviteState.message && (
                  <Callout tone={inviteState.ok ? "brand" : "danger"}>
                    {inviteState.message}
                  </Callout>
                )}

                <Button type="submit" variant="primary" className="w-full" disabled={invitePending}>
                  <UserPlus className="size-4" aria-hidden />
                  {invitePending ? "Mencatat Undangan…" : "Kirim Undangan Pengguna"}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader
              title="Akun Baru & Undangan Terkini"
              subtitle="Daftar pengguna yang baru diundang ke dalam platform"
            />
            <CardBody className="divide-y divide-border-subtle text-xs">
              {users.slice(-4).reverse().map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="font-semibold text-ink">{u.name}</div>
                    <div className="text-ink-muted">
                      {u.email} · {u.organization}
                    </div>
                  </div>
                  <Badge tone={u.status === "invited" ? "warning" : "success"}>
                    {u.status === "invited" ? "Menunggu Aktivasi" : "Aktif"}
                  </Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 3: MATRIKS HAK AKSES (RBAC)                            */}
      {/* ================================================================ */}
      {activeDim === "roles" && (
        <Card>
          <CardHeader
            title="Matriks Kontrol Akses Berbasis Peran (Role-Based Access Control)"
            subtitle="Isolasi hak akses demi menjaga kerahasiaan data operasional IKM dan independensi penilaian kredit"
          />
          <CardBody>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-muted text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Kapabilitas &amp; Modul</th>
                    <th className="px-4 py-3 text-center">Pemilik IKM</th>
                    <th className="px-4 py-3 text-center">Analis Bank Mitra</th>
                    <th className="px-4 py-3 text-center">Admin Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {[
                    {
                      cap: "Monitoring energi per jam & profil mesin internal",
                      ikm: "Akses Penuh",
                      bank: "Hanya jika diizinkan (Consent)",
                      admin: "Agregat Kualitas Data",
                    },
                    {
                      cap: "Memberikan / mencabut persetujuan berbagi data (Consent)",
                      ikm: "Wewenang Eksklusif",
                      bank: "Hanya Baca Status",
                      admin: "Audit Log",
                    },
                    {
                      cap: "Mengubah status keputusan pengajuan kredit hijau",
                      ikm: "Hanya Baca Status",
                      bank: "Wewenang Eksklusif",
                      admin: "Audit Log",
                    },
                    {
                      cap: "Mengatur bobot metodologi EcoSME Green Score",
                      ikm: "Hanya Baca Metodologi",
                      bank: "Hanya Baca Metodologi",
                      admin: "Wewenang Eksklusif",
                    },
                  ].map((row) => (
                    <tr key={row.cap}>
                      <td className="px-4 py-3 font-medium text-ink">{row.cap}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone="brand">{row.ikm}</Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone="info">{row.bank}</Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone="neutral">{row.admin}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {/* ================================================================ */}
      {/* DIMENSION 4: MONITORING AKTIVITAS & SESI                         */}
      {/* ================================================================ */}
      {activeDim === "sessions" && (
        <Card>
          <CardHeader
            title="Log Audit Manajemen Pengguna & Sesi Login"
            subtitle="Mencatat setiap aktivitas login, pendaftaran akun baru, undangan, dan penangguhan akses"
            actions={<Badge tone="brand">{auditLogs.length} Log Tercatat</Badge>}
          />
          <CardBody className="p-0">
            <DataTable
              rows={auditLogs}
              columns={auditColumns}
              getRowId={(l) => l.id}
              caption="Tabel log audit sesi dan manajemen pengguna"
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
