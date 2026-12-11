-- notification_preferences: one row per user holding the alert toggles.
-- Columns match what the client reads and writes:
--   src/components/notifications/NotificationCenter.tsx selects and upserts
--   crop_enabled, weather_enabled, market_enabled, push_enabled keyed on user_id,
--   and src/hooks/usePushNotifications.tsx selects push_enabled.
-- Every authenticated page was logging a 404 for this table before it existed.
create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  crop_enabled boolean not null default true,
  weather_enabled boolean not null default true,
  market_enabled boolean not null default true,
  push_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

-- Each user reads and writes only their own row. The client upserts with
-- onConflict: "user_id", so insert and update both have to be allowed.
drop policy if exists "Users read own notification preferences" on public.notification_preferences;
create policy "Users read own notification preferences" on public.notification_preferences
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users insert own notification preferences" on public.notification_preferences;
create policy "Users insert own notification preferences" on public.notification_preferences
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update own notification preferences" on public.notification_preferences;
create policy "Users update own notification preferences" on public.notification_preferences
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Keep updated_at honest on every write.
create or replace function public.touch_notification_preferences()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notification_preferences_touch on public.notification_preferences;
create trigger notification_preferences_touch
  before update on public.notification_preferences
  for each row execute function public.touch_notification_preferences();
