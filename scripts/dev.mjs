import path from "node:path";
import net from "node:net";
import { createRequire } from "node:module";
import { execSync, spawn } from "node:child_process";

function parseArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

const hasFlag = (name) => process.argv.includes(`--${name}`);

let storefrontPort = Number(
  parseArg("storefront-port") ?? process.env.STOREFRONT_PORT ?? 3000
);
let adminPort = Number(
  parseArg("admin-port") ?? process.env.ADMIN_PORT ?? 3001
);
const autoPort = hasFlag("auto-port") || process.env.AUTO_PORT === "true";
const killStale = hasFlag("kill-stale") || process.env.KILL_STALE === "true";

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, "::");
  });
}

async function findFreePort(startPort, exclude = new Set()) {
  let p = startPort;
  while (p < startPort + 50) {
    if (!exclude.has(p) && (await isPortFree(p))) return p;
    p += 1;
  }
  return startPort;
}

function inspectPortOwnerWindows(port) {
  if (process.platform !== "win32") return null;
  try {
    const cmd = `powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $p = Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $c.OwningProcess); Write-Output ($c.OwningProcess.ToString() + '|' + $p.Name + '|' + $p.CommandLine) }"`;
    const out = execSync(cmd, { encoding: "utf8" }).trim();
    if (!out) return null;
    const [pid, name, ...rest] = out.split("|");
    return { pid: Number(pid), name: name ?? "unknown", commandLine: rest.join("|") };
  } catch {
    return null;
  }
}

function isGenzProjectProcess(owner) {
  if (!owner?.commandLine) return false;
  const cmd = owner.commandLine.toLowerCase();
  const cwdLower = process.cwd().toLowerCase();
  return (
    (cmd.includes(cwdLower) || cmd.includes("genz") || cmd.includes("@genz/")) &&
    (cmd.includes("next") || cmd.includes("concurrently"))
  );
}

async function ensurePort(label, requestedPort, exclude) {
  if (await isPortFree(requestedPort)) return requestedPort;

  const owner = inspectPortOwnerWindows(requestedPort);
  const isStaleProject = isGenzProjectProcess(owner);

  if (killStale && isStaleProject && owner?.pid) {
    console.log(
      `[dev] Stopping stale GENZ POSTERS process on port ${requestedPort} (PID ${owner.pid})...`
    );
    execSync(`taskkill /PID ${owner.pid} /T /F`, { stdio: "ignore" });
    if (await isPortFree(requestedPort)) return requestedPort;
  }

  if (autoPort) {
    const fallback = await findFreePort(requestedPort + 10, exclude);
    console.log(
      `[dev] Port ${requestedPort} is in use; switching ${label} to free port ${fallback}.`
    );
    return fallback;
  }

  console.error(`\n[EADDRINUSE] Cannot start ${label}: port ${requestedPort} is already in use.`);
  if (owner) {
    console.error(`  Occupying Process: PID ${owner.pid} (${owner.name})`);
    console.error(`  Command Line     : ${owner.commandLine || "(unavailable)"}`);
    console.error(
      `  Classification   : ${
        isStaleProject
          ? "Stale GENZ POSTERS dev server"
          : "Unrelated application (will not be terminated)"
      }`
    );
  }
  console.error(`\nOptions to resolve:`);
  if (isStaleProject) {
    console.error(`  1. Stop stale project servers: npm run dev -- --kill-stale`);
  }
  console.error(
    `  2. Use alternative ports: STOREFRONT_PORT=3010 ADMIN_PORT=3011 npm run dev`
  );
  console.error(`  3. Auto-pick free ports : npm run dev -- --auto-port\n`);
  process.exit(1);
}

async function main() {
  if (!Number.isInteger(storefrontPort) || !Number.isInteger(adminPort)) {
    console.error("[dev] Invalid port specified.");
    process.exit(1);
  }

  const used = new Set();
  storefrontPort = await ensurePort("Storefront", storefrontPort, used);
  used.add(storefrontPort);
  adminPort = await ensurePort("Admin", adminPort, used);

  console.log(
    `[dev] Starting GENZ POSTERS:\n  - Storefront: http://localhost:${storefrontPort}\n  - Admin     : http://localhost:${adminPort}\n`
  );

  const sharedEnv = {
    ...process.env,
    NEXT_PUBLIC_SITE_URL: `http://localhost:${storefrontPort}`,
    NEXT_PUBLIC_STOREFRONT_URL: `http://localhost:${storefrontPort}`,
    NEXT_PUBLIC_ADMIN_URL: `http://localhost:${adminPort}`,
  };

  const startChild = (label, cwd, port) => {
    const appDir = path.resolve(cwd);
    const appRequire = createRequire(path.join(appDir, "package.json"));
    const nextBin = appRequire.resolve("next/dist/bin/next");
    const child = spawn(
      process.execPath,
      [nextBin, "dev", "-p", String(port)],
      { cwd: appDir, env: sharedEnv, stdio: ["ignore", "pipe", "pipe"] }
    );
    const prefix = (stream, isErr) => {
      stream.on("data", (chunk) => {
        const lines = chunk.toString().split(/\r?\n/);
        for (const line of lines) {
          if (line) (isErr ? process.stderr : process.stdout).write(`[${label}] ${line}\n`);
        }
      });
    };
    prefix(child.stdout, false);
    prefix(child.stderr, true);
    return child;
  };

  const storeChild = startChild("STORE", "apps/storefront", storefrontPort);
  const adminChild = startChild("ADMIN", "apps/admin", adminPort);

  const shutdown = () => {
    storeChild.kill();
    adminChild.kill();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  storeChild.on("exit", (code) => {
    adminChild.kill();
    process.exit(code ?? 0);
  });
  adminChild.on("exit", (code) => {
    storeChild.kill();
    process.exit(code ?? 0);
  });
}

main();
