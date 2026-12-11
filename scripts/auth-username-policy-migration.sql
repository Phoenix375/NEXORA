begin;

alter table public.profiles
  add constraint profiles_username_policy_check
  check (
    username is null
    or (
      username = lower(username)
      and (username collate "C") ~ '^[a-z0-9_]{3,32}$'
    )
  );

create or replace function private.prevent_profile_username_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if old.username is not null
     and new.username is distinct from old.username then
    raise exception 'Profile usernames cannot be changed after assignment'
      using errcode = '23514',
            constraint = 'profiles_username_immutable';
  end if;

  return new;
end;
$function$;

drop trigger if exists profiles_username_immutable on public.profiles;

create trigger profiles_username_immutable
before update of username on public.profiles
for each row
execute function private.prevent_profile_username_change();

revoke all privileges on function private.prevent_profile_username_change()
  from public, anon, authenticated;

commit;
