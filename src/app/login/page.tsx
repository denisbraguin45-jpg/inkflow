import { redirect } from "next/navigation";
import { getStudioContext } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export default async function LoginPage() {
  const ctx = await getStudioContext();
  if (ctx) redirect("/dashboard");
  return <LoginForm />;
}
