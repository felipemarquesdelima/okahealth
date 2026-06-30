import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const projectRoot = path.resolve(serverDir, "..");
dotenv.config({ path: path.join(projectRoot, ".env") });
dotenv.config({ path: path.join(serverDir, ".env"), override: true });

const resolveFromServer = (value, fallback) =>
  path.resolve(serverDir, value || fallback);
const splitOrigins = (value = "") =>
  String(value)
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
const unique = (values) => [...new Set(values.filter(Boolean))];
const port = Number(process.env.PORT || 3001);
const frontendUrl =
  process.env.FRONTEND_URL ||
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173";
const defaultOrigins = [
  frontendUrl,
  process.env.CLIENT_ORIGIN,
  process.env.APP_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`,
];

export const config = {
  env: process.env.NODE_ENV || "development",
  isProduction: (process.env.NODE_ENV || "development") === "production",
  port,
  clientOrigin: frontendUrl,
  frontendUrl,
  allowedOrigins: unique([
    ...defaultOrigins,
    ...splitOrigins(process.env.ALLOWED_ORIGINS),
  ]),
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
