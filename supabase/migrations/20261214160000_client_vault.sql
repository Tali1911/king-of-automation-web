-- Client Vault: admin-only storage of client projects and credentials.
-- Secret field values are encrypted in the browser before they are saved.

create table if not exists public.vault_settings (
  id integer primary key default 1 check (id = 1),
  salt text not null,
  check_iv text not null,
  check_ciphertext text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.vault_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vault_projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.vault_clients(id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active','maintenance','archived')),
  live_url text,
  staging_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vault_credentials (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.vault_projects(id) on delete cascade,
  category text not null default 'other',
  service text not null,
  username text,
  url text,
  fields jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists vault_projects_client_idx on public.vault_projects(client_id);
create index if not exists vault_credentials_project_idx on public.vault_credentials(project_id);

do $$
declare t text;
begin
  foreach t in array array['vault_settings','vault_clients','vault_projects','vault_credentials'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "admins manage %s" on public.%I', t, t);
    execute format(
      'create policy "admins manage %s" on public.%I for all to authenticated using (public.has_role(auth.uid(), ''admin'')) with check (public.has_role(auth.uid(), ''admin''))',
      t, t);
  end loop;
end $$;
