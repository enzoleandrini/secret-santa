-- Parents register their own children; the organizer no longer assigns responsibility.
revoke insert on public.participant_responsibilities from authenticated;
drop policy responsibilities_insert on public.participant_responsibilities;
drop policy responsibilities_delete on public.participant_responsibilities;

create function private.is_guardian(p_child uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participant_responsibilities r
    join public.event_participants p on p.id = r.responsible_participant_id
    join public.events e on e.id = r.event_id
    where r.dependent_participant_id = p_child
      and p.profile_id = (select auth.uid())
      and e.status = 'open');
$$;
revoke execute on function private.is_guardian(uuid) from public;
grant execute on function private.is_guardian(uuid) to authenticated;

create policy responsibilities_delete on public.participant_responsibilities
  for delete to authenticated using (private.is_guardian(dependent_participant_id));

create function public.add_child(p_event uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  parent uuid;
  child uuid;
begin
  select p.id into parent from public.event_participants p
    join public.events e on e.id = p.event_id
    where p.event_id = p_event and p.profile_id = auth.uid() and e.status = 'open'
    for share of e;
  if parent is null then raise exception 'not_allowed'; end if;
  insert into public.event_participants (event_id, name)
    values (p_event, trim(p_name)) returning id into child;
  insert into public.participant_responsibilities
    (event_id, responsible_participant_id, dependent_participant_id)
    values (p_event, parent, child);
end;
$$;

create function public.add_guardian(p_child uuid, p_guardian uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if not private.is_guardian(p_child) then raise exception 'not_allowed'; end if;
  select event_id into target from public.event_participants where id = p_child;
  if not exists (select 1 from public.event_participants
                 where id = p_guardian and event_id = target and profile_id is not null) then
    raise exception 'guardian_needs_account';
  end if;
  insert into public.participant_responsibilities
    (event_id, responsible_participant_id, dependent_participant_id)
    values (target, p_guardian, p_child);
end;
$$;

create function public.remove_child(p_child uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_guardian(p_child) then raise exception 'not_allowed'; end if;
  delete from public.event_participants where id = p_child;
end;
$$;

revoke execute on function public.add_child(uuid, text),
  public.add_guardian(uuid, uuid), public.remove_child(uuid) from public, anon;
grant execute on function public.add_child(uuid, text),
  public.add_guardian(uuid, uuid), public.remove_child(uuid) to authenticated;
