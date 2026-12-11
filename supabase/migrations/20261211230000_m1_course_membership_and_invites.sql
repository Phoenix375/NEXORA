begin;

-- Shared course access is represented separately from course ownership.
alter table public.courses
  add column join_code text not null
  default upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 8));

create unique index courses_join_code_unique on public.courses (join_code);
create index courses_owner_updated_idx on public.courses (user_id, updated_at desc);

create table public.course_memberships (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('owner', 'student')),
  joined_at timestamptz not null default now(),
  unique (course_id, member_user_id)
);

create index course_memberships_member_idx on public.course_memberships (member_user_id, joined_at desc);
create index course_memberships_course_idx on public.course_memberships (course_id, role);

create table public.course_invitations (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  max_uses integer not null default 25 check (max_uses between 1 and 500),
  uses_count integer not null default 0 check (uses_count >= 0 and uses_count <= max_uses),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index course_invitations_course_idx on public.course_invitations (course_id, created_at desc);

alter table public.course_memberships enable row level security;
alter table public.course_invitations enable row level security;

-- Existing course owners become explicit owners in the membership model.
insert into public.course_memberships (course_id, member_user_id, role)
select id, user_id, 'owner' from public.courses
on conflict (course_id, member_user_id) do nothing;

-- A course creator is automatically recorded as its owner.
create or replace function private.add_course_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.course_memberships (course_id, member_user_id, role)
  values (new.id, new.user_id, 'owner')
  on conflict (course_id, member_user_id) do update set role = 'owner';
  return new;
end;
$function$;

drop trigger if exists courses_add_owner_membership on public.courses;
create trigger courses_add_owner_membership
after insert on public.courses
for each row execute function private.add_course_owner_membership();

revoke all privileges on function private.add_course_owner_membership()
  from public, anon, authenticated;

grant select on public.course_memberships to authenticated;
grant insert, select, update, delete on public.course_invitations to authenticated;

create policy course_memberships_select_own
  on public.course_memberships for select to authenticated
  using (member_user_id = (select auth.uid()));

create policy course_invitations_owner_select
  on public.course_invitations for select to authenticated
  using (exists (
    select 1 from public.courses c
    where c.id = course_id and c.user_id = (select auth.uid())
  ));

create policy course_invitations_owner_insert
  on public.course_invitations for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.courses c
      where c.id = course_id and c.user_id = (select auth.uid())
    )
  );

create policy course_invitations_owner_update
  on public.course_invitations for update to authenticated
  using (exists (
    select 1 from public.courses c
    where c.id = course_id and c.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.courses c
    where c.id = course_id and c.user_id = (select auth.uid())
  ));

create policy courses_member_select
  on public.courses for select to authenticated
  using (exists (
    select 1 from public.course_memberships m
    where m.course_id = courses.id and m.member_user_id = (select auth.uid())
  ));

-- Enrolled students may read course learning resources. Writes remain owner-scoped.
create policy course_topics_member_select
  on public.course_topics for select to authenticated
  using (exists (
    select 1 from public.course_memberships m
    where m.course_id = course_topics.course_id and m.member_user_id = (select auth.uid())
  ));

create policy study_materials_member_select
  on public.study_materials for select to authenticated
  using (exists (
    select 1 from public.course_memberships m
    where m.course_id = study_materials.course_id and m.member_user_id = (select auth.uid())
  ));

-- Join by a course's shareable join code without exposing owner-only write access.
create or replace function public.join_course_by_code(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_course_id uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_join_code is null or p_join_code !~ '^[A-Za-z0-9]{8}$' then
    raise exception 'Invalid course code' using errcode = '22023';
  end if;

  select c.id into v_course_id
  from public.courses c
  where c.join_code = upper(p_join_code)
    and c.archived = false
  limit 1;

  if v_course_id is null then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;

  insert into public.course_memberships (course_id, member_user_id, role)
  values (v_course_id, v_user_id, 'student')
  on conflict (course_id, member_user_id) do nothing;

  return v_course_id;
end;
$function$;

-- Invitation tokens are generated by the server; only their SHA-256 hashes are stored.
create or replace function public.join_course_by_invite(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_course_id uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid invitation' using errcode = '22023';
  end if;

  select i.course_id into v_course_id
  from public.course_invitations i
  where i.token_hash = p_token_hash
    and i.revoked_at is null
    and i.expires_at > now()
    and i.uses_count < i.max_uses
  for update;

  if v_course_id is null then
    raise exception 'Invitation unavailable' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.course_memberships m
    where m.course_id = v_course_id and m.member_user_id = v_user_id
  ) then
    return v_course_id;
  end if;

  update public.course_invitations
  set uses_count = uses_count + 1
  where token_hash = p_token_hash;

  insert into public.course_memberships (course_id, member_user_id, role)
  values (v_course_id, v_user_id, 'student')
  on conflict (course_id, member_user_id) do nothing;

  return v_course_id;
end;
$function$;

revoke all privileges on function public.join_course_by_code(text) from public, anon;
revoke all privileges on function public.join_course_by_invite(text) from public, anon;
grant execute on function public.join_course_by_code(text) to authenticated;
grant execute on function public.join_course_by_invite(text) to authenticated;

commit;
