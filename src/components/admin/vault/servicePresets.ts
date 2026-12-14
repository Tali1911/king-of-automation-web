// Single list of Client Vault credential categories, services and their starter fields.
export interface PresetField {
  label: string;
  env_key?: string;
  secret?: boolean;
}

export interface VaultCategory {
  id: string;
  label: string;
  services: string[];
  fields: PresetField[];
}

export const VAULT_CATEGORIES: VaultCategory[] = [
  {
    id: 'code',
    label: 'Code storage',
    services: ['GitHub', 'GitLab', 'Bitbucket'],
    fields: [
      { label: 'Repository link' },
      { label: 'Branch' },
      { label: 'Password', secret: true },
      { label: 'Access token', env_key: 'GIT_TOKEN', secret: true },
    ],
  },
  {
    id: 'hosting',
    label: 'Hosting',
    services: ['Netlify', 'Vercel', 'cPanel', 'VPS'],
    fields: [{ label: 'Site / server name' }, { label: 'Password', secret: true }, { label: 'Deploy token', secret: true }],
  },
  {
    id: 'database',
    label: 'Database / backend',
    services: ['Supabase', 'Firebase'],
    fields: [
      { label: 'Project ID' },
      { label: 'Project URL', env_key: 'SUPABASE_URL' },
      { label: 'Anon / public key', env_key: 'SUPABASE_ANON_KEY' },
      { label: 'Service role key', env_key: 'SUPABASE_SERVICE_ROLE_KEY', secret: true },
      { label: 'Database password', secret: true },
      { label: 'Connection string', env_key: 'DATABASE_URL', secret: true },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    services: ['Paystack', 'M-Pesa / Daraja', 'Flutterwave', 'PayPal'],
    fields: [
      { label: 'Public key', env_key: 'PAYMENT_PUBLIC_KEY' },
      { label: 'Secret key', env_key: 'PAYMENT_SECRET_KEY', secret: true },
      { label: 'Webhook secret', env_key: 'PAYMENT_WEBHOOK_SECRET', secret: true },
      { label: 'Password', secret: true },
    ],
  },
  {
    id: 'email',
    label: 'Email provider',
    services: ['Zoho Mail', 'Google Workspace', 'Microsoft 365', 'Resend', 'cPanel mail'],
    fields: [
      { label: 'Admin password', secret: true },
      { label: 'Mailbox addresses' },
      { label: 'SMTP host', env_key: 'SMTP_HOST' },
      { label: 'SMTP port', env_key: 'SMTP_PORT' },
      { label: 'IMAP host' },
      { label: 'App password', env_key: 'SMTP_PASSWORD', secret: true },
      { label: 'API key', env_key: 'EMAIL_API_KEY', secret: true },
    ],
  },
  {
    id: 'domain',
    label: 'Domain & DNS',
    services: ['Namecheap', 'Cloudflare', 'GoDaddy', 'KENIC registrar'],
    fields: [{ label: 'Domain' }, { label: 'Password', secret: true }, { label: 'Nameservers' }, { label: 'Renewal date' }],
  },
  { id: 'other', label: 'Other', services: [], fields: [{ label: 'Password', secret: true }] },
];

export const categoryLabel = (id: string) => VAULT_CATEGORIES.find((c) => c.id === id)?.label ?? 'Other';
