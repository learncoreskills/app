import { describe, expect, it, vi } from "vitest";

import { BackupCryptoError, decryptBackup, encryptBackup, type BackupEnvelope } from "./crypto.js";

const PASS = "correct horse battery staple";
const PLAIN = JSON.stringify({ secret: "Alice child data 12345" });

function flip(b64: string): string {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  bytes[0] = bytes[0]! ^ 1;
  return btoa(String.fromCharCode(...bytes));
}

async function rejects(envelope: unknown, reason: string): Promise<void> {
  await expect(decryptBackup(envelope, PASS)).rejects.toMatchObject({ reason });
}

describe("backup crypto", () => {
  it("round-trips", async () => {
    const env = await encryptBackup(PLAIN, PASS);
    expect(await decryptBackup(JSON.parse(JSON.stringify(env)), PASS)).toBe(PLAIN);
    expect(env).toMatchObject({ v: 1, kdf: "PBKDF2-SHA256", iter: 600000 });
  });

  it("rejects a wrong passphrase", async () => {
    const env = await encryptBackup(PLAIN, PASS);
    await expect(decryptBackup(env, "another passphrase!")).rejects.toBeInstanceOf(BackupCryptoError);
  });

  it("rejects a short passphrase on encrypt", async () => {
    await expect(encryptBackup(PLAIN, "short")).rejects.toThrow();
  });

  it("rejects tampered ct, iv and salt", async () => {
    const env = await encryptBackup(PLAIN, PASS);
    for (const field of ["ct", "iv", "salt"] as const) {
      await rejects({ ...env, [field]: flip(env[field]) }, "wrong-passphrase-or-tampered");
    }
  });

  it("rejects unknown version, kdf and out-of-range iter before deriving a key", async () => {
    const env = await encryptBackup(PLAIN, PASS);
    const spy = vi.spyOn(globalThis.crypto.subtle, "deriveKey");
    const importSpy = vi.spyOn(globalThis.crypto.subtle, "importKey");
    const bad: unknown[] = [
      { ...env, v: 2 },
      { ...env, kdf: "scrypt" },
      { ...env, iter: 1 },
      { ...env, iter: 999_999_999 },
      { ...env, iter: "600000" },
      { ...env, salt: "!!" },
      { ...env, iv: "AAAA" },
      null,
      "x",
    ];
    for (const b of bad) await rejects(b, "bad-envelope");
    expect(spy).not.toHaveBeenCalled();
    expect(importSpy).not.toHaveBeenCalled();
    spy.mockRestore();
    importSpy.mockRestore();
  });

  it("uses a fresh salt and iv each time", async () => {
    const a: BackupEnvelope = await encryptBackup(PLAIN, PASS);
    const b: BackupEnvelope = await encryptBackup(PLAIN, PASS);
    expect(a.salt).not.toBe(b.salt);
    expect(a.iv).not.toBe(b.iv);
    expect(a.ct).not.toBe(b.ct);
  });

  it("leaks no plaintext or passphrase in the envelope or errors", async () => {
    const env = await encryptBackup(PLAIN, PASS);
    const text = JSON.stringify(env);
    expect(text).not.toContain("Alice");
    expect(text).not.toContain("secret");
    expect(text).not.toContain(PASS);
    expect(Object.keys(env).sort()).toEqual(["ct", "iter", "iv", "kdf", "salt", "v"]);
    const err = await decryptBackup(env, "wrong passphrase 123").catch((e: Error) => e);
    expect(String((err as Error).message)).not.toContain("wrong passphrase");
  });
});
