-- The client writes an audit row on every sign-in (src/lib/authUtils.ts) and on
-- every security event (src/lib/securityMonitoring.ts). The table never existed
-- in the project, so each write failed with PGRST205. Columns are exactly what
-- those two call sites send.
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_user_created_idx on public.audit_logs (user_id, created_at desc);

alter table public.audit_logs enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='audit_logs' and policyname='insert own audit rows') then
    create policy "insert own audit rows" on public.audit_logs
      for insert to authenticated with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='audit_logs' and policyname='read own audit rows') then
    create policy "read own audit rows" on public.audit_logs
      for select to authenticated using (auth.uid() = user_id);
  end if;
end $$;
