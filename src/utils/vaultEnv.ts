// Builds a .env snippet from Client Vault credentials whose secret values are already decrypted.
export interface EnvSourceField {
  label: string;
  env_key?: string;
  value: string;
}
export interface EnvSourceCredential {
  service: string;
  fields: EnvSourceField[];
}

export function toEnvKey(label: string): string {
  return label
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function formatValue(value: string): string {
  if (/^[A-Za-z0-9_./:@+-]*$/.test(value)) return value;
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
}

export function buildEnvFile(credentials: EnvSourceCredential[]): string {
  const blocks: string[] = [];
  for (const cred of credentials) {
    const lines = cred.fields
      .filter((f) => f.env_key && f.env_key.trim() && f.value !== '')
      .map((f) => `${toEnvKey(f.env_key!)}=${formatValue(f.value)}`);
    if (lines.length) blocks.push([`# ${cred.service}`, ...lines].join('\n'));
  }
  return blocks.join('\n\n') + (blocks.length ? '\n' : '');
}
