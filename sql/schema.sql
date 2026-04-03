create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null default '社内イベント',
  created_at timestamptz not null default now()
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  color text,
  sort_order int not null,
  created_at timestamptz not null default now(),
  unique (event_id, name),
  unique (event_id, sort_order)
);

create table games (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  game_order int not null,
  is_final boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, name),
  unique (event_id, game_order)
);

create table scores (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  team_id uuid not null references teams(id) on delete cascade,
  point int not null,
  is_published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (event_id, game_id, team_id)
);

create table app_state (
  event_id uuid primary key references events(id) on delete cascade,
  phase text not null check (phase in ('waiting', 'live', 'mid_result', 'final_battle', 'final_result')),
  updated_at timestamptz not null default now()
);
