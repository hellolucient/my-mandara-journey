-- Single-owner workspace: sessions and optional import metadata on stories.

create table if not exists site_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists owner_sessions (
  id text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table stories add column if not exists import_flags jsonb not null default '[]'::jsonb;
alter table stories add column if not exists narrative_is_draft boolean not null default false;

-- Fixed owner id for stories (replaces per-manager desks).
insert into site_config (key, value)
values ('owner_id', '00000000-0000-0000-0000-000000000001')
on conflict (key) do nothing;

-- Synthetic manager row so stories.manager_id FK stays valid.
insert into managers (id, username, password_hash, display_name, property_name)
values (
  '00000000-0000-0000-0000-000000000001',
  'owner',
  'scrypt$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000',
  'Owner',
  'Mandara'
)
on conflict (id) do nothing;