# Client Vault (admin only)

A new **Client Vault** tab under Content Management, next to Quotations, Invoices and Accounting, where you keep each client's projects and the accounts and credentials used to build them.

## What you can do
- Add a client: company name, contact person, email, phone, notes.
- Add one or more projects per client: project name, status (Active, Maintenance, Archived), live link, staging link, notes.
- Add credentials to each project, grouped by type:
  - **Code storage**: GitHub, GitLab, Bitbucket (account, repository link, branch, access token)
  - **Hosting**: Netlify, Vercel, cPanel, VPS (login email, dashboard link, password)
  - **Database / backend**: Supabase, Firebase (project link, project ID, keys, connection string)
  - **Payments**: Paystack, M-Pesa / Daraja, Flutterwave, PayPal (account email, public key, secret key, webhook secret)
  - **Email providers**: Zoho Mail, Google Workspace, Microsoft 365, Resend, cPanel mail (admin login, mailbox addresses, SMTP/IMAP settings, app passwords, API key)
  - **Domain & DNS**: Namecheap, Cloudflare, GoDaddy, KENIC registrars (login, nameservers, renewal date)
  - **Other**: any service with free-form name, fields and notes
- Each credential has: service, login email/username, URL, any number of named fields (e.g. "Secret key"), and notes. Fields can be marked secret.
- Secret values show as dots, with Show and Copy buttons.
- Search by client, project or service (e.g. every project on Netlify or using Zoho).
- "Copy as .env" button per project that builds an environment file from its saved fields.
- Edit and delete clients, projects and credentials, with a confirmation before deleting.

## Security
- Only signed-in admins can see or change anything in the vault; visitors and other roles get nothing.
- Secret values are encrypted in your browser with a vault passphrase before saving, so the stored data is unreadable without it. You unlock the vault once per session. If the passphrase is forgotten, the secret values cannot be recovered (non-secret details remain readable).
- The vault never appears on the public site.

## Technical details
- Tables: `vault_clients`, `vault_projects` (FK client, on delete cascade), `vault_credentials` (FK project, cascade; `category`, `service`, `username`, `url`, `fields jsonb` = array of `{label, value, secret, env_key}`, `notes`, timestamps).
- RLS on all three: select/insert/update/delete only where `public.has_role(auth.uid(), 'admin')`; no anon grants.
- Encryption: Web Crypto AES-GCM, key derived with PBKDF2 (SHA-256, 250k iterations) from the passphrase plus a per-vault salt stored in a `vault_settings` row along with an encrypted check value to validate the passphrase. Secret field values stored as `{iv, ciphertext}`; key held in memory only.
- Files: `src/hooks/useClientVault.ts` (React Query CRUD), `src/utils/vaultCrypto.ts` (+ test: round-trip and wrong-passphrase rejection), `src/utils/vaultEnv.ts` (+ test for .env output), `src/components/admin/vault/*` (list, client/project/credential editors, unlock dialog), new tab in `AdminContentPage.tsx`.
- Service presets live in one list so new providers (like Zoho) are added in one place.
- Migration SQL file added; since direct migration writes were blocked before, the SQL will also be provided for you to run if needed.
- Admin stays on the light theme.

## Optional ideas
- Reminder badges for domain/hosting renewal dates.
- Link a vault client to their quotations and invoices.
