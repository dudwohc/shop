import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const DEFAULT_DATABASE_PATH = path.join(projectRoot, "data", "shop.db");

export function createDatabase(databasePath = DEFAULT_DATABASE_PATH) {
  const resolvedPath = databasePath === ":memory:" ? databasePath : path.resolve(databasePath);

  if (resolvedPath !== ":memory:") {
    mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const database = new DatabaseSync(resolvedPath);
  try {
    database.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        marketing_consent INTEGER NOT NULL DEFAULT 0
          CHECK (marketing_consent IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
