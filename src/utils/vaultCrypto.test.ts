import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCheckValue, decryptValue, deriveVaultKey, encryptValue, generateSalt, verifyVaultKey } from './vaultCrypto';

test('a secret saved with the passphrase can be read back with it', async () => {
  const salt = generateSalt();
  const key = await deriveVaultKey('correct horse', salt);
  const enc = await encryptValue(key, 'sk_live_123');
  assert.notEqual(enc.ct, 'sk_live_123');
  assert.equal(await decryptValue(key, enc), 'sk_live_123');
});

test('a wrong passphrase does not unlock the vault', async () => {
  const salt = generateSalt();
  const right = await deriveVaultKey('correct horse', salt);
  const wrong = await deriveVaultKey('wrong horse', salt);
  const check = await createCheckValue(right);
  assert.equal(await verifyVaultKey(right, check), true);
  assert.equal(await verifyVaultKey(wrong, check), false);
});
