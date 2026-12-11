-- Username sign-in: private verified email remains in Supabase Auth.
-- Review against the target schema before applying to any environment.
begin;
alter table public.profiles alter column username set not null;
alter table public.profiles drop constraint if exists profiles_username_v1_format_check;
alter table public.profiles add constraint profiles_username_v1_format_check
 check(username=lower(btrim(username)) and username ~ '^[a-z0-9_]{3,24}$');
create unique index if not exists profiles_username_v1_ci_unique on public.profiles(lower(btrim(username)));
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare normalized_username text;
begin
 normalized_username:=lower(btrim(coalesce(new.raw_user_meta_data->>'username','')));
 if normalized_username !~ '^[a-z0-9_]{3,24}$' then
  raise exception 'A valid username is required' using errcode='23514';
 end if;
 insert into public.profiles(id,username,display_name)
 values(new.id,normalized_username,coalesce(nullif(btrim(new.raw_user_meta_data->>'display_name'),''),normalized_username));
 insert into public.user_preferences(user_id) values(new.id);
 return new;
end;
$function$;
revoke all privileges on function public.handle_new_user() from public,anon,authenticated;
commit;
