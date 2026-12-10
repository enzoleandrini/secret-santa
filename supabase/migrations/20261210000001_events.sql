create schema private;
grant usage on schema private to authenticated;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 500),
  event_date date not null,
  status text not null default 'open' check (status in ('open', 'drawn')),
  invite_token uuid not null unique default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, profile_id),
  unique (event_id, id)
);

create table public.participant_responsibilities (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  responsible_participant_id uuid not null,
  dependent_participant_id uuid not null,
  created_at timestamptz not null default now(),
  check (responsible_participant_id <> dependent_participant_id),
  unique (responsible_participant_id, dependent_participant_id),
  foreign key (event_id, responsible_participant_id)
    references public.event_participants (event_id, id) on delete cascade,
  foreign key (event_id, dependent_participant_id)
    references public.event_participants (event_id, id) on delete cascade
);

create trigger events_touch_updated_at before update on public.events
  for each row execute function public.touch_updated_at();
create trigger participants_touch_updated_at before update on public.event_participants
  for each row execute function public.touch_updated_at();

-- Helpers live outside the exposed schema and avoid recursive RLS.
create function private.is_member(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events
                 where id = target and created_by = (select auth.uid()))
      or exists (select 1 from public.event_participants
                 where event_id = target and profile_id = (select auth.uid()));
$$;

create function private.can_manage(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events
                 where id = target and status = 'open'
                   and created_by = (select auth.uid()));
$$;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- A dependent has no account, and responsibility is a single level.
create function private.check_responsibility() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.event_participants
    where id in (new.responsible_participant_id, new.dependent_participant_id)
    order by id for update;
  if exists (select 1 from public.event_participants
             where id = new.dependent_participant_id and profile_id is not null) then
    raise exception 'dependent_has_account';
  end if;
  if exists (select 1 from public.participant_responsibilities
             where dependent_participant_id = new.responsible_participant_id
                or responsible_participant_id = new.dependent_participant_id) then
    raise exception 'nested_responsibility';
  end if;
  return new;
end;
$$;

create trigger check_responsibility before insert on public.participant_responsibilities
  for each row execute function private.check_responsibility();

alter table public.events enable row level security;
alter table public.event_participants enable row level security;
alter table public.participant_responsibilities enable row level security;

revoke all on public.events, public.event_participants,
  public.participant_responsibilities from anon, authenticated;

grant select, delete on public.events to authenticated;
grant update (name, description, event_date) on public.events to authenticated;
grant select, delete on public.event_participants to authenticated;
grant insert (event_id, name) on public.event_participants to authenticated;
grant select, delete on public.participant_responsibilities to authenticated;
grant insert (event_id, responsible_participant_id, dependent_participant_id)
  on public.participant_responsibilities to authenticated;

create policy events_select on public.events for select to authenticated
  using (created_by = (select auth.uid()) or private.is_member(id));
create policy events_update on public.events for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));
create policy events_delete on public.events for delete to authenticated
  using (created_by = (select auth.uid()));

create policy participants_select on public.event_participants for select to authenticated
  using (private.is_member(event_id));
create policy participants_insert on public.event_participants for insert to authenticated
  with check (private.can_manage(event_id));
create policy participants_delete on public.event_participants for delete to authenticated
  using (private.can_manage(event_id));

create policy responsibilities_select on public.participant_responsibilities
  for select to authenticated using (private.is_member(event_id));
create policy responsibilities_insert on public.participant_responsibilities
  for insert to authenticated with check (private.can_manage(event_id));
create policy responsibilities_delete on public.participant_responsibilities
  for delete to authenticated using (private.can_manage(event_id));

-- The organizer joins their own event as a participant.
create function public.create_event(p_name text, p_date date, p_description text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.events (name, event_date, description, created_by)
    values (trim(p_name), p_date, nullif(trim(p_description), ''), auth.uid())
    returning id into new_id;
  insert into public.event_participants (event_id, profile_id, name)
    select new_id, id, name from public.profiles where id = auth.uid();
  return new_id;
end;
$$;

-- What someone holding the invite link may see before joining.
create function public.get_invite(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'event_id', e.id,
    'name', e.name,
    'status', e.status,
    'joined', exists (select 1 from public.event_participants
                      where event_id = e.id and profile_id = auth.uid()),
    'unclaimed', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name)
      from public.event_participants p
      where p.event_id = e.id and p.profile_id is null
        and not exists (select 1 from public.participant_responsibilities r
                        where r.dependent_participant_id = p.id)
    ), '[]'::jsonb))
  from public.events e
  where e.invite_token = p_token and auth.uid() is not null;
$$;

-- Joins with a new name, or claims one the organizer already added.
create function public.join_event(p_token uuid, p_participant uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select id into target from public.events
    where invite_token = p_token and status = 'open' for update;
  if target is null then raise exception 'invite_unavailable'; end if;
  if exists (select 1 from public.event_participants
             where event_id = target and profile_id = auth.uid()) then
    return target;
  end if;

  if p_participant is null then
    insert into public.event_participants (event_id, profile_id, name)
      select target, id, name from public.profiles where id = auth.uid();
  else
    perform 1 from public.event_participants where id = p_participant for update;
    update public.event_participants set profile_id = auth.uid()
      where id = p_participant and event_id = target and profile_id is null
        and not exists (select 1 from public.participant_responsibilities
                        where dependent_participant_id = p_participant);
    if not found then raise exception 'participant_unavailable'; end if;
  end if;
  return target;
end;
$$;

revoke execute on function public.create_event(text, date, text),
  public.get_invite(uuid), public.join_event(uuid, uuid) from public, anon;
grant execute on function public.create_event(text, date, text),
  public.get_invite(uuid), public.join_event(uuid, uuid) to authenticated;
