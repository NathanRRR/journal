import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';

// Prisma 7 has no built-in query engine: the client talks to MariaDB through
// the `mariadb` driver via this adapter. DATABASE_URL keeps its
// mysql://user:pass@host:port/db form (also read by prisma.config.ts).
export function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set');
  }
  // The mariadb driver only accepts the mariadb:// scheme.
  const adapter = new PrismaMariaDb(url.replace(/^mysql:\/\//, 'mariadb://'));
  return new PrismaClient({ adapter, log: ['error', 'warn'] });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// Created on first use, so that DATABASE_URL can be set (dotenv, tests)
// after this module is imported.
function getPrisma(): PrismaClient {
  globalForPrisma.prisma ??= createPrismaClient();
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
