import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { neonHttpFixture } from "./neon-http.mjs";

const pg = new PGlite();
await pg.exec(
  await readFile(
    new URL("../../drizzle/0000_initial.sql", import.meta.url),
    "utf8",
  ),
);
Object.assign(process.env, {
  DATABASE_URL: "postgresql://local-user:local-password@fixture.example/test",
  AUTH_URL: "http://localhost:3101",
  AUTH_SECRET: "local-test-auth-secret-only-not-a-deployment-key",
  AUTH_GITHUB_ID: "isolated-test-client",
  AUTH_GITHUB_SECRET: "isolated-test-provider-secret",
  ADMIN_GITHUB_IDS: "123456",
  RATE_LIMIT_SECRET: "local-test-rate-secret-only-not-a-deployment-key",
  PAGESPEED_API_KEY: "",
  VERCEL: "",
  VERCEL_ENV: "",
});
const requestPg = neonHttpFixture(pg);
const originalFetch = globalThis.fetch;
globalThis.fetch = (resource, init) => {
  const url = new URL(resource instanceof Request ? resource.url : resource);
  if (url.hostname === "api.example" && url.pathname === "/sql")
    return requestPg(resource, init);
  return originalFetch(resource, init);
};
