import { PrismaClient } from "@prisma/client";

// PrismaClient シングルトン（component-backend §2）。
// Next.js の開発時 HMR で PrismaClient が量産され接続が枯渇するのを防ぐため、
// グローバルに 1 インスタンスを保持する。
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
