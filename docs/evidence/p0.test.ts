// Run from portfolio-public at eb9e9c6. This test describes the pre-rebuild baseline.
import { test, expect } from "bun:test";
import { GET } from "../../src/pages/api/auth/guestbook-start";
import { getRateLimitState } from "../../src/lib/rate-limit";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");
const paths = [...new Bun.Glob("src/pages/**/*.*").scanSync(".")];
test("route inventory covers 12 pages, 8 proxies and 4 discovery handlers", () => {
  expect(paths.filter(p => p.endsWith(".astro"))).toHaveLength(12);
  expect(paths.filter(p => p.startsWith("src/pages/api/"))).toHaveLength(8);
  expect(paths).toHaveLength(24);
  for (const p of paths.filter(p => p.startsWith("src/pages/api/"))) {
    const route = p.slice(9, -3);
    expect(read("docs/API_CONTRACTS.md")).toContain(route);
    expect(read(p)).toContain("export const " + (["/api/auth/guestbook-start", "/api/bookings/available", "/api/guestbook"].includes(route) ? "GET" : "POST"));
  }
  expect(read("src/pages/api/guestbook.ts")).toContain("export const POST");
});
test("both SSR adapter branches and fallback entry remain present", () => {
  const config = read("astro.config.mjs");
  for (const value of ["output: 'server'", "CF_PAGES === '1'", "cloudflare(", "node({ mode: 'standalone'"]) expect(config).toContain(value);
  expect(read("Dockerfile")).toContain("./dist/server/entry.mjs");
});
for (const [input, expected] of [["/#guestbook", "/#guestbook"], ["//example.invalid", "/"], ["https://example.invalid", "/"]]) {
  test("guestbook return " + input, async () => {
    const url = new URL("https://naufalrf.net/api/auth/guestbook-start");
    url.searchParams.set("callbackUrl", input);
    const response = await GET({ url, request: new Request(url) } as Parameters<typeof GET>[0]);
    expect(response.status).toBe(302);
    const login = new URL(response.headers.get("location")!);
    const callback = new URL(login.searchParams.get("callbackUrl")!, login.origin);
    expect(callback.pathname).toBe("/api/v1/public/auth/complete");
    expect(callback.searchParams.get("returnTo")).toBe(url.origin + expected);
  });
}
for (const [file, maxRequests] of [["chat", 12], ["chat/confirm", 6]] as const) {
  test(file + " local limiter boundary", () => {
    expect(read("src/pages/api/rag/" + file + ".ts")).toContain("maxRequests: " + maxRequests);
    const hit = () => getRateLimitState(file, {maxRequests, windowMs: 60000});
    for (let i = 0; i < maxRequests; i++) expect(hit().allowed).toBe(true);
    expect(hit().allowed).toBe(false);
  });
}
