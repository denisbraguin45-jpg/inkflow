import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import type { PriceSettingsRow } from "./pricing";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "inkflow-local-dev-secret-change-me");
export const SESSION_COOKIE = "inkflow_session";
const SESSION_DAYS = 30;

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret);
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await createSessionToken(userId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;
    return await prisma.user.findUnique({ where: { id: payload.sub } });
  } catch {
    return null;
  }
}

export interface StudioContext {
  user: {
    id: string;
    email: string;
    name: string | null;
    phone: string;
    role: string;
    accessStatus: string;
  };
  membership: { id: string; role: string; studioId: string };
  studio: {
    id: string;
    name: string;
    whatsapp: string;
    plan: string;
    status: string;
    createdAt: Date;
    priceSettings: (PriceSettingsRow & { id: string; studioId: string }) | null;
  };
}

/**
 * Contexto do estúdio só para usuário autenticado E aprovado.
 * Suspensos, rejeitados e pendentes perdem o acesso na hora em toda API.
 */
export async function getStudioContext(): Promise<StudioContext | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.accessStatus !== "approved") return null;
  const membership = await prisma.studioMember.findFirst({
    where: { userId: user.id },
    include: { studio: { include: { priceSettings: true } } },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) return null;
  if (membership.studio.status !== "active") return null;
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      accessStatus: user.accessStatus,
    },
    membership: { id: membership.id, role: membership.role, studioId: membership.studioId },
    studio: membership.studio,
  };
}

export async function requireStudio(): Promise<StudioContext> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.accessStatus !== "approved") redirect("/app");
  const ctx = await getStudioContext();
  if (!ctx) {
    if (user.role === "super_admin") redirect("/admin");
    redirect("/app");
  }
  return ctx;
}

/** Sessão de administrador master (papel super_admin aprovado). */
export async function getAdminSession() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "super_admin" || user.accessStatus !== "approved") return null;
  return user;
}

export async function requireSuperAdmin() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "super_admin" || user.accessStatus !== "approved") redirect("/app");
  return user;
}
