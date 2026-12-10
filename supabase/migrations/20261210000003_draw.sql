create table public.draw_results (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  participant_id uuid not null,
  drawn_participant_id uuid not null,
  created_at timestamptz not null default now(),
  check (participant_id <> drawn_participant_id),
  unique (participant_id),
  unique (drawn_participant_id),
  foreign key (event_id, participant_id)
    references public.event_participants (event_id, id) on delete cascade,
  foreign key (event_id, drawn_participant_id)
    references public.event_participants (event_id, id) on delete cascade
);

alter table public.draw_results enable row level security;
revoke all on public.draw_results from anon, authenticated;
grant select on public.draw_results to authenticated;

-- Own result, or the result of a child you are responsible for. No organizer access.
create function private.can_see_result(p_participant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_participants
    where id = p_participant and profile_id = (select auth.uid()))
  or exists (
    select 1 from public.participant_responsibilities r
    join public.event_participants p on p.id = r.responsible_participant_id
    where r.dependent_participant_id = p_participant
      and p.profile_id = (select auth.uid()));
$$;
revoke execute on function private.can_see_result(uuid) from public;
grant execute on function private.can_see_result(uuid) to authenticated;

create policy results_select on public.draw_results for select to authenticated
  using (private.can_see_result(participant_id));

create function public.run_draw(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  givers uuid[];
  receivers uuid[];
begin
  perform 1 from public.events
    where id = p_event and created_by = auth.uid() and status = 'open'
    for update;
  if not found then raise exception 'not_allowed'; end if;

  select array_agg(id order by id) into givers
    from public.event_participants where event_id = p_event;
  if coalesce(array_length(givers, 1), 0) < 3 then
    raise exception 'too_few_participants';
  end if;

  -- Everyone needs someone able to read their result.
  if exists (
    select 1 from public.event_participants p
    where p.event_id = p_event and p.profile_id is null
      and not exists (
        select 1 from public.participant_responsibilities r
        join public.event_participants g on g.id = r.responsible_participant_id
        where r.dependent_participant_id = p.id and g.profile_id is not null)
  ) then
    raise exception 'participant_without_access';
  end if;

  -- Shuffle until nobody draws themselves (about 1 in 3 shuffles works).
  loop
    select array_agg(g order by gen_random_uuid()) into receivers
      from unnest(givers) as g;
    exit when not exists (
      select 1 from unnest(givers, receivers) as pair(a, b) where a = b);
  end loop;

  insert into public.draw_results (event_id, participant_id, drawn_participant_id)
    select p_event, a, b from unnest(givers, receivers) as pair(a, b);
  update public.events set status = 'drawn' where id = p_event;
end;
$$;

revoke execute on function public.run_draw(uuid) from public, anon;
grant execute on function public.run_draw(uuid) to authenticated;
