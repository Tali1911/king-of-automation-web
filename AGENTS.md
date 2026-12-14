# AGENTS.md

- Public site uses a dark theme scoped by `.dark` (wrapper + `<html>` class while public routes mount); admin routes must stay light — never apply dark styles globally. Why: admin UI was not redesigned.
- Tailwind `primary/secondary/muted/accent` resolve to `--brand-*` CSS vars (light = original brand hex, dark = public palette); change colors via those vars, not hex in config. Why: one token drives both themes.
- Legacy light utilities (bg-white, text-gray-*, etc.) are remapped under `.dark` in `src/index.css`; prefer semantic tokens in new markup. Why: restyle without touching page logic.
- R3F/postprocessing/drei elements not in lovable-tagger's skip list (e.g. EffectComposer, Bloom, MeshDistortMaterial) must be created with `createElement`, not JSX. Why: the dev tagger injects `data-lov-*` props that crash three's applyProps.
- 3D scene lives in `src/components/three/`, lazy-loaded, with device/reduced-motion/WebGL fallbacks; the canvas is decorative (aria-hidden, pointer-events none). Why: performance and accessibility.
- FUNCTIONALITY.md is the regression contract for the redesign; keep forms, endpoints and data shapes unchanged.
- Invoice and quotation PDF exports share `billingPdfLayout` for paginated items and totals; reserve space before drawing totals. Why: long documents must not hide amounts beyond the page edge.
- Accounting summaries live in `src/utils/accountingSummary.ts` and use document line items as the amount source; keep currencies grouped and accepted quotes separate from invoice revenue. Why: invoices do not store a header total and converted quotes must not be double-counted.
- Client Vault (`src/components/admin/vault/`) encrypts secret field values in the browser (`src/utils/vaultCrypto.ts`, AES-GCM + PBKDF2 passphrase) before saving; never store or log plaintext secrets or the passphrase. Why: the tables hold client credentials, so a database leak alone must not expose them.
- Vault service types and starter fields live only in `vault/servicePresets.ts`. Why: adding a provider (e.g. Zoho) is a one-place change.
