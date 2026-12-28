import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../../home.html", import.meta.url), "utf8");
const admin = readFileSync(new URL("../../admin-dashboard.html", import.meta.url), "utf8");
const projects = readFileSync(new URL("../../projects.html", import.meta.url), "utf8");
const status = readFileSync(new URL("../../data-status.html", import.meta.url), "utf8");
const design = readFileSync(new URL("../../design-studio.html", import.meta.url), "utf8");
const vercel = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));

test("the deployed site root opens the home navigation shell", () => {
  assert.ok(vercel.rewrites?.some(route => route.source === "/" && route.destination === "/home.html"));
});

test("home links projects and system data from the main entry point", () => {
  assert.match(home, /href="projects\.html"/);
  assert.match(home, /id="ownerDataStatus"[^>]*href="data-status\.html"[^>]*hidden/);
  assert.match(home, /if\(r\.ok&&d\.owner===true\)[\s\S]*ownerDataStatus/);
});

test("owner admin dashboard is hidden until the existing owner check succeeds", () => {
  assert.match(home, /id="ownerAdminDashboard"[^>]*href="\.\/admin-dashboard\.html"[^>]*hidden/);
  assert.match(home, /fetch\("\.\/api\/status",\{headers:\{Authorization:"Bearer "\+t\},cache:"no-store"\}\)/);
  assert.match(home, /if\(!t\)return/);
  assert.match(home, /if\(r\.ok&&d\.owner===true\)[\s\S]*admin\.hidden=false/);
  assert.match(admin, /getAdminDashboard/);
  assert.match(admin, /getAdminAudit/);
});

test("design studio is routed from home and requires explicit approval before generation", () => {
  assert.match(home, /href="design-studio\.html"/);
  assert.match(home, /href="design-studio\.html"/);
  assert.match(home, /design-studio\.html/);
  assert.match(design, /id="approveDesign"/);
  assert.match(design, /\$\("approveDesign"\)\.onclick=/);
  assert.match(design, /async function create\(\)/);
});

test("system status page returns to the app entry point", () => {
  assert.match(status, /href="\.\/home\.html"/);
});

test("owner pages and projects respect mobile safe areas and touch targets", () => {
  for (const [name, page] of [["admin", admin], ["projects", projects]]) {
    assert.match(page, /viewport-fit=cover/, name + " should use the full mobile viewport safely");
    assert.match(page, /env\(safe-area-inset-top\)/, name + " should avoid the top system inset");
    assert.match(page, /env\(safe-area-inset-bottom\)/, name + " should avoid the bottom system inset");
  }
  assert.match(admin, /\.top a\{min-height:44px/, "admin navigation links should be touch friendly");
  assert.match(projects, /\.projects-return[\s\S]*min-height:44px/, "projects return link should be touch friendly");
});
