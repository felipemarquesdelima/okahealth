import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(clientDir, "..");

export default defineConfig(({ mode }) => {
  const env = {
    ...loadEnv(mode, projectRoot, ""),
    ...loadEnv(mode, clientDir, ""),
    ...process.env,
  };
  const backendTarget =
    env.VITE_PROXY_TARGET ||
    env.BACKEND_URL ||
    `http://localhost:${env.PORT || 3001}`;

  return {
    plugins: [react()],
    server: {
      port: Number(env.VITE_PORT || 5173),
      allowedHosts: true,
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
        },
        "/uploads": {
          target: backendTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
