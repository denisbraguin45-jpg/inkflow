import AdminShell from "@/components/admin/AdminShell";
import { requireSuperAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperAdmin();
  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>;
}
