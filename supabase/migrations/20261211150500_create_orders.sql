-- orders: merchant creates and advances an order.
-- Columns match src/pages/merchant/MerchantOrders.tsx.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references auth.users(id) on delete cascade,
  crop_name text not null,
  quantity_kg numeric,
  price_per_kg numeric,
  delivery_date date,
  notes text,
  status text default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_merchant_idx on public.orders (merchant_id, created_at desc);

alter table public.orders enable row level security;

create or replace function public.is_merchant()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role::text in ('merchant', 'admin')
  );
$$;

drop policy if exists "Merchants insert own orders" on public.orders;
create policy "Merchants insert own orders" on public.orders
  for insert to authenticated with check (auth.uid() = merchant_id);

drop policy if exists "Merchants read own orders" on public.orders;
create policy "Merchants read own orders" on public.orders
  for select to authenticated using (auth.uid() = merchant_id);

drop policy if exists "Merchant role reads orders" on public.orders;
create policy "Merchant role reads orders" on public.orders
  for select to authenticated using (public.is_merchant());

drop policy if exists "Merchants update own orders" on public.orders;
create policy "Merchants update own orders" on public.orders
  for update to authenticated
  using (auth.uid() = merchant_id or public.is_merchant())
  with check (auth.uid() = merchant_id or public.is_merchant());

drop policy if exists "Merchants delete own orders" on public.orders;
create policy "Merchants delete own orders" on public.orders
  for delete to authenticated using (auth.uid() = merchant_id);
