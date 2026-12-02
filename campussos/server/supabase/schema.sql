-- CampusSOS database schema for Supabase (Postgres).
-- Paste this whole file into: Supabase dashboard -> SQL Editor -> New query -> Run.
-- Safe to run more than once.

-- Staff accounts (responders / admins) for the web dashboard.
create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique check (email = lower(email)),
  password_hash text not null,
  phone         text,
  role          text not null default 'responder' check (role in ('user', 'responder', 'admin')),
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Every SOS alert, from the app or from the SMS fallback.
create table if not exists public.incidents (
  id                   uuid primary key default gen_random_uuid(),
  reporter_id          uuid references public.users (id) on delete set null,  -- only old, pre-"no login" records
  reporter_name        text,
  reporter_phone       text,
  device_id            text,                                                  -- never sent to clients
  for_self             boolean not null default true,
  patient_name         text,
  patient_sex          text not null default 'UNKNOWN' check (patient_sex in ('M', 'F', 'OTHER', 'UNKNOWN')),
  patient_age          integer check (patient_age between 0 and 120),
  nature               text,
  category             text not null check (category in
                         ('MEDICAL_EMERGENCY', 'INJURY', 'FAINTING', 'ALLERGIC_REACTION', 'MENTAL_HEALTH_CRISIS', 'OTHER')),
  patient_status       text not null default 'UNKNOWN' check (patient_status in
                         ('CONSCIOUS_BREATHING', 'CONFUSED', 'UNCONSCIOUS', 'NOT_BREATHING', 'BLEEDING', 'IN_PAIN', 'UNKNOWN')),
  location_lat         double precision,
  location_lng         double precision,
  location_accuracy    double precision,
  location_description text,
  source               text not null default 'APP' check (source in ('APP', 'SMS')),
  status               text not null default 'PENDING' check (status in
                         ('PENDING', 'ACKNOWLEDGED', 'EN_ROUTE', 'ON_SCENE', 'RESOLVED', 'CANCELLED')),
  acknowledged_at      timestamptz,
  resolved_at          timestamptz,
  response_time_sec    integer,
  outcome              text,
  notes                text,
  handled_by           uuid references public.users (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists incidents_created_at_idx on public.incidents (created_at desc);
create index if not exists incidents_device_idx     on public.incidents (device_id, created_at desc);
create index if not exists incidents_status_idx     on public.incidents (status);

-- Lock the tables down. Only our Node server (using the secret key) may read or write them.
-- With RLS on and no policies, the public "anon" key can see nothing, so a leaked
-- publishable key cannot expose patient data.
alter table public.users     enable row level security;
alter table public.incidents enable row level security;

-- Newer Supabase projects do not always grant table access automatically, so be explicit.
grant usage on schema public to service_role;
grant all on table public.users, public.incidents to service_role;
