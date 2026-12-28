const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../supabase/client.js"), "utf8");
const values = new Map([
  ["joker.supabase.config.v1", JSON.stringify({ url: "https://ctwwrjpgijqtlcukhkde.supabase.co", anonKey: "old-production-key" })],
  ["joker.supabase.session.v1", JSON.stringify({ access_token: "old-production-session" })],
  ["joker.store.cart.v1", JSON.stringify([{ id: "old-production-cart" }])]
]);
const localStorage = {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) { values.set(key, String(value)); },
  removeItem(key) { values.delete(key); }
};
const window = { addEventListener() {} };
const context = { window, localStorage, URLSearchParams, Date, console, fetch: async () => { throw new Error("network is not part of this test"); } };

vm.runInNewContext(source, context, { filename: "supabase/client.js" });

const config = window.JokerSupabase.getConfig();
assert.equal(config.url, "https://rkhyfpbmqjtoplomsmgt.supabase.co");
assert.equal(config.anonKey, "sb_publishable_KOw0kGrKDuzS95EB9vllBg__Xl5ODxA");
assert.equal(values.has("joker.supabase.session.v1"), false, "old Production session must be cleared");
assert.equal(values.has("joker.store.cart.v1"), false, "old Production cart must be cleared");
assert.throws(
  () => window.JokerSupabase.configure({ url: "https://ctwwrjpgijqtlcukhkde.supabase.co", anonKey: "old-production-key" }),
  /نسخة التطوير مرتبطة بمشروع Joker AI Test فقط/
);
assert.equal(window.JokerSupabase.getConfig().url, "https://rkhyfpbmqjtoplomsmgt.supabase.co");

console.log("PASS development Supabase pin: Production config/session/cart are discarded and Production reconfiguration is rejected.");
