import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import AccessStatusScreen from "@/components/AccessStatusScreen";
import { ACCESS_MESSAGES, type AccessStatus } from "@/lib/access";
import { getSessionUser, getStudioContext } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { planFor } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (user.accessStatus !== "approved") {
    const status = (user.accessStatus in ACCESS_MESSAGES ? user.accessStatus : "pending") as AccessStatus;
    const message = ACCESS_MESSAGES[status];
    return (
      <AccessStatusScreen
        status={status}
        title={message.title}
        body={message.body}
        email={user.email}
      />
    );
  }

  const ctx = await getStudioContext();
  if (!ctx) {
    if (user.role === "super_admin") redirect("/admin");
    return (
      <AccessStatusScreen
        status="pending"
        title="Sua conta está sendo configurada."
        body="Fale com o administrador do InkFlow para concluir a configuração do seu estúdio."
        email={user.email}
      />
    );
  }

  const plan = planFor(ctx.studio.plan);
  return (
    <AppShell
      studioName={ctx.studio.name}
      planLabel={isDemoEmail(user.email) ? "Demonstração" : plan.label}
      userName={user.email}
      isAdmin={user.role === "super_admin"}
    >
      {children}
    </AppShell>
  );
}
