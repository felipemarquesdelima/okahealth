import fs from "node:fs";
import { config } from "./config.js";

if (config.isProduction) {
  throw new Error("O reset é bloqueado em produção.");
}

try {
  for (const suffix of ["", "-shm", "-wal"]) {
    fs.rmSync(`${config.databasePath}${suffix}`, { force: true });
  }
} catch (error) {
  if (error.code === "EPERM" || error.code === "EBUSY")
    throw new Error(
      "Feche o backend antes de executar o reset do banco de desenvolvimento.",
    );
  throw error;
}
console.log("Banco de desenvolvimento removido. Execute npm run migrate.");
