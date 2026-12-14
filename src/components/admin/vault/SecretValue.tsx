import { useState } from 'react';
import { Copy, Eye, EyeOff, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { decryptValue } from '@/utils/vaultCrypto';
import type { VaultField } from '@/hooks/useClientVault';

export function FieldValue({ field, vaultKey }: { field: VaultField; vaultKey: CryptoKey | null }) {
  const { toast } = useToast();
  const [shown, setShown] = useState<string | null>(null);

  const read = async () => {
    if (!field.secret) return field.value ?? '';
    if (!field.enc || !vaultKey) return null;
    return decryptValue(vaultKey, field.enc);
  };

  const copy = async () => {
    try {
      const v = await read();
      if (v == null) return;
      await navigator.clipboard.writeText(v);
      toast({ title: `${field.label} copied` });
    } catch {
      toast({ title: 'Could not read this value', variant: 'destructive' });
    }
  };

  const toggle = async () => {
    if (shown != null) return setShown(null);
    try {
      setShown(await read());
    } catch {
      toast({ title: 'Could not read this value', variant: 'destructive' });
    }
  };

  const empty = field.secret ? !field.enc : !field.value;
  if (empty) return <span className="text-muted-foreground">—</span>;

  if (field.secret && !vaultKey) {
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Lock className="h-3.5 w-3.5" /> Locked
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 min-w-0">
      <span className="font-mono text-sm break-all">
        {field.secret ? (shown ?? '••••••••') : field.value}
      </span>
      {field.secret && (
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={toggle} aria-label={shown != null ? `Hide ${field.label}` : `Show ${field.label}`}>
          {shown != null ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </Button>
      )}
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={copy} aria-label={`Copy ${field.label}`}>
        <Copy className="h-3.5 w-3.5" />
      </Button>
    </span>
  );
}
