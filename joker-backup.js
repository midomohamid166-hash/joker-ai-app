(function (root) {
  "use strict";
  const FORMAT = "joker-ai-encrypted-backup";
  const VERSION = 1;
  const ITERATIONS = 310000;
  const MAX_BYTES = 8 * 1024 * 1024;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function toBase64(bytes) {
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  function fromBase64(value) {
    if (typeof value !== "string" || value.length > 12 * 1024 * 1024 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
      throw new Error("ملف النسخة الاحتياطية غير صالح.");
    }
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(value, "base64"));
    const binary = atob(value);
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  }
  function validatePassphrase(passphrase) {
    if (typeof passphrase !== "string" || passphrase.length < 12 || passphrase.length > 256) {
      throw new Error("استخدم كلمة مرور للنسخة لا تقل عن 12 حرفًا.");
    }
  }
  async function deriveKey(passphrase, salt, usages) {
    const subtle = root.crypto?.subtle;
    if (!subtle) throw new Error("التشفير الآمن غير مدعوم في هذا المتصفح.");
    const material = await subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
    return subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      usages
    );
  }
  async function encrypt(payload, passphrase) {
    validatePassphrase(passphrase);
    const serialized = JSON.stringify(payload);
    const plain = encoder.encode(serialized);
    if (!plain.length || plain.length > MAX_BYTES) throw new Error("حجم النسخة الاحتياطية يتجاوز الحد المسموح.");
    const salt = root.crypto.getRandomValues(new Uint8Array(16));
    const iv = root.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt, ["encrypt"]);
    const ciphertext = await root.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
    return {
      format: FORMAT,
      version: VERSION,
      cipher: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations: ITERATIONS,
      createdAt: new Date().toISOString(),
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext))
    };
  }
  async function decrypt(backup, passphrase) {
    validatePassphrase(passphrase);
    if (!backup || backup.format !== FORMAT || backup.version !== VERSION ||
        backup.cipher !== "AES-256-GCM" || backup.kdf !== "PBKDF2-SHA256" ||
        backup.iterations !== ITERATIONS) throw new Error("صيغة النسخة الاحتياطية أو إصدارها غير مدعوم.");
    const salt = fromBase64(backup.salt);
    const iv = fromBase64(backup.iv);
    const ciphertext = fromBase64(backup.ciphertext);
    if (salt.length !== 16 || iv.length !== 12 || !ciphertext.length || ciphertext.length > MAX_BYTES + 32) {
      throw new Error("بيانات النسخة الاحتياطية تالفة أو أكبر من الحد المسموح.");
    }
    try {
      const key = await deriveKey(passphrase, salt, ["decrypt"]);
      const plain = await root.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
      return JSON.parse(decoder.decode(plain));
    } catch {
      throw new Error("كلمة المرور غير صحيحة أو أن النسخة الاحتياطية تعرضت للتلف.");
    }
  }
  const api = Object.freeze({ encrypt, decrypt, format: FORMAT, version: VERSION });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.JokerBackup = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
