import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as { inkflowPrisma?: PrismaClient };

export const prisma = globalForPrisma.inkflowPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.inkflowPrisma = prisma;
