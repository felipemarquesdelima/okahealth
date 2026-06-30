import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const DEFAULT_TARGET = "http://127.0.0.1:5173";
const NGROK_API_URL = "http://127.0.0.1:4040/api/tunnels";

function readPackageJson(packagePath) {
  try {
    return JSON.parse(fs.readFileSync(packagePath, "utf8"));
  } catch {
    return null;
  }
}

function isMainPackageJson(packageJson) {
  return Boolean(
    packageJson?.workspaces ||
      packageJson?.scripts?.["dev:public"] ||
      packageJson?.scripts?.ngrok,
  );
}

function findProjectRoot(startDir) {
  let dir = startDir;
  let firstPackageDir = "";

  while (true) {
    const packagePath = path.join(dir, "package.json");
    if (fs.existsSync(packagePath)) {
      firstPackageDir ||= dir;
      const packageJson = readPackageJson(packagePath);
      if (isMainPackageJson(packageJson)) return dir;
    }

    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  if (firstPackageDir) return firstPackageDir;
  throw new Error("Nao foi possivel encontrar o package.json principal.");
}

function loadRootEnv(projectRoot) {
  const envPath = path.join(projectRoot, ".env");

  if (!fs.existsSync(envPath)) {
    console.warn(`Aviso: .env nao encontrado na raiz do projeto: ${envPath}`);
    return { envPath, loaded: false };
  }

  const result = dotenv.config({ path: envPath });
  if (result.error) {
    throw new Error(`Nao foi possivel carregar ${envPath}: ${result.error.message}`);
  }

  return { envPath, loaded: true };
}

function readArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith("--")) continue;
    const body = item.slice(2);
    const equals = body.indexOf("=");
    if (equals >= 0) {
      args[body.slice(0, equals)] = body.slice(equals + 1);
      continue;
    }
    const next = argv[index + 1];
    if (next && !next.startsWith("--")) {
      args[body] = next;
      index += 1;
    } else {
      args[body] = true;
    }
  }
  return args;
}

function normalizeTarget(value) {
  const raw = String(value || DEFAULT_TARGET).trim() || DEFAULT_TARGET;

  if (/^\d+$/.test(raw)) {
    return {
      raw,
      forwardAddr: Number(raw),
      targetUrl: `http://127.0.0.1:${raw}`,
      cliAddr: raw,
    };
  }

  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    const port = url.port || (url.protocol === "https:" ? 443 : 80);
    const hostAndPort = `${url.hostname}:${port}`;

    return {
      raw,
      forwardAddr: hostAndPort,
      targetUrl: raw,
      cliAddr: hostAndPort,
    };
  }

  return {
    raw,
    forwardAddr: raw,
    targetUrl: `http://${raw}`,
    cliAddr: raw,
  };
}

function resolveTarget(args) {
  const addrFromEnv = args["addr-env"]
    ? process.env[String(args["addr-env"])]
    : undefined;

  return (
    args.addr ||
    addrFromEnv ||
    args["fallback-addr"] ||
    process.env.NGROK_TARGET ||
    process.env.NGROK_ADDR ||
    DEFAULT_TARGET
  );
}

function readOptionalEnv(name) {
  return String(process.env[name] || "").trim();
}

async function canReach(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function waitForTarget(url, waitMs) {
  const started = Date.now();
  while (Date.now() - started < waitMs) {
    if (await canReach(url)) return;
    await sleep(1000);
  }
  throw new Error(
    `A porta local nao respondeu em ${Math.round(waitMs / 1000)}s: ${url}`,
  );
}

function firstWhereResult(command) {
  const checker = process.platform === "win32" ? "where.exe" : "which";
  const result = spawnSync(checker, [command], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

  if (result.status !== 0) return "";
  return String(result.stdout || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) || "";
}

function resolveNgrokCli(projectRoot) {
  const localBinary = path.join(
    projectRoot,
    "node_modules",
    "ngrok",
    "bin",
    process.platform === "win32" ? "ngrok.exe" : "ngrok",
  );

  if (fs.existsSync(localBinary)) {
    return { command: localBinary, shell: false };
  }

  if (process.platform === "win32") {
    const exePath = firstWhereResult("ngrok.exe");
    if (exePath) return { command: exePath, shell: false };

    const wrapperPath = firstWhereResult("ngrok.cmd") || firstWhereResult("ngrok");
    if (wrapperPath) {
      const npmPackageExe = path.join(
        path.dirname(wrapperPath),
        "node_modules",
        "ngrok",
        "bin",
        "ngrok.exe",
      );
      if (fs.existsSync(npmPackageExe)) {
        return { command: npmPackageExe, shell: false };
      }
    }
  }

  const pathCommand = firstWhereResult("ngrok");
  if (pathCommand) {
    return {
      command: process.platform === "win32" ? "ngrok" : pathCommand,
      shell: process.platform === "win32",
    };
  }

  return null;
}

function normalizeNgrokDomain(domain) {
  if (!domain) return "";
  return /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
}

function buildCliArgs(target, domain, token) {
  const cliArgs = ["http", target.cliAddr];
  const domainUrl = normalizeNgrokDomain(domain);
  if (domainUrl) cliArgs.push(`--url=${domainUrl}`);
  if (token) cliArgs.push(`--authtoken=${token}`);

  return cliArgs;
}

function maskCliArgs(args) {
  return args.map((arg) =>
    arg.startsWith("--authtoken=") ? "--authtoken=***" : arg,
  );
}

function startSystemNgrok(projectRoot, target, domain, token) {
  const cli = resolveNgrokCli(projectRoot);
  if (!cli) {
    console.error("");
    console.error("O ngrok CLI nao foi encontrado no PATH nem em node_modules.");
    console.error("Instale as dependencias com npm install ou instale o ngrok CLI.");
    process.exit(1);
  }

  const cliArgs = buildCliArgs(target, domain, token);

  console.log("");
  console.log("Usando o ngrok CLI.");
  console.log("A saida original do ngrok continuara aparecendo abaixo, incluindo Forwarding.");
  console.log(`Comando: ngrok ${maskCliArgs(cliArgs).join(" ")}`);

  return spawn(cli.command, cliArgs, {
    stdio: "inherit",
    shell: cli.shell,
    env: process.env,
  });
}

async function getCliPublicUrls() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch(NGROK_API_URL, { signal: controller.signal });
    if (!response.ok) return "";

    const data = await response.json();
    const tunnels = Array.isArray(data.tunnels) ? data.tunnels : [];
    return tunnels
      .map((item) => String(item.public_url || "").trim())
      .filter(Boolean);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function waitForCliPublicUrl(child, waitMs, knownUrls) {
  let exitStatus = null;
  child.once("exit", (code, signal) => {
    exitStatus = { code, signal };
  });

  const started = Date.now();
  while (Date.now() - started < waitMs) {
    if (exitStatus) {
      const status =
        exitStatus.code === null
          ? `sinal ${exitStatus.signal}`
          : `codigo ${exitStatus.code}`;
      throw new Error(`O ngrok CLI encerrou antes de abrir o tunel (${status}).`);
    }

    const publicUrls = await getCliPublicUrls();
    const newPublicUrl =
      publicUrls.find((url) => url.startsWith("https://") && !knownUrls.has(url)) ||
      publicUrls.find((url) => !knownUrls.has(url));
    if (newPublicUrl) return newPublicUrl;

    await sleep(1000);
  }

  throw new Error(
    "O ngrok CLI iniciou, mas nao consegui capturar o link publico pela API local.",
  );
}

function attachChildShutdown(child) {
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    if (!child.killed) child.kill("SIGINT");
  };

  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  process.once("exit", stop);
  return stop;
}

async function startCliNgrok(projectRoot, target, domain, token, waitMs) {
  if (token) {
    console.log("Autenticando ngrok com NGROK_AUTHTOKEN do .env...");
  }

  const knownUrls = new Set(await getCliPublicUrls());
  const child = startSystemNgrok(projectRoot, target, domain, token);
  const stopChild = attachChildShutdown(child);

  try {
    const publicUrl = await waitForCliPublicUrl(child, waitMs, knownUrls);
    console.log("");
    console.log("Tunel ngrok iniciado com sucesso.");
    console.log(`Forwarding ${publicUrl} -> ${target.targetUrl}`);
    console.log(`Link p\u00fablico: ${publicUrl}`);
    console.log("Use Ctrl+C para encerrar o tunel e os servidores.");
    process.stdin.resume();
    child.on("exit", (code) => process.exit(code ?? 0));
  } catch (error) {
    stopChild();
    console.error("");
    console.error(error.message);
    console.error("Confira a saida acima do ngrok CLI para mais detalhes.");
    process.exit(1);
  }
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = findProjectRoot(scriptDir);
const envStatus = loadRootEnv(projectRoot);
const args = readArgs(process.argv.slice(2));
const target = normalizeTarget(resolveTarget(args));
const label = String(args.label || process.env.NGROK_LABEL || "frontend");
const waitMs = Number(args.wait || process.env.NGROK_WAIT_MS || 45000);
const token = readOptionalEnv("NGROK_AUTHTOKEN");
const domain = readOptionalEnv("NGROK_DOMAIN");

console.log("");
console.log("Okamed Academy - ngrok publico");
console.log(`Raiz do projeto: ${projectRoot}`);
console.log(
  envStatus.loaded
    ? `.env carregado: ${envStatus.envPath}`
    : "Continuando com variaveis de ambiente do terminal.",
);
console.log(`Alvo local (${label}): ${target.targetUrl}`);
console.log(domain ? `Dominio ngrok: ${domain}` : "Dominio ngrok: automatico");
console.log("Aguardando o servidor local ficar disponivel...");

try {
  await waitForTarget(target.targetUrl, waitMs);
} catch (error) {
  console.error("");
  console.error(error.message);
  console.error("Verifique se backend/frontend iniciaram corretamente.");
  console.error("Se a porta estiver ocupada, pare o outro processo ou ajuste NGROK_TARGET/PORT no .env.");
  process.exit(1);
}

if (!token) {
  console.warn("");
  console.warn("Aviso: NGROK_AUTHTOKEN nao encontrado no .env da raiz.");
  console.warn("Vou tentar usar o ngrok CLI. Se ele ja estiver autenticado, isso e suficiente.");
  await startCliNgrok(projectRoot, target, domain, token, waitMs);
} else {
  await startCliNgrok(projectRoot, target, domain, token, waitMs);
}
