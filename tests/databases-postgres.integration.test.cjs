"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { Client } = require("pg");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required; this suite must run against an isolated PostgreSQL service");
const db = new Client({ connectionString: url });
const schema = "joker_db_senses_" + process.pid;
const q = value => '"' + String(value).replace(/"/g, '""') + '"';
let dumpFile;

before(async () => {
  await db.connect();
  await db.query("CREATE SCHEMA " + q(schema));
  await db.query("SET search_path TO " + q(schema));
  await db.query("CREATE TABLE users(id integer PRIMARY KEY, email text NOT NULL UNIQUE)");
  await db.query("CREATE TABLE orders(id integer PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id), amount numeric NOT NULL CHECK(amount >= 0), note text)");
});
after(async () => {
  try { await db.query("DROP SCHEMA IF EXISTS " + q(schema) + " CASCADE"); } finally {
    if (dumpFile) try { fs.rmSync(dumpFile, { force: true }); } catch {}
    await db.end();
  }
});

test("1/10 schema creation is executed and visible in PostgreSQL catalogs", async () => {
  const r = await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema=$1 ORDER BY table_name", [schema]);
  assert.deepEqual(r.rows.map(x => x.table_name), ["orders", "users"]);
});

test("2/10 foreign-key relationship is enforced by the database", async () => {
  await assert.rejects(db.query("INSERT INTO orders(id,user_id,amount) VALUES(1,999,10)"), e => e.code === "23503");
  const r = await db.query("SELECT count(*)::int AS n FROM information_schema.table_constraints WHERE constraint_schema=$1 AND table_name='orders' AND constraint_type='FOREIGN KEY'", [schema]);
  assert.equal(r.rows[0].n, 1);
});

test("3/10 CRUD queries return persisted rows and updated values", async () => {
  await db.query("INSERT INTO users(id,email) VALUES(1,'one@example.test')");
  await db.query("INSERT INTO orders(id,user_id,amount) VALUES(1,1,12.5)");
  const selected = await db.query("SELECT u.email,o.amount FROM users u JOIN orders o ON o.user_id=u.id WHERE o.id=$1", [1]);
  assert.equal(selected.rows[0].email, "one@example.test");
  assert.equal(Number(selected.rows[0].amount), 12.5);
  await db.query("UPDATE orders SET amount=15 WHERE id=1");
  assert.equal(Number((await db.query("SELECT amount FROM orders WHERE id=1")).rows[0].amount), 15);
  await db.query("DELETE FROM orders WHERE id=1");
  assert.equal((await db.query("SELECT count(*)::int AS n FROM orders")).rows[0].n, 0);
});

test("4/10 index is created and reported by PostgreSQL", async () => {
  await db.query("CREATE INDEX orders_user_idx ON orders(user_id)");
  const r = await db.query("SELECT indexname FROM pg_indexes WHERE schemaname=$1 AND indexname='orders_user_idx'", [schema]);
  assert.equal(r.rowCount, 1);
});

test("5/10 NOT NULL, UNIQUE and CHECK constraints reject invalid writes", async () => {
  await assert.rejects(db.query("INSERT INTO users(id,email) VALUES(2,NULL)"), e => e.code === "23502");
  await assert.rejects(db.query("INSERT INTO users(id,email) VALUES(3,'one@example.test')"), e => e.code === "23505");
  await assert.rejects(db.query("INSERT INTO orders(id,user_id,amount) VALUES(2,1,-1)"), e => e.code === "23514");
});

test("6/10 row-level security isolates rows between application identities", async () => {
  await db.query("CREATE TABLE private_rows(owner_id text NOT NULL, payload text NOT NULL)");
  await db.query("ALTER TABLE private_rows ENABLE ROW LEVEL SECURITY");
  await db.query("CREATE POLICY owner_only ON private_rows USING (owner_id = current_setting('joker.user_id', true)) WITH CHECK (owner_id = current_setting('joker.user_id', true))");
  await db.query("INSERT INTO private_rows VALUES('alice','A'),('bob','B')");
  await db.query("CREATE ROLE joker_rls_probe NOLOGIN");
  await db.query("GRANT USAGE ON SCHEMA " + q(schema) + " TO joker_rls_probe");
  await db.query("GRANT SELECT, INSERT ON " + q(schema) + ".private_rows TO joker_rls_probe");
  await db.query("SET ROLE joker_rls_probe");
  try {
    await db.query("SET joker.user_id='alice'");
    const alice = await db.query("SELECT payload FROM private_rows");
    assert.deepEqual(alice.rows.map(x => x.payload), ["A"]);
    await assert.rejects(db.query("INSERT INTO private_rows VALUES('bob','intrusion')"), e => e.code === "42501");
    await db.query("SET joker.user_id='bob'");
    const bob = await db.query("SELECT payload FROM private_rows");
    assert.deepEqual(bob.rows.map(x => x.payload), ["B"]);
  } finally {
    await db.query("RESET ROLE");
    await db.query("DROP OWNED BY joker_rls_probe");
    await db.query("DROP ROLE joker_rls_probe");
  }
});

test("7/10 transaction rollback leaves no partial writes", async () => {
  await db.query("BEGIN");
  await db.query("INSERT INTO users(id,email) VALUES(7,'rollback@example.test')");
  await db.query("ROLLBACK");
  const r = await db.query("SELECT count(*)::int AS n FROM users WHERE id=7");
  assert.equal(r.rows[0].n, 0);
});

test("8/10 pg_dump backup can be restored into a fresh isolated schema", async () => {
  await db.query("INSERT INTO users(id,email) VALUES(8,'backup@example.test') ON CONFLICT DO NOTHING");
  dumpFile = path.join(os.tmpdir(), schema + ".sql");
  const admin = new URL(url);
  const args = ["--no-owner", "--no-privileges", "--schema=" + schema, "--file=" + dumpFile, url];
  execFileSync("pg_dump", args, { stdio: "pipe" });
  const restored = schema + "_restore";
  const sql = fs.readFileSync(dumpFile, "utf8").replaceAll(schema, restored).replace(/^SET transaction_timeout = 0;\s*$/m, "");
  fs.writeFileSync(dumpFile, sql);
  execFileSync("psql", ["--set=ON_ERROR_STOP=1", url, "--file=" + dumpFile], { stdio: "pipe" });
  const r = await db.query("SELECT email FROM " + q(restored) + ".users WHERE id=8");
  assert.equal(r.rows[0].email, "backup@example.test");
  await db.query("DROP SCHEMA " + q(restored) + " CASCADE");
});

test("9/10 EXPLAIN ANALYZE executes a query plan and returns timing", async () => {
  await db.query("INSERT INTO users(id,email) SELECT n, 'perf-'||n||'@example.test' FROM generate_series(100,5100) n ON CONFLICT DO NOTHING");
  await db.query("ANALYZE users");
  const r = await db.query("EXPLAIN (ANALYZE, FORMAT JSON) SELECT * FROM users WHERE id BETWEEN 100 AND 200");
  const plan = r.rows[0]["QUERY PLAN"][0];
  assert.ok(plan["Planning Time"] >= 0);
  assert.ok(plan["Execution Time"] >= 0);
  assert.ok(plan.Plan);
});

test("10/10 data-quality audit counts duplicate keys, nulls and invalid amounts from live rows", async () => {
  await db.query("CREATE TABLE quality_events(event_key text NOT NULL, amount numeric, note text)");
  await db.query("INSERT INTO quality_events VALUES('duplicate-key',1,NULL),('duplicate-key',-2,'invalid'),('unique-key',3,'ok')");
  const r = await db.query("SELECT count(*) FILTER (WHERE note IS NULL)::int AS null_notes, count(*) FILTER (WHERE amount < 0)::int AS invalid_amounts, (SELECT count(*)::int FROM (SELECT event_key FROM quality_events GROUP BY event_key HAVING count(*) > 1) duplicates) AS duplicate_keys FROM quality_events");
  assert.equal(r.rows[0].null_notes, 1);
  assert.equal(r.rows[0].invalid_amounts, 1);
  assert.equal(r.rows[0].duplicate_keys, 1);
});
