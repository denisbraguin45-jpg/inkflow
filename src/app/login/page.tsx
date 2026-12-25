import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect(user.role === "super_admin" && user.accessStatus === "approved" ? "/admin" : "/app");
  }
  return <LoginForm />;
}
