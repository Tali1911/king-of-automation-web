import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, ExternalLink, FileCode, Loader2, Lock, LockOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useClientVault, VaultClient, VaultCredential, VaultProject } from '@/hooks/useClientVault';
import { decryptValue } from '@/utils/vaultCrypto';
import { buildEnvFile } from '@/utils/vaultEnv';
import { UnlockDialog } from './UnlockDialog';
import { ClientDialog, ProjectDialog } from './RecordDialogs';
import { CredentialDialog } from './CredentialDialog';
import { FieldValue } from './SecretValue';
import { categoryLabel } from './servicePresets';

type Pending = { table: 'vault_clients' | 'vault_projects' | 'vault_credentials'; id: string; label: string } | null;

const statusStyle: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  maintenance: 'bg-amber-100 text-amber-800',
  archived: 'bg-gray-100 text-gray-700',
};

export function ClientVaultTab() {
  const { toast } = useToast();
  const { clients, projects, credentials, settings, isLoading, isError, error, save, remove, initSettings, importPortfolio } = useClientVault();
  const [params, setParams] = useSearchParams();
  const query = params.get('vault_q') ?? '';
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [afterUnlock, setAfterUnlock] = useState<(() => void) | null>(null);
  const [clientEdit, setClientEdit] = useState<Partial<VaultClient> | null>(null);
  const [projectEdit, setProjectEdit] = useState<Partial<VaultProject> | null>(null);
  const [credEdit, setCredEdit] = useState<Partial<VaultCredential> | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  // Latest key for actions queued behind the unlock dialog.
  const vaultKeyRef = useRef<CryptoKey | null>(null);
  vaultKeyRef.current = vaultKey;

  const setQuery = (v: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (v) next.set('vault_q', v); else next.delete('vault_q');
      return next;
    }, { replace: true });

  const requireUnlock = (fn: () => void) => {
    if (vaultKey) return fn();
    setAfterUnlock(() => fn);
    setUnlockOpen(true);
  };

  const visibleClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const hay = [c.name, c.contact_name, c.email];
      projects.filter((p) => p.client_id === c.id).forEach((p) => {
        hay.push(p.name, p.live_url);
        credentials.filter((cr) => cr.project_id === p.id).forEach((cr) => hay.push(cr.service, categoryLabel(cr.category), cr.username));
      });
      return hay.some((h) => h?.toLowerCase().includes(q));
    });
  }, [clients, projects, credentials, query]);

  const copyEnv = (project: VaultProject) =>
    requireUnlock(async () => {
      try {
        const key = vaultKeyRef.current!;
        const creds = credentials.filter((c) => c.project_id === project.id);
        const decrypted = await Promise.all(
          creds.map(async (c) => ({
            service: c.service,
            fields: await Promise.all(
              c.fields.map(async (f) => ({
                label: f.label,
                env_key: f.env_key,
                value: f.secret ? (f.enc ? await decryptValue(key, f.enc) : '') : f.value ?? '',
              })),
            ),
          })),
        );
        const env = buildEnvFile(decrypted);
        if (!env) return toast({ title: 'No .env fields', description: 'Give fields a .env name to include them.' });
        await navigator.clipboard.writeText(env);
        toast({ title: '.env copied', description: `${project.name} environment copied to clipboard.` });
      } catch {
        toast({ title: 'Could not build .env', variant: 'destructive' });
      }
    });

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="py-8 text-center space-y-2">
          <p className="font-medium">The Client Vault could not load.</p>
          <p className="text-sm text-muted-foreground">
            {/relation|does not exist|schema cache/i.test(error?.message ?? '')
              ? 'The vault tables have not been created yet. Run the Client Vault SQL first.'
              : error?.message}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">Client Vault</h2>
          <p className="text-sm text-muted-foreground">Accounts, links and credentials for every client project. Only admins can see this.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {vaultKey ? (
            <Button variant="outline" onClick={() => setVaultKey(null)}><LockOpen className="h-4 w-4 mr-2" />Lock vault</Button>
          ) : (
            <Button variant="outline" onClick={() => setUnlockOpen(true)}><Lock className="h-4 w-4 mr-2" />{settings ? 'Unlock vault' : 'Set up passphrase'}</Button>
          )}
          <Button variant="outline" disabled={importPortfolio.isPending} onClick={() => requireUnlock(() => importPortfolio.mutate())}>
            {importPortfolio.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}Import from Portfolio
          </Button>
          <Button onClick={() => setClientEdit({})}><Plus className="h-4 w-4 mr-2" />Add client</Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input aria-label="Search vault" placeholder="Search client, project or service (e.g. Zoho)" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
      </div>

      {visibleClients.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">
          {clients.length ? 'No clients match your search.' : 'No clients yet. Add your first client to start the vault.'}
        </CardContent></Card>
      ) : (
        <div className="space-y-4">
          {visibleClients.map((client) => {
            const clientProjects = projects.filter((p) => p.client_id === client.id);
            return (
              <Card key={client.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                  <div className="min-w-0">
                    <CardTitle className="text-lg">{client.name}</CardTitle>
                    <p className="text-sm text-muted-foreground break-words">
                      {[client.contact_name, client.email, client.phone].filter(Boolean).join(' · ') || 'No contact details'}
                    </p>
                    {client.notes && <p className="text-sm mt-1 whitespace-pre-wrap">{client.notes}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="outline" size="sm" onClick={() => setProjectEdit({ client_id: client.id })}><Plus className="h-4 w-4 mr-1" />Project</Button>
                    <Button variant="ghost" size="icon" onClick={() => setClientEdit(client)} aria-label={`Edit ${client.name}`}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setPending({ table: 'vault_clients', id: client.id, label: `${client.name} and all its projects and credentials` })} aria-label={`Delete ${client.name}`}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {clientProjects.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No projects yet.</p>
                  ) : (
                    <Accordion type="multiple" className="border rounded-md">
                      {clientProjects.map((project) => {
                        const creds = credentials.filter((c) => c.project_id === project.id);
                        return (
                          <AccordionItem key={project.id} value={project.id} className="px-4">
                            <AccordionTrigger className="hover:no-underline">
                              <span className="flex items-center gap-3 text-left">
                                <span className="font-medium">{project.name}</span>
                                <Badge className={statusStyle[project.status]} variant="secondary">{project.status}</Badge>
                                <span className="text-xs text-muted-foreground">{creds.length} credential{creds.length === 1 ? '' : 's'}</span>
                              </span>
                            </AccordionTrigger>
                            <AccordionContent className="space-y-4">
                              <div className="flex flex-wrap items-center gap-3 text-sm">
                                {project.live_url && <a href={project.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline">Live <ExternalLink className="h-3 w-3" /></a>}
                                {project.staging_url && <a href={project.staging_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary underline">Staging <ExternalLink className="h-3 w-3" /></a>}
                                <div className="ml-auto flex flex-wrap gap-1">
                                  <Button variant="outline" size="sm" onClick={() => requireUnlock(() => setCredEdit({ project_id: project.id }))}><Plus className="h-4 w-4 mr-1" />Credential</Button>
                                  <Button variant="outline" size="sm" onClick={() => copyEnv(project)}><FileCode className="h-4 w-4 mr-1" />Copy as .env</Button>
                                  <Button variant="ghost" size="icon" onClick={() => setProjectEdit(project)} aria-label={`Edit ${project.name}`}><Pencil className="h-4 w-4" /></Button>
                                  <Button variant="ghost" size="icon" onClick={() => setPending({ table: 'vault_projects', id: project.id, label: `${project.name} and its credentials` })} aria-label={`Delete ${project.name}`}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                              </div>
                              {project.notes && <p className="text-sm whitespace-pre-wrap">{project.notes}</p>}
                              {creds.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No credentials saved for this project.</p>
                              ) : (
                                <div className="grid gap-3 lg:grid-cols-2">
                                  {creds.map((cred) => (
                                    <div key={cred.id} className="rounded-md border p-3 space-y-2">
                                      <div className="flex items-start justify-between gap-2">
                                        <div>
                                          <p className="font-medium">{cred.service}</p>
                                          <p className="text-xs text-muted-foreground">{categoryLabel(cred.category)}</p>
                                        </div>
                                        <div className="flex gap-1">
                                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => requireUnlock(() => setCredEdit(cred))} aria-label={`Edit ${cred.service}`}><Pencil className="h-4 w-4" /></Button>
                                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPending({ table: 'vault_credentials', id: cred.id, label: cred.service })} aria-label={`Delete ${cred.service}`}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                      </div>
                                      <dl className="text-sm space-y-1">
                                        {cred.username && <div className="flex gap-2"><dt className="text-muted-foreground shrink-0">Login:</dt><dd className="break-all">{cred.username}</dd></div>}
                                        {cred.url && <div className="flex gap-2"><dt className="text-muted-foreground shrink-0">Link:</dt><dd className="break-all"><a href={cred.url} target="_blank" rel="noreferrer" className="text-primary underline">{cred.url}</a></dd></div>}
                                        {cred.fields.filter((f) => (f.secret ? !!f.enc : !!f.value)).map((f, i) => (
                                          <div key={i} className="flex gap-2 items-center">
                                            <dt className="text-muted-foreground shrink-0">{f.label}:</dt>
                                            <dd className="min-w-0"><FieldValue field={f} vaultKey={vaultKey} /></dd>
                                          </div>
                                        ))}
                                      </dl>
                                      {cred.notes && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{cred.notes}</p>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <UnlockDialog
        open={unlockOpen}
        onOpenChange={(o) => { setUnlockOpen(o); if (!o) setAfterUnlock(null); }}
        settings={settings}
        onCreateSettings={(s) => initSettings.mutateAsync(s)}
        onUnlocked={(key) => {
          setVaultKey(key);
          vaultKeyRef.current = key;
          const next = afterUnlock;
          setAfterUnlock(null);
          if (next) setTimeout(next, 0);
        }}
      />
      <ClientDialog open={!!clientEdit} onOpenChange={(o) => !o && setClientEdit(null)} client={clientEdit} onSave={(row) => save.mutateAsync({ table: 'vault_clients', row })} />
      <ProjectDialog open={!!projectEdit} onOpenChange={(o) => !o && setProjectEdit(null)} project={projectEdit} onSave={(row) => save.mutateAsync({ table: 'vault_projects', row })} />
      {vaultKey && (
        <CredentialDialog open={!!credEdit} onOpenChange={(o) => !o && setCredEdit(null)} credential={credEdit} vaultKey={vaultKey} onSave={(row) => save.mutateAsync({ table: 'vault_credentials', row })} />
      )}
      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete permanently?</AlertDialogTitle>
            <AlertDialogDescription>This removes {pending?.label}. It cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (pending) remove.mutate({ table: pending.table, id: pending.id }); setPending(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
