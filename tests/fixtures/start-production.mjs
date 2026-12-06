import { cp, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";

const root = process.cwd();
const fixture = await mkdtemp(join(tmpdir(), "cs-playwright-build-"));
try {
  await cp(resolve(root, ".next"), join(fixture, ".next"), {
    recursive: true,
    filter: (source) => source !== resolve(root, ".next/cache"),
  });
  for (const name of [
    "node_modules",
    "public",
    "next.config.ts",
    "package.json",
  ]) {
    await symlink(resolve(root, name), join(fixture, name));
  }
  const child = spawn(
    process.execPath,
    [
      "--import",
      resolve(root, "tests/fixtures/production.mjs"),
      resolve(root, "node_modules/next/dist/bin/next"),
      "start",
      fixture,
      "--hostname",
      "127.0.0.1",
      "--port",
      "3101",
    ],
    { stdio: "inherit" },
  );
  const stop = () => child.kill("SIGTERM");
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  try {
    process.exitCode = await new Promise((done, reject) => {
      child.once("error", reject);
      child.once("exit", (code) => done(code ?? 0));
    });
  } finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
} finally {
  await rm(fixture, { recursive: true, force: true });
}
