"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const backup = require("../joker-backup.js");

test("encrypted backups round-trip using PBKDF2 and AES-GCM", async () => {
  const payload = { app: "Joker AI", version: 1, data: { chats: [{ id: "c1", messages: [{ role: "user", content: "private note" }] }] } };
  const encrypted = await backup.encrypt(payload, "a-long-private-backup-passphrase");
  assert.equal(encrypted.format, "joker-ai-encrypted-backup");
  assert.equal(encrypted.cipher, "AES-256-GCM");
  assert.equal(encrypted.kdf, "PBKDF2-SHA256");
  assert.equal(encrypted.iterations, 310000);
  assert.deepEqual(await backup.decrypt(encrypted, "a-long-private-backup-passphrase"), payload);
  assert.equal(JSON.stringify(encrypted).includes("private note"), false);
});

test("encrypted backups reject weak passwords, wrong passwords, and tampering", async () => {
  await assert.rejects(() => backup.encrypt({ app: "Joker AI" }, "short"), /12/);
  const encrypted = await backup.encrypt({ app: "Joker AI", version: 1, data: {} }, "correct-horse-battery-staple");
  await assert.rejects(() => backup.decrypt(encrypted, "incorrect-password"), /كلمة المرور/);
  const changed = { ...encrypted, ciphertext: encrypted.ciphertext.slice(0, -4) + "AAAA" };
  await assert.rejects(() => backup.decrypt(changed, "correct-horse-battery-staple"));
});

test("encrypted backup format rejects unsupported or malformed metadata", async () => {
  await assert.rejects(() => backup.decrypt({ format: "other", version: 1 }, "correct-horse-battery-staple"), /غير مدعوم/);
  const encrypted = await backup.encrypt({ app: "Joker AI" }, "correct-horse-battery-staple");
  await assert.rejects(() => backup.decrypt({ ...encrypted, iterations: 1 }, "correct-horse-battery-staple"), /غير مدعوم/);
});
