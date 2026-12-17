import { redirect } from "next/navigation";
import { getStudioContext } from "@/lib/auth";

export default async function Home() {
  const ctx = await getStudioContext();
  redirect(ctx ? "/dashboard" : "/login");
}
