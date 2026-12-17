import AppShell from "@/components/AppShell";
import { requireStudio } from "@/lib/auth";
import { planFor } from "@/lib/plans";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { studio, user } = await requireStudio();
  const plan = planFor(studio.plan);
  return (
    <AppShell studioName={studio.name} planLabel={plan.label} userName={user.email}>
      {children}
    </AppShell>
  );
}
