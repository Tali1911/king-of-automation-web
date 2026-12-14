import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEnvFile, toEnvKey } from './vaultEnv';

test('builds env lines only for fields with an env name and a value', () => {
  const out = buildEnvFile([
    {
      service: 'Paystack',
      fields: [
        { label: 'Public key', env_key: 'PAYSTACK_PUBLIC_KEY', value: 'pk_test_1' },
        { label: 'Secret key', env_key: 'PAYSTACK_SECRET_KEY', value: 'sk test "x"' },
        { label: 'Account email', value: 'me@x.com' },
        { label: 'Webhook', env_key: 'WEBHOOK', value: '' },
      ],
    },
    { service: 'Zoho Mail', fields: [{ label: 'SMTP host', env_key: 'smtp host', value: 'smtp.zoho.com' }] },
  ]);
  assert.equal(
    out,
    '# Paystack\nPAYSTACK_PUBLIC_KEY=pk_test_1\nPAYSTACK_SECRET_KEY="sk test \\"x\\""\n\n# Zoho Mail\nSMTP_HOST=smtp.zoho.com\n',
  );
});

test('turns labels into env names', () => {
  assert.equal(toEnvKey('Secret key'), 'SECRET_KEY');
});
