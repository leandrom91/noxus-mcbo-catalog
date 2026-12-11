import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [, , envFile, command, ...args] = process.argv;

if (!envFile || !command) {
  console.error("Usage: node scripts/run-with-env.mjs <env-file> <command> [...args]");
  process.exit(1);
}

const resolvedEnvPath = path.resolve(process.cwd(), envFile);
if (!fs.existsSync(resolvedEnvPath)) {
  console.error(`Environment file not found: ${resolvedEnvPath}`);
  process.exit(1);
}

const childEnv = { ...process.env };
const raw = fs.readFileSync(resolvedEnvPath, "utf8");

for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIndex = trimmed.indexOf("=");
  if (eqIndex <= 0) continue;

  const key = trimmed.slice(0, eqIndex).trim();
  let value = trimmed.slice(eqIndex + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  childEnv[key] = value;
}

const isWindows = process.platform === "win32";
const binToRun = isWindows ? "cmd.exe" : command;
const binArgs = isWindows ? ["/d", "/c", command, ...args] : args;

const child = spawn(binToRun, binArgs, {
  stdio: "inherit",
  env: childEnv,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
