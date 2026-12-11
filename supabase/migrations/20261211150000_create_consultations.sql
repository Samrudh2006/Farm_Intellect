-- consultations: farmer asks an expert; expert assigns self and resolves.
-- Columns match the client writes in src/components/consultations/FarmerConsultationForm.tsx
-- and src/pages/expert/ExpertConsultations.tsx.
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  expert_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text not null,
  category text default 'General',
  priority text default 'medium',
  status text default 'pending',
  captcha_verified boolean default false,
  resolution text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists consultations_farmer_idx on public.consultations (farmer_id, created_at desc);
create index if not exists consultations_status_idx on public.consultations (status, created_at desc);

alter table public.consultations enable row level security;

-- helper: is the caller an expert or admin?
create or replace function public.is_consult_expert()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role::text in ('expert', 'admin')
  );
$$;

drop policy if exists "Farmers insert own consultations" on public.consultations;
create policy "Farmers insert own consultations" on public.consultations
  for insert to authenticated with check (auth.uid() = farmer_id);

drop policy if exists "Farmers read own consultations" on public.consultations;
create policy "Farmers read own consultations" on public.consultations
  for select to authenticated using (auth.uid() = farmer_id);

drop policy if exists "Experts read consultations" on public.consultations;
create policy "Experts read consultations" on public.consultations
  for select to authenticated using (public.is_consult_expert());

drop policy if exists "Experts assign and resolve consultations" on public.consultations;
create policy "Experts assign and resolve consultations" on public.consultations
  for update to authenticated
  using (public.is_consult_expert() or auth.uid() = expert_id)
  with check (public.is_consult_expert() or auth.uid() = expert_id);

drop policy if exists "Farmers update own consultations" on public.consultations;
create policy "Farmers update own consultations" on public.consultations
  for update to authenticated
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

drop policy if exists "Farmers delete own consultations" on public.consultations;
create policy "Farmers delete own consultations" on public.consultations
  for delete to authenticated using (auth.uid() = farmer_id);
