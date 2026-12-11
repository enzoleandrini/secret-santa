-- Changing the profile name also renames the person in their events.
create function private.sync_participant_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.event_participants set name = new.name where profile_id = new.id;
  return new;
end;
$$;

create trigger profiles_sync_participant_name
  after update of name on public.profiles
  for each row when (old.name is distinct from new.name)
  execute function private.sync_participant_name();
