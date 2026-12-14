import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { VaultClient, VaultProject } from '@/hooks/useClientVault';

type Draft = Record<string, any>;

function useDraft(open: boolean, initial: Draft) {
  const [draft, setDraft] = useState<Draft>(initial);
  useEffect(() => {
    if (open) setDraft(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));
  return { draft, setDraft, set };
}

function TextField({ id, label, value, onChange, type = 'text', required }: any) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value ?? ''} onChange={onChange} required={required} />
    </div>
  );
}

interface ClientProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  client: Partial<VaultClient> | null;
  onSave: (row: Partial<VaultClient>) => Promise<unknown>;
}

export function ClientDialog({ open, onOpenChange, client, onSave }: ClientProps) {
  const { draft, set } = useDraft(open, client ?? {});
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ id: draft.id, name: draft.name, contact_name: draft.contact_name || null, email: draft.email || null, phone: draft.phone || null, notes: draft.notes || null });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{draft.id ? 'Edit client' : 'Add client'}</DialogTitle></DialogHeader>
          <TextField id="vc-name" label="Client / company name" value={draft.name} onChange={set('name')} required />
          <TextField id="vc-contact" label="Contact person" value={draft.contact_name} onChange={set('contact_name')} />
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField id="vc-email" label="Email" type="email" value={draft.email} onChange={set('email')} />
            <TextField id="vc-phone" label="Phone" value={draft.phone} onChange={set('phone')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vc-notes">Notes</Label>
            <Textarea id="vc-notes" value={draft.notes ?? ''} onChange={set('notes')} rows={3} />
          </div>
          <DialogFooter><Button type="submit">Save client</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface ProjectProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  project: Partial<VaultProject> | null;
  onSave: (row: Partial<VaultProject>) => Promise<unknown>;
}

export function ProjectDialog({ open, onOpenChange, project, onSave }: ProjectProps) {
  const { draft, setDraft, set } = useDraft(open, { status: 'active', ...(project ?? {}) });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({ id: draft.id, client_id: draft.client_id, name: draft.name, status: draft.status, live_url: draft.live_url || null, staging_url: draft.staging_url || null, notes: draft.notes || null });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{draft.id ? 'Edit project' : 'Add project'}</DialogTitle></DialogHeader>
          <TextField id="vp-name" label="Project name" value={draft.name} onChange={set('name')} required />
          <div className="space-y-1.5">
            <Label htmlFor="vp-status">Status</Label>
            <Select value={draft.status} onValueChange={(v) => setDraft((d) => ({ ...d, status: v }))}>
              <SelectTrigger id="vp-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <TextField id="vp-live" label="Live link" value={draft.live_url} onChange={set('live_url')} />
          <TextField id="vp-staging" label="Staging link" value={draft.staging_url} onChange={set('staging_url')} />
          <div className="space-y-1.5">
            <Label htmlFor="vp-notes">Notes</Label>
            <Textarea id="vp-notes" value={draft.notes ?? ''} onChange={set('notes')} rows={3} />
          </div>
          <DialogFooter><Button type="submit">Save project</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
