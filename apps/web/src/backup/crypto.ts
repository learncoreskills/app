/** Passphrase encryption for the gist backup (spec 090). WebCrypto only: PBKDF2-SHA256 + AES-256-GCM. */

export const BACKUP_VERSION = 1;
export const BACKUP_KDF = "PBKDF2-SHA256";
export const BACKUP_ITERATIONS = 600_000;
export const MIN_ITERATIONS = 100_000;
export const MAX_ITERATIONS = 2_000_000;
export const MIN_PASSPHRASE_LENGTH = 12;
const AAD = "lcs-backup-v1";
const SALT_BYTES = 16;
const IV_BYTES = 12;

export interface BackupEnvelope {
  v: 1;
  kdf: "PBKDF2-SHA256";
  iter: number;
  salt: string;
  iv: string;
  ct: string;
}

export type DecryptFailure = "bad-envelope" | "wrong-passphrase-or-tampered";

export class BackupCryptoError extends Error {
  readonly reason: DecryptFailure;
  constructor(reason: DecryptFailure) {
    super(reason); // never includes data or passphrase
    this.name = "BackupCryptoError";
    this.reason = reason;
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array | null {
  if (typeof text !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(text) || text.length % 4 !== 0) return null;
  try {
    const binary = atob(text);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function deriveKey(passphrase: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const material = await subtle.importKey("raw", new TextEncoder().encode(passphrase.normalize("NFKC")), "PBKDF2", false, [
    "deriveKey",
  ]);
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptBackup(plaintext: string, passphrase: string): Promise<BackupEnvelope> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) throw new Error("passphrase-too-short");
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(passphrase, salt, BACKUP_ITERATIONS);
  const ct = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource, additionalData: new TextEncoder().encode(AAD) },
    key,
    new TextEncoder().encode(plaintext),
  );
  return {
    v: BACKUP_VERSION,
    kdf: BACKUP_KDF,
    iter: BACKUP_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ct: toBase64(new Uint8Array(ct)),
  };
}

/** Validates the envelope's shape and parameters. Runs before any key derivation. */
function checkEnvelope(envelope: unknown): { salt: Uint8Array; iv: Uint8Array; ct: Uint8Array; iter: number } {
  if (typeof envelope !== "object" || envelope === null) throw new BackupCryptoError("bad-envelope");
  const e = envelope as Record<string, unknown>;
  if (e.v !== BACKUP_VERSION || e.kdf !== BACKUP_KDF) throw new BackupCryptoError("bad-envelope");
  const iter = e.iter;
  if (typeof iter !== "number" || !Number.isInteger(iter) || iter < MIN_ITERATIONS || iter > MAX_ITERATIONS) {
    throw new BackupCryptoError("bad-envelope");
  }
  const salt = fromBase64(e.salt as string);
  const iv = fromBase64(e.iv as string);
  const ct = fromBase64(e.ct as string);
  if (!salt || !iv || !ct || salt.length !== SALT_BYTES || iv.length !== IV_BYTES || ct.length < 16) {
    throw new BackupCryptoError("bad-envelope");
  }
  return { salt, iv, ct, iter };
}

export async function decryptBackup(envelope: unknown, passphrase: string): Promise<string> {
  const { salt, iv, ct, iter } = checkEnvelope(envelope);
  const key = await deriveKey(passphrase, salt, iter);
  try {
    const plain = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource, additionalData: new TextEncoder().encode(AAD) },
      key,
      ct as BufferSource,
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new BackupCryptoError("wrong-passphrase-or-tampered");
  }
}
