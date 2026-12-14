import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { decryptValue, encryptValue } from '@/utils/vaultCrypto';
import { toEnvKey } from '@/utils/vaultEnv';
import type { VaultCredential, VaultField } from '@/hooks/useClientVault';
import { VAULT_CATEGORIES } from './servicePresets';

interface EditableField {
  label: string;
  env_key: string;
  secret: boolean;
  value: string;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  credential: Partial<VaultCredential> | null;
  vaultKey: CryptoKey;
  onSave: (row: Partial<VaultCredential>) => Promise<unknown>;
}

const presetFields = (categoryId: string): EditableField[] =>
  (VAULT_CATEGORIES.find((c) => c.id === categoryId)?.fields ?? []).map((f) => ({
    label: f.label,
    env_key: f.env_key ?? '',
    secret: !!f.secret,
    value: '',
  }));

export function CredentialDialog({ open, onOpenChange, credential, vaultKey, onSave }: Props) {
  const [category, setCategory] = useState('code');
  const [service, setService] = useState('');
  const [username, setUsername] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [fields, setFields] = useState<EditableField[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const isNew = !credential?.id;

  useEffect(() => {
    if (!open) return;
    const c = credential ?? {};
    const cat = c.category ?? 'code';
    setCategory(cat);
    setService(c.service ?? '');
    setUsername(c.username ?? '');
    setUrl(c.url ?? '');
    setNotes(c.notes ?? '');
    if (!c.id) {
      setFields(presetFields(cat));
      return;
    }
    setLoading(true);
    Promise.all(
      (c.fields ?? []).map(async (f: VaultField) => ({
        label: f.label,
        env_key: f.env_key ?? '',
        secret: f.secret,
        value: f.secret ? (f.enc ? await decryptValue(vaultKey, f.enc).catch(() => '') : '') : f.value ?? '',
      })),
    )
      .then(setFields)
      .finally(() => setLoading(false));
  }, [open, credential, vaultKey]);

  const changeCategory = (cat: string) => {
    setCategory(cat);
    if (isNew && fields.every((f) => !f.value)) setFields(presetFields(cat));
  };

  const updateField = (i: number, patch: Partial<EditableField>) =>
    setFields((fs) => fs.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const stored: VaultField[] = await Promise.all(
        fields
          .filter((f) => f.label.trim())
          .map(async (f) => ({
            label: f.label.trim(),
            env_key: f.env_key.trim() ? toEnvKey(f.env_key) : undefined,
            secret: f.secret,
            ...(f.secret
              ? { enc: f.value ? await encryptValue(vaultKey, f.value) : null }
              : { value: f.value }),
          })),
      );
      await onSave({
        id: credential?.id,
        project_id: credential?.project_id,
        category,
        service: service.trim(),
        username: username || null,
        url: url || null,
        notes: notes || null,
        fields: stored,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const services = VAULT_CATEGORIES.find((c) => c.id === category)?.services ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{isNew ? 'Add credential' : 'Edit credential'}</DialogTitle></DialogHeader>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cr-category">Type</Label>
              <Select value={category} onValueChange={changeCategory}>
                <SelectTrigger id="cr-category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VAULT_CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cr-service">Service</Label>
              <Input id="cr-service" list="cr-service-options" value={service} onChange={(e) => setService(e.target.value)} placeholder={services[0] ?? 'Service name'} required />
              <datalist id="cr-service-options">{services.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cr-username">Login email / username</Label>
              <Input id="cr-username" value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cr-url">Dashboard / login link</Label>
              <Input id="cr-url" value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Details</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setFields((fs) => [...fs, { label: '', env_key: '', secret: false, value: '' }])}>
                <Plus className="h-4 w-4 mr-1" /> Add field
              </Button>
            </div>
            {loading ? (
              <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
            ) : (
              <div className="space-y-3">
                {fields.map((f, i) => (
                  <div key={i} className="rounded-md border p-3 space-y-2">
                    <div className="grid sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
                      <Input aria-label="Field name" placeholder="Field name" value={f.label} onChange={(e) => updateField(i, { label: e.target.value })} />
                      <Input aria-label=".env name (optional)" placeholder=".env name (optional)" value={f.env_key} onChange={(e) => updateField(i, { env_key: e.target.value })} className="font-mono text-xs" />
                      <label className="flex items-center gap-2 text-sm">
                        <Switch checked={f.secret} onCheckedChange={(v) => updateField(i, { secret: v })} aria-label="Secret" /> Secret
                      </label>
                      <Button type="button" variant="ghost" size="icon" onClick={() => setFields((fs) => fs.filter((_, idx) => idx !== i))} aria-label="Remove field">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Input aria-label={`${f.label || 'Field'} value`} type={f.secret ? 'password' : 'text'} autoComplete="off" placeholder="Value" value={f.value} onChange={(e) => updateField(i, { value: e.target.value })} className="font-mono text-sm" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cr-notes">Notes</Label>
            <Textarea id="cr-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving || loading}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save credential
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
