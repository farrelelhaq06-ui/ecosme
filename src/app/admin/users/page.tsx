import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Building2,
  Landmark,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { store } from "@/lib/store/platform-store";
import { PageHeader } from "@/components/layout/page-header";
import { KpiCard } from "@/components/data/kpi-card";
import { Callout } from "@/components/ui/feedback";
import { MascotAvatar } from "@/components/brand/logo";
import {
  AdminUsersDimensionsView,
  type AdminUsersDimensionKey,
} from "@/app/admin/users/admin-users-dimensions";

export const metadata: Metadata = { title: "Manajemen Pengguna" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("admin");
  const sp = await searchParams;
  const s = store();

  const initialDim: AdminUsersDimensionKey =
    sp.dim === "invite" || sp.dim === "roles" || sp.dim === "sessions"
      ? sp.dim
      : "directory";

  const activeCount = s.users.filter((u) => u.status === "active").length;
  const ikmUsersCount = s.users.filter((u) => u.role === "ikm").length;
  const bankUsersCount = s.users.filter((u) => u.role === "bank").length;
  const orgCount = new Set(s.users.map((u) => u.organization)).size;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ShieldCheck className="size-3.5" aria-hidden />
            {session.org} · Tata Kelola Identitas &amp; Hak Akses (RBAC)
          </span>
        }
        title="Manajemen Pengguna & Organisasi"
        description={
          <>
            Kelola akun pemilik IKM manufaktur, analis lembaga keuangan mitra, dan administrator platform beserta matriks kontrol akses berbasis peran.
          </>
        }
      />

      <Callout
        tone="info"
        icon={<MascotAvatar size={26} className="ring-1 ring-blue-300" />}
        className="mb-6"
      >
        <strong>Manajemen Akses Interaktif.</strong> Anda dapat mengundang pengguna baru atau menangguhkan/mengaktifkan akun yang sudah ada; setiap tindakan langsung dicatat pada Log Audit.
      </Callout>

      {/* 4 Core KPI Cards */}
      <section aria-label="KPI utama manajemen pengguna" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Pengguna Terdaftar"
          value={`${s.users.length}`}
          unit="akun"
          provenance="simulated"
          icon={<Users />}
          footnote={`${activeCount} akun berstatus aktif`}
        />
        <KpiCard
          label="Akun Pelaku IKM"
          value={`${ikmUsersCount}`}
          unit="pengguna"
          provenance="simulated"
          icon={<Building2 />}
          footnote="Pemilik usaha & penanggung jawab energi pabrik"
        />
        <KpiCard
          label="Analis Bank Mitra"
          value={`${bankUsersCount}`}
          unit="analis"
          provenance="simulated"
          icon={<Landmark />}
          footnote="Divisi kredit hijau & risiko komersial"
        />
        <KpiCard
          label="Cakupan Organisasi"
          value={`${orgCount}`}
          unit="entitas"
          provenance="verified"
          icon={<UserCheck />}
          accent
          footnote="Isolasi data multi-tenant berbasis izin consent"
        />
      </section>

      <Suspense fallback={null}>
        <AdminUsersDimensionsView
          initialDim={initialDim}
          users={s.users}
          currentAdminId={session.sub}
          auditLogs={s.audit}
        />
      </Suspense>
    </>
  );
}
