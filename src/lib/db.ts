import { Pool } from 'pg';

const globalForDb = globalThis as unknown as { comicspellPool?: Pool };

// Created on first use, so a build without DATABASE_URL still succeeds, and
// shared by every route, so the app doesn't open one pool per file.
function getPool(): Pool {
  if (!globalForDb.comicspellPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. See .env.example.');
    }
    const { hostname } = new URL(connectionString);
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    globalForDb.comicspellPool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: true },
    });
  }
  return globalForDb.comicspellPool;
}

export function query(text: string, params?: unknown[]) {
  return getPool().query(text, params);
}
