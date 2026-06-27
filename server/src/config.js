import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const resolveFromServer = (value, fallback) =>
  path.resolve(serverDir, value || fallback);

export const config = {
  env: process.env.NODE_ENV || "development",
  isProduction: (process.env.NODE_ENV || "development") === "production",
  port: Number(process.env.PORT || 3001),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET || "",
  databasePath: resolveFromServer(
    process.env.DATABASE_PATH,
    "./data/okamed-academy.db",
  ),
  uploadDir: resolveFromServer(process.env.UPLOAD_DIR, "./uploads"),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 20) * 1024 * 1024,
  paymentProvider: process.env.PAYMENT_PROVIDER || "",
  storageProvider: process.env.STORAGE_PROVIDER || "local",
};

if (
  config.isProduction &&
  (config.jwtSecret.length < 32 ||
    /change-this|development|local-secret/i.test(config.jwtSecret))
) {
  throw new Error(
    "JWT_SECRET deve possuir ao menos 32 caracteres em produção.",
  );
}
