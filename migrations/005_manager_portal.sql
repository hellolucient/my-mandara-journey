alter table managers add column if not exists disabled boolean not null default false;
alter table managers add column if not exists must_change_password boolean not null default true;
alter table managers add column if not exists recovery_codes_hashes jsonb not null default '[]'::jsonb;
alter table managers add column if not exists email text;
alter table managers add column if not exists updated_at timestamptz not null default now();

-- Synthetic owner row is not a spa login.
update managers
set must_change_password = false, disabled = true
where id = '00000000-0000-0000-0000-000000000001';

create table if not exists password_reset_tokens (
  id text primary key,
  manager_id text not null references managers (id) on delete cascade,
  token_hash text not null,
  kind text not null check (kind in ('email', 'recovery')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_reset_tokens_manager_idx on password_reset_tokens (manager_id);