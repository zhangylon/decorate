import { PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  adapter: PrismaMariaDb | undefined;
  /** Bump when Prisma schema fields/models change so stale HMR caches are dropped. */
  prismaSchemaVersion: number | undefined;
};

/** Increment when adding/removing Prisma models or fields (e.g. BudgetCategory.parentId). */
const PRISMA_SCHEMA_VERSION = 6;

const REQUIRED_MODELS = [
  "projectPhase",
  "inspection",
  "constructionLog",
  "drawing",
  "room",
] as const;

function isStalePrismaClient(client: PrismaClient) {
  if (REQUIRED_MODELS.some((model) => !(model in client))) return true;
  if (globalForPrisma.prismaSchemaVersion !== PRISMA_SCHEMA_VERSION) return true;
  return false;
}

function getDatabaseConfig() {
  const url = process.env.DATABASE_URL;
  if (url?.startsWith("mysql://")) {
    const parsed = new URL(url);
    return {
      host: parsed.hostname || "localhost",
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username || "root"),
      password: decodeURIComponent(parsed.password || ""),
      database: parsed.pathname.replace(/^\//, "") || "decorate",
    };
  }

  return {
    host: process.env.DATABASE_HOST ?? "localhost",
    port: Number(process.env.DATABASE_PORT ?? 3306),
    user: process.env.DATABASE_USER ?? "root",
    password: process.env.DATABASE_PASSWORD ?? "",
    database: process.env.DATABASE_NAME ?? "decorate",
  };
}

function createPrismaClient() {
  const config = getDatabaseConfig();
  if (!config.database) {
    throw new Error("DATABASE_NAME or DATABASE_URL is not set");
  }

  const adapter =
    globalForPrisma.adapter ??
    new PrismaMariaDb({
      ...config,
      connectionLimit: 5,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.adapter = adapter;
  }

  return new PrismaClient({ adapter });
}

function getPrismaClient() {
  if (
    globalForPrisma.prisma &&
    !isStalePrismaClient(globalForPrisma.prisma)
  ) {
    return globalForPrisma.prisma;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaSchemaVersion = PRISMA_SCHEMA_VERSION;
  }
  return client;
}

export const prisma = getPrismaClient();
