import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** Estados de acesso do usuário. */
export type AccessStatus = "pending" | "approved" | "rejected" | "suspended";

/** Senha: hash scrypt com sal aleatório. Formato `scrypt$sal$chave`. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password.normalize("NFKC"), salt, 64).toString("hex");
  return `scrypt$${salt}$${key}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const expected = Buffer.from(parts[2], "hex");
    const actual = scryptSync(password.normalize("NFKC"), parts[1], expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

/** Retorna uma mensagem de erro ou null se a senha é aceitável. */
export function passwordProblem(password: string): string | null {
  if (typeof password !== "string" || password.length < 8) return "A senha deve ter pelo menos 8 caracteres.";
  if (password.length > 200) return "A senha é muito longa.";
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use pelo menos uma letra e um número na senha.";
  }
  return null;
}

/** Token aleatório de uso único (convites, ativação e redefinição de senha). */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Só o hash do token fica no banco. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

export const ACCESS_MESSAGES: Record<AccessStatus, { title: string; body: string }> = {
  pending: {
    title: "Sua solicitação está aguardando aprovação.",
    body: "Recebemos seu cadastro e ele está em análise. Quando o acesso for aprovado, você receberá um link para criar sua senha.",
  },
  approved: {
    title: "Acesso liberado.",
    body: "Sua conta está autorizada.",
  },
  rejected: {
    title: "Seu acesso não foi liberado.",
    body: "A solicitação de acesso não foi aprovada. Fale com o administrador do InkFlow se tiver dúvidas.",
  },
  suspended: {
    title: "Acesso temporariamente indisponível.",
    body: "Sua conta está suspensa por enquanto. Fale com o administrador do InkFlow para reativar o acesso.",
  },
};

/** Limite simples em memória (por instância) para endpoints sensíveis. */
type Bucket = { count: number; resetAt: number };
const store = globalThis as unknown as { __inkflowLimits?: Map<string, Bucket> };
function buckets(): Map<string, Bucket> {
  if (!store.__inkflowLimits) store.__inkflowLimits = new Map();
  return store.__inkflowLimits;
}

/** Retorna true quando a ação é permitida; registra a tentativa quando permitida. */
export function allowAttempt(scope: string, key: string, max: number, windowMs: number): boolean {
  const map = buckets();
  const id = `${scope}:${key}`;
  const now = Date.now();
  const bucket = map.get(id);
  if (!bucket || bucket.resetAt <= now) {
    map.set(id, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 80);
  return req.headers.get("x-real-ip")?.slice(0, 80) || "local";
}
