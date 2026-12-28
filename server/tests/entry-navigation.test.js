import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../../home.html", import.meta.url), "utf8");
const admin = readFileSync(new URL("../../admin-dashboard.html", import.meta.url), "utf8");
const status = readFileSync(new URL("../../data-status.html", import.meta.url), "utf8");
const vercel = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));

test("the deployed site root opens the home navigation shell", () => {
  assert.ok(vercel.rewrites?.some(route => route.source === "/" && route.destination === "/home.html"));
});

test("home links projects and system data from the main entry point", () => {
  assert.match(home, /href="projects\.html"/);
  assert.match(home, /id="ownerDataStatus"[^>]*href="data-status\.html"[^>]*hidden/);
  assert.match(home, /if\(r\.ok&&d\.owner\)[\s\S]*ownerDataStatus/);
});

test("owner admin dashboard is hidden until the existing owner check succeeds", () => {
  assert.match(home, /id="ownerAdminDashboard"[^>]*href="\.\/admin-dashboard\.html"[^>]*hidden/);
  assert.match(home, /if\(r\.ok&&d\.owner\)[\s\S]*admin\.hidden=false/);
  assert.match(admin, /getAdminDashboard/);
  assert.match(admin, /getAdminAudit/);
});

test("system status page returns to the app entry point", () => {
  assert.match(status, /href="\.\/home\.html"/);
});
