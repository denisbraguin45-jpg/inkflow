-- INKFLOW — esquema Postgres/Supabase com Row Level Security.
-- O app local do beta usa Prisma + SQLite e aplica studio_id em todas as consultas.
-- Para migrar: troque o provider do Prisma para "postgresql", aponte DATABASE_URL para o
-- Postgres do Supabase e rode este arquivo no SQL Editor (ou use as migrations do Prisma).
-- A página pública do cliente NÃO consulta estas tabelas com a chave anon:
-- a rota de servidor valida o token opaco e usa a service role.

create extension if not exists pgcrypto;

create table if not exists studios (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  whatsapp text not null default '',
  plan text not null default 'founder',
  created_at timestamptz not null default now()
);

create table if not exists studio_members (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null references studios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (studio_id, user_id)
);

create table if not exists clients (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null references studios(id) on delete cascade,
  name text not null,
  whatsapp text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists tattoo_assets (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null references studios(id) on delete cascade,
  name text not null,
  category text not null default 'Sem categoria',
  favorite boolean not null default false,
  file_name text not null,
  mime text not null,
  size integer not null default 0,
  width integer not null default 0,
  height integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null references studios(id) on delete cascade,
  client_id text references clients(id) on delete set null,
  name text not null,
  body_gender text not null default 'female',
  body_preset text not null default 'atletico',
  body_mass double precision not null default 0.35,
  body_muscle double precision not null default 0.5,
  height_cm double precision not null default 168,
  skin_tone text not null default 'natural',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists project_tattoos (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references projects(id) on delete cascade,
  asset_id text not null references tattoo_assets(id) on delete cascade,
  asset_name text not null,
  sort_order integer not null default 0,
  face_index integer not null default -1,
  bary_u double precision not null default 0,
  bary_v double precision not null default 0,
  bary_w double precision not null default 1,
  width_cm double precision not null default 10,
  height_cm double precision not null default 10,
  rotation double precision not null default 0,
  tilt double precision not null default 0,
  opacity double precision not null default 1,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists price_settings (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null unique references studios(id) on delete cascade,
  hourly_rate double precision not null default 180,
  min_price double precision not null default 200,
  complexity_json jsonb not null default '{"baixa":0.85,"media":1,"alta":1.25}',
  style_json jsonb not null default '{}',
  region_json jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists quotes (
  id text primary key default gen_random_uuid()::text,
  studio_id text not null references studios(id) on delete cascade,
  project_id text not null references projects(id) on delete cascade,
  client_id text references clients(id) on delete set null,
  token text not null unique,
  status text not null default 'DRAFT',
  region text not null default '',
  dimensions text not null default '',
  style text not null default 'Fine line',
  complexity text not null default 'media',
  hours double precision not null default 2,
  sessions integer not null default 1,
  hourly_rate double precision not null default 180,
  min_price double precision not null default 200,
  complexity_factor double precision not null default 1,
  style_factor double precision not null default 1,
  region_factor double precision not null default 1,
  computed_price double precision not null default 0,
  final_price double precision not null default 0,
  notes text not null default '',
  valid_until text not null default '',
  change_message text,
  snapshot_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  decided_at timestamptz
);

create index if not exists idx_clients_studio on clients(studio_id);
create index if not exists idx_assets_studio on tattoo_assets(studio_id);
create index if not exists idx_projects_studio on projects(studio_id);
create index if not exists idx_project_tattoos_project on project_tattoos(project_id);
create index if not exists idx_quotes_studio on quotes(studio_id);
create index if not exists idx_quotes_project on quotes(project_id);

-- Helper: o usuário autenticado pertence ao estúdio?
create or replace function public.is_studio_member(target_studio text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.studio_members m
    where m.studio_id = target_studio and m.user_id = auth.uid()
  );
$$;

-- RLS em todas as tabelas de domínio
alter table studios enable row level security;
alter table studio_members enable row level security;
alter table clients enable row level security;
alter table tattoo_assets enable row level security;
alter table projects enable row level security;
alter table project_tattoos enable row level security;
alter table price_settings enable row level security;
alter table quotes enable row level security;

-- studios: membro lê e atualiza o próprio estúdio
drop policy if exists studios_member_select on studios;
create policy studios_member_select on studios for select using (public.is_studio_member(id));

drop policy if exists studios_member_update on studios;
create policy studios_member_update on studios for update using (public.is_studio_member(id)) with check (public.is_studio_member(id));

-- studio_members: membro vê os colegas do mesmo estúdio; owner gerencia o próprio estúdio
drop policy if exists studio_members_select on studio_members;
create policy studio_members_select on studio_members for select using (public.is_studio_member(studio_id));

drop policy if exists studio_members_manage on studio_members;
create policy studio_members_manage on studio_members for all
  using (exists (select 1 from studio_members me where me.studio_id = studio_members.studio_id and me.user_id = auth.uid() and me.role = 'owner'))
  with check (exists (select 1 from studio_members me where me.studio_id = studio_members.studio_id and me.user_id = auth.uid() and me.role = 'owner'));

-- Tabelas com studio_id direto
do $$
declare
  t text;
begin
  foreach t in array array['clients', 'tattoo_assets', 'projects', 'price_settings', 'quotes']
  loop
    execute format('drop policy if exists %I on %I', t || '_tenant_all', t);
    execute format(
      'create policy %I on %I for all using (public.is_studio_member(studio_id)) with check (public.is_studio_member(studio_id))',
      t || '_tenant_all', t
    );
  end loop;
end $$;

-- project_tattoos herda o estúdio do projeto
drop policy if exists project_tattoos_tenant_all on project_tattoos;
create policy project_tattoos_tenant_all on project_tattoos for all
  using (exists (select 1 from projects p where p.id = project_tattoos.project_id and public.is_studio_member(p.studio_id)))
  with check (exists (select 1 from projects p where p.id = project_tattoos.project_id and public.is_studio_member(p.studio_id)));

-- Storage: bucket privado "tattoos", arquivos no prefixo <studio_id>/
insert into storage.buckets (id, name, public)
values ('tattoos', 'tattoos', false)
on conflict (id) do nothing;

drop policy if exists inkflow_storage_select on storage.objects;
create policy inkflow_storage_select on storage.objects for select
  using (bucket_id = 'tattoos' and public.is_studio_member((storage.foldername(name))[1]));

drop policy if exists inkflow_storage_insert on storage.objects;
create policy inkflow_storage_insert on storage.objects for insert
  with check (bucket_id = 'tattoos' and public.is_studio_member((storage.foldername(name))[1]));

drop policy if exists inkflow_storage_update on storage.objects;
create policy inkflow_storage_update on storage.objects for update
  using (bucket_id = 'tattoos' and public.is_studio_member((storage.foldername(name))[1]));

drop policy if exists inkflow_storage_delete on storage.objects;
create policy inkflow_storage_delete on storage.objects for delete
  using (bucket_id = 'tattoos' and public.is_studio_member((storage.foldername(name))[1]));
