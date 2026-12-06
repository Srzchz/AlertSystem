-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Existing incidents are kept as they are; nothing is deleted or rewritten.

-- What happened: the specific type of incident.
-- 'INJURY' is the old general type. It stays allowed so older records and older app versions keep working.
-- Replaces whatever category check the table had, so it also upgrades an existing database. Safe to run again.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.incidents'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%category%'
  loop
    execute format('alter table public.incidents drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.incidents add constraint incidents_category_check check (category in
  ('FALL', 'SPRAIN', 'BROKEN_BONE', 'DEEP_CUT', 'BURN', 'VEHICLE_ACCIDENT', 'DROWNING', 'ALLERGIC_REACTION',
    'FEVER', 'HEATSTROKE', 'FAINTING', 'SEIZURE', 'MENTAL_HEALTH_CRISIS', 'MEDICAL_EMERGENCY', 'OTHER', 'INJURY'));
