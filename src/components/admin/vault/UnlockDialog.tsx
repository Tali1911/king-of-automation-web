import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createCheckValue, deriveVaultKey, generateSalt, verifyVaultKey } from '@/utils/vaultCrypto';
import type { VaultSettings } from '@/hooks/useClientVault';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: VaultSettings | null;
  onCreateSettings: (s: VaultSettings) => Promise<unknown>;
  onUnlocked: (key: CryptoKey) => void;
}

export function UnlockDialog({ open, onOpenChange, settings, onCreateSettings, onUnlocked }: Props) {
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isSetup = !settings;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (isSetup) {
      if (pass.length < 10) return setError('Use at least 10 characters.');
      if (pass !== confirm) return setError('The two passphrases do not match.');
    }
    setBusy(true);
    try {
      if (isSetup) {
        const salt = generateSalt();
        const key = await deriveVaultKey(pass, salt);
        const check = await createCheckValue(key);
        await onCreateSettings({ salt, check_iv: check.iv, check_ciphertext: check.ct });
        onUnlocked(key);
      } else {
        const key = await deriveVaultKey(pass, settings.salt);
        const ok = await verifyVaultKey(key, { iv: settings.check_iv, ct: settings.check_ciphertext });
        if (!ok) {
          setError('That passphrase is not correct.');
          return;
        }
        onUnlocked(key);
      }
      setPass('');
      setConfirm('');
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{isSetup ? 'Create vault passphrase' : 'Unlock vault'}</DialogTitle>
            <DialogDescription>
              {isSetup
                ? 'Secret values are locked with this passphrase before they are saved. Store it somewhere safe — if it is lost, saved secrets cannot be recovered.'
                : 'Enter your vault passphrase to view, copy and edit secret values.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="vault-pass">Passphrase</Label>
            <Input id="vault-pass" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
          </div>
          {isSetup && (
            <div className="space-y-2">
              <Label htmlFor="vault-pass-confirm">Confirm passphrase</Label>
              <Input id="vault-pass-confirm" type="password" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          )}
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={busy || !pass}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isSetup ? 'Create and unlock' : 'Unlock'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
