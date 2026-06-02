create table public.sheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  topic text not null,
  columns jsonb not null default '[]'::jsonb,
  rows jsonb not null default '[]'::jsonb,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.sheets to authenticated;
grant all on public.sheets to service_role;
alter table public.sheets enable row level security;
create policy "own sheets select" on public.sheets for select to authenticated using (auth.uid() = user_id);
create policy "own sheets insert" on public.sheets for insert to authenticated with check (auth.uid() = user_id);
create policy "own sheets update" on public.sheets for update to authenticated using (auth.uid() = user_id);
create policy "own sheets delete" on public.sheets for delete to authenticated using (auth.uid() = user_id);
create index sheets_user_created_idx on public.sheets(user_id, created_at desc);