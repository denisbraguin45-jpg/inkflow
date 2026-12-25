/**
 * Procedimento de backend para preparar o controle de acesso:
 *  1. Grava a tabela de planos (Free/Trial, Starter, Pro, Studio, Enterprise e Fundador legado).
 *  2. Aprova contas que já existiam antes do controle de acesso (use --approve-existing).
 *  3. Promove o e-mail informado em ADMIN_EMAIL a super_admin e gera um link de uso único
 *     para ele definir a senha (o papel nunca é definido pelo navegador).
 *
 * Uso:
 *   ADMIN_EMAIL="voce@exemplo.com" node scripts/bootstrap-access.mjs --approve-existing
 *   ADMIN_EMAIL="voce@exemplo.com" ADMIN_PASSWORD="SuaSenha123" node scripts/bootstrap-access.mjs
 *   BASE_URL="https://inkflow-chi-jade.vercel.app" ADMIN_EMAIL="..." node scripts/bootstrap-access.mjs
 */
import { createHash, randomBytes, scryptSync } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

for (const file of [".env", ".env.local"]) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

const { PrismaClient } = await import("../src/generated/prisma/index.js");
const prisma = new PrismaClient();

const PLANS = [
  { id: "trial", name: "Free / Trial", priceLabel: "Gratuito", description: "Para conhecer a plataforma: projetos e desenhos com limite reduzido.", limits: { activeProjects: 5, assets: 20, users: 1 }, features: ["Simulador 3D", "Proposta com link"], sortOrder: 1 },
  { id: "starter", name: "Starter", priceLabel: "R$ 49/mês", description: "Para o tatuador autônomo organizar projetos, desenhos e propostas.", limits: { activeProjects: 50, assets: 300, users: 1 }, features: ["Simulador 3D", "Proposta com link", "Biblioteca"], sortOrder: 2 },
  { id: "pro", name: "Pro", priceLabel: "R$ 89/mês", description: "Mais projetos, mais desenhos e até 3 usuários no estúdio.", limits: { activeProjects: 500, assets: 1000, users: 3 }, features: ["Tudo do Starter", "Até 3 usuários"], sortOrder: 3 },
  { id: "studio", name: "Studio", priceLabel: "R$ 199/mês", description: "Para estúdios com equipe: até 5 usuários e biblioteca ampliada.", limits: { activeProjects: 2000, assets: 3000, users: 5 }, features: ["Tudo do Pro", "Até 5 usuários"], sortOrder: 4 },
  { id: "enterprise", name: "Enterprise", priceLabel: "Sob consulta", description: "Limites e recursos sob medida para operações maiores.", limits: { activeProjects: 100000, assets: 100000, users: 100 }, features: ["Limites sob medida", "Suporte dedicado"], sortOrder: 5 },
  { id: "founder", name: "Fundador", priceLabel: "R$ 300 de implantação + R$ 100/mês", description: "Implantação de R$ 300 (configuração e treinamento) + R$ 100 por mês de uso, combinados diretamente com o estúdio.", limits: { activeProjects: 50, assets: 300, users: 1 }, features: ["Simulador 3D", "Proposta com link", "Biblioteca"], sortOrder: 0 },
];

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password.normalize("NFKC"), salt, 64).toString("hex");
  return `scrypt$${salt}$${key}`;
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

const args = process.argv.slice(2);
const approveExisting = args.includes("--approve-existing");
const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || "";
const baseUrl = (process.env.BASE_URL || process.env.APP_URL || "http://127.0.0.1:3001").replace(/\/+$/, "");

async function main() {
  for (const plan of PLANS) {
    await prisma.plan.upsert({
      where: { id: plan.id },
      update: { name: plan.name, description: plan.description, priceLabel: plan.priceLabel, limits: plan.limits, features: plan.features, active: true, sortOrder: plan.sortOrder },
      create: { id: plan.id, name: plan.name, description: plan.description, priceLabel: plan.priceLabel, limits: plan.limits, features: plan.features, active: true, sortOrder: plan.sortOrder },
    });
  }
  console.log(`Planos gravados: ${PLANS.map((p) => p.id).join(", ")}`);

  if (approveExisting) {
    const result = await prisma.user.updateMany({ where: { accessStatus: "pending" }, data: { accessStatus: "approved" } });
    console.log(`Contas existentes aprovadas: ${result.count}`);
    await prisma.user.updateMany({ where: { email: "demo@inkflow.app" }, data: { role: "user", accessStatus: "approved" } });
  }

  if (!adminEmail) {
    console.log("ADMIN_EMAIL não informado: nenhum administrador foi promovido.");
    return;
  }

  const now = new Date();
  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    admin = await prisma.user.create({
      data: { email: adminEmail, name: "Administrador InkFlow", role: "super_admin", accessStatus: "approved", emailVerifiedAt: now },
    });
  } else {
    admin = await prisma.user.update({
      where: { id: admin.id },
      data: { role: "super_admin", accessStatus: "approved" },
    });
  }

  if (adminPassword) {
    await prisma.user.update({ where: { id: admin.id }, data: { passwordHash: hashPassword(adminPassword), emailVerifiedAt: admin.emailVerifiedAt ?? now } });
    console.log(`Senha do administrador definida para ${adminEmail}.`);
    return;
  }

  await prisma.invitation.updateMany({
    where: { email: adminEmail, acceptedAt: null, revokedAt: null },
    data: { revokedAt: now },
  });
  const token = randomBytes(32).toString("base64url");
  await prisma.invitation.create({
    data: {
      email: adminEmail,
      kind: "admin",
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  console.log(`Administrador master: ${adminEmail}`);
  console.log(`Link de uso único (7 dias) para definir a senha:\n${baseUrl}/convite/${token}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
