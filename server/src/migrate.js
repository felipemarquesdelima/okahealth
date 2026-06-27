import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./db.js";

const migrationsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "migrations",
);

db.exec(
  "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
);
const applied = new Set(
  db
    .prepare("SELECT name FROM schema_migrations")
    .all()
    .map((row) => row.name),
);
const files = fs
  .readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();
const apply = db.transaction((name, sql) => {
  db.exec(sql);
  db.prepare("INSERT INTO schema_migrations(name) VALUES (?)").run(name);
});

for (const file of files) {
  if (applied.has(file)) continue;
  apply(file, fs.readFileSync(path.join(migrationsDir, file), "utf8"));
  console.log(`Migration aplicada: ${file}`);
}

console.log("Banco de dados atualizado.");
