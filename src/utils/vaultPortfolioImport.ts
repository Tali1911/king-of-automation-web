// Maps portfolio projects to Client Vault drafts; detects services from the tech list and live link.
import { VAULT_CATEGORIES } from '@/components/admin/vault/servicePresets';

export interface PortfolioSource {
  title: string;
  live_url: string | null;
  github_url: string | null;
  technologies: string[] | null;
}

export interface CredentialDraft {
  category: string;
  service: string;
  url: string | null;
  fields: { label: string; env_key?: string; secret: boolean; value?: string; enc?: null }[];
}

export interface ImportDraft {
  client: { name: string };
  project: { name: string; status: 'active'; live_url: string | null };
  credentials: CredentialDraft[];
}

const isHttp = (u?: string | null) => !!u && /^https?:\/\//i.test(u.trim());
const isGitHost = (u?: string | null) => !!u && /github\.com|gitlab\.com|bitbucket\.org/i.test(u);

function starterFields(categoryId: string, fill: Record<string, string> = {}) {
  const preset = VAULT_CATEGORIES.find((c) => c.id === categoryId)?.fields ?? [];
  return preset.map((f) => ({
    label: f.label,
    env_key: f.env_key,
    secret: !!f.secret,
    ...(f.secret ? { enc: null } : { value: fill[f.label] ?? '' }),
  }));
}

export function mapPortfolioProject(p: PortfolioSource): ImportDraft {
  const name = p.title.trim();
  const gh = p.github_url?.trim() || '';
  // Some entries hold the website in the GitHub field; treat a non-git link as the live link.
  const repo = isGitHost(gh) ? gh : '';
  const live = p.live_url?.trim() || (!repo && isHttp(gh) ? gh : '') || null;
  const tech = (p.technologies ?? []).join(' ').toLowerCase();

  const credentials: CredentialDraft[] = [
    { category: 'code', service: 'GitHub', url: null, fields: starterFields('code', { 'Repository link': repo }) },
  ];

  let host: string | null = null;
  try {
    host = live ? new URL(live).hostname : null;
  } catch {
    host = null;
  }
  const netlify = !!host && host.endsWith('netlify.app');
  credentials.push({
    category: 'hosting',
    service: netlify ? 'Netlify' : 'Hosting',
    url: netlify ? 'https://app.netlify.com' : null,
    fields: starterFields('hosting', netlify ? { 'Site / server name': host! } : {}),
  });

  if (tech.includes('supabase')) credentials.push({ category: 'database', service: 'Supabase', url: 'https://supabase.com/dashboard', fields: starterFields('database') });
  if (tech.includes('paystack')) credentials.push({ category: 'payments', service: 'Paystack', url: 'https://dashboard.paystack.com', fields: starterFields('payments') });
  if (tech.includes('resend')) credentials.push({ category: 'email', service: 'Resend', url: 'https://resend.com', fields: starterFields('email') });

  return { client: { name }, project: { name, status: 'active', live_url: live }, credentials };
}

/** Drafts for portfolio projects not yet in the vault (matched by project name, case-insensitive). */
export function planPortfolioImport(portfolio: PortfolioSource[], existingProjectNames: string[]) {
  const taken = new Set(existingProjectNames.map((n) => n.trim().toLowerCase()));
  const drafts: ImportDraft[] = [];
  let skipped = 0;
  for (const p of portfolio) {
    const key = p.title.trim().toLowerCase();
    if (!key || taken.has(key)) {
      skipped++;
      continue;
    }
    taken.add(key);
    drafts.push(mapPortfolioProject(p));
  }
  return { drafts, skipped };
}
