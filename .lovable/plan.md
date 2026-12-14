# Fill the Client Vault from the Portfolio

Add an **Import from Portfolio** button to the Client Vault. One click creates a vault entry for each of your 9 portfolio projects, filled with what the portfolio already knows. Everything else stays empty for you to edit and save later.

## What each imported project gets
- **Client**: named after the portfolio project (the portfolio has no separate client name), e.g. "Amuse Kenya". Contact details empty.
- **Project**: same name, status Active, live link from the portfolio.
- **Code storage (GitHub)**: repository link filled in where the portfolio has one; login and token empty.
- **Hosting**: added as Netlify when the live link is a netlify.app address (Action Point Follow-up, GPS Community Bond, Law Firm Site); otherwise an empty Hosting entry to fill in.
- **Other services used**, based on each project's technology list, added as empty entries ready for keys:
  - Supabase: Church Management System, GPS Community Bond, cedar empower hands organisation, Amuse Kenya, NafarroSolutions
  - Paystack: Church Management System
  - Resend (email): Church Management System, Amuse Kenya, NafarroSolutions

## Behaviour
- Running the import again skips projects already in the vault (matched by project name), so nothing is duplicated and your edits are never overwritten.
- After the import a message says how many projects were added and skipped.
- The vault must be unlocked first, same as adding any credential.

## Technical details
- Pure mapping helper `src/utils/vaultPortfolioImport.ts`: portfolio project → client, project and credential drafts (service detection by keywords in `technologies` and `live_url` host; preset starter fields from `servicePresets.ts`). Unit test covers: GitHub link mapped, netlify.app → Netlify, Supabase/Paystack/Resend detection, already-imported names skipped.
- Button in `ClientVaultTab.tsx` reads portfolio projects via the existing `usePortfolioProjects` hook and inserts through `useClientVault` (insert returning id so projects/credentials link to the new client).
- Data fix `NafarroSolutions`: its website address is stored in the GitHub field and the live link is empty; the import will put `nafarrosolutions.com` as the live link and leave GitHub empty.
