import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

/** Só aceita caminhos internos da área do estúdio. */
function safeNext(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !raw.startsWith("/app") || raw.startsWith("//")) return null;
  return raw;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const user = await getSessionUser();
  if (user) {
    redirect(
      next ?? (user.role === "super_admin" && user.accessStatus === "approved" ? "/admin" : "/app"),
    );
  }
  return <LoginForm nextPath={next} />;
}
