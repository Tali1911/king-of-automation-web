// Browser-side encryption for Client Vault secret values (AES-GCM, PBKDF2 key).
export interface EncryptedValue {
  iv: string;
  ct: string;
}

const ITERATIONS = 250_000;
const CHECK_TEXT = 'nafarro-vault-check';

const toB64 = (bytes: Uint8Array) => {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export function generateSalt(): string {
  return toB64(crypto.getRandomValues(new Uint8Array(16)));
}

export async function deriveVaultKey(passphrase: string, salt: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptValue(key: CryptoKey, plain: string): Promise<EncryptedValue> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  return { iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
}

export async function decryptValue(key: CryptoKey, enc: EncryptedValue): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(enc.iv) }, key, fromB64(enc.ct));
  return new TextDecoder().decode(plain);
}

export async function createCheckValue(key: CryptoKey): Promise<EncryptedValue> {
  return encryptValue(key, CHECK_TEXT);
}

/** True when the key derived from the entered passphrase decrypts the stored check value. */
export async function verifyVaultKey(key: CryptoKey, check: EncryptedValue): Promise<boolean> {
  try {
    return (await decryptValue(key, check)) === CHECK_TEXT;
  } catch {
    return false;
  }
}
