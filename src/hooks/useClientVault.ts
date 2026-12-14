import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { EncryptedValue } from '@/utils/vaultCrypto';
import { planPortfolioImport } from '@/utils/vaultPortfolioImport';

export type VaultProjectStatus = 'active' | 'maintenance' | 'archived';

export interface VaultClient {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at?: string;
}

export interface VaultProject {
  id: string;
  client_id: string;
  name: string;
  status: VaultProjectStatus;
  live_url: string | null;
  staging_url: string | null;
  notes: string | null;
}

/** A credential field: plain `value` when not secret, encrypted `enc` when secret. */
export interface VaultField {
  label: string;
  env_key?: string;
  secret: boolean;
  value?: string;
  enc?: EncryptedValue | null;
}

export interface VaultCredential {
  id: string;
  project_id: string;
  category: string;
  service: string;
  username: string | null;
  url: string | null;
  fields: VaultField[];
  notes: string | null;
}

export interface VaultSettings {
  salt: string;
  check_iv: string;
  check_ciphertext: string;
}

const db = supabase as any;
const KEY = ['client-vault'];

type Table = 'vault_clients' | 'vault_projects' | 'vault_credentials';

export function useClientVault() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const vault = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const [c, p, cr, s] = await Promise.all([
        db.from('vault_clients').select('*').order('name'),
        db.from('vault_projects').select('*').order('name'),
        db.from('vault_credentials').select('*').order('service'),
        db.from('vault_settings').select('*').eq('id', 1).maybeSingle(),
      ]);
      for (const r of [c, p, cr, s]) if (r.error) throw r.error;
      return {
        clients: (c.data || []) as VaultClient[],
        projects: (p.data || []) as VaultProject[],
        credentials: ((cr.data || []) as VaultCredential[]).map((x) => ({ ...x, fields: x.fields || [] })),
        settings: (s.data || null) as VaultSettings | null,
      };
    },
  });

  const onError = (e: any) => toast({ title: 'Could not save', description: e?.message, variant: 'destructive' });

  const save = useMutation({
    mutationFn: async ({ table, row }: { table: Table; row: Record<string, any> }) => {
      const { id, ...rest } = row;
      const payload = { ...rest, updated_at: new Date().toISOString() };
      const res = id
        ? await db.from(table).update(payload).eq('id', id)
        : await db.from(table).insert(payload);
      if (res.error) throw res.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast({ title: 'Saved' });
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: async ({ table, id }: { table: Table; id: string }) => {
      const res = await db.from(table).delete().eq('id', id);
      if (res.error) throw res.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast({ title: 'Deleted' });
    },
    onError,
  });

  const initSettings = useMutation({
    mutationFn: async (s: VaultSettings) => {
      const res = await db.from('vault_settings').insert({ id: 1, ...s });
      if (res.error) throw res.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    onError,
  });

  const importPortfolio = useMutation({
    mutationFn: async () => {
      const [pf, existing] = await Promise.all([
        db.from('portfolio_projects').select('title, live_url, github_url, technologies').order('display_order'),
        db.from('vault_projects').select('name'),
      ]);
      if (pf.error) throw pf.error;
      if (existing.error) throw existing.error;
      const { drafts, skipped } = planPortfolioImport(pf.data || [], (existing.data || []).map((r: any) => r.name));
      for (const d of drafts) {
        const c = await db.from('vault_clients').insert(d.client).select('id').single();
        if (c.error) throw c.error;
        const pr = await db.from('vault_projects').insert({ ...d.project, client_id: c.data.id }).select('id').single();
        if (pr.error) throw pr.error;
        const cr = await db.from('vault_credentials').insert(d.credentials.map((x) => ({ ...x, project_id: pr.data.id })));
        if (cr.error) throw cr.error;
      }
      return { added: drafts.length, skipped };
    },
    onSuccess: ({ added, skipped }) => {
      qc.invalidateQueries({ queryKey: KEY });
      toast({ title: `Imported ${added} project${added === 1 ? '' : 's'}`, description: skipped ? `${skipped} already in the vault were skipped.` : undefined });
    },
    onError: (e: any) => {
      qc.invalidateQueries({ queryKey: KEY });
      onError(e);
    },
  });

  return {
    importPortfolio,
    clients: vault.data?.clients ?? [],
    projects: vault.data?.projects ?? [],
    credentials: vault.data?.credentials ?? [],
    settings: vault.data?.settings ?? null,
    isLoading: vault.isLoading,
    isError: vault.isError,
    error: vault.error as Error | null,
    save,
    remove,
    initSettings,
  };
}
