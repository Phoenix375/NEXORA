-- NEXORA fresh foundation (PostgreSQL / Supabase)
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  avatar_path text,
  bio text not null default '',
  timezone text not null default 'Africa/Accra',
  theme text not null default 'system' check (theme in ('light','dark','system')),
  sound_effects_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_length check (username is null or char_length(username) between 3 and 32)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  title text not null,
  description text not null default '',
  institution text,
  instructor text,
  academic_year text,
  semester text,
  color text not null default 'slate',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, code)
);

create table public.course_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  name text not null,
  description text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique(course_id, name)
);

create table public.study_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  topic_id uuid references public.course_topics(id) on delete set null,
  title text not null,
  description text not null default '',
  storage_path text,
  source_url text,
  mime_type text,
  extracted_text text,
  processing_status text not null default 'pending' check (processing_status in ('pending','processing','ready','failed')),
  processing_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  topic_id uuid references public.course_topics(id) on delete set null,
  assessment_type text not null check (assessment_type in ('objective','theory')),
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  prompt text not null,
  options jsonb,
  answer_key jsonb,
  explanation text not null default '',
  marking_rubric jsonb,
  marks numeric(7,2) not null default 1 check (marks > 0),
  source_material_id uuid references public.study_materials(id) on delete set null,
  verification_status text not null default 'draft' check (verification_status in ('draft','reviewed','verified','needs_revision')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  assessment_type text not null check (assessment_type in ('objective','theory','mixed')),
  title text not null default 'Practice session',
  settings jsonb not null default '{}'::jsonb,
  total_marks numeric(9,2),
  score numeric(9,2),
  status text not null default 'in_progress' check (status in ('in_progress','submitted','marked','abandoned')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  marked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.assessment_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id uuid references public.questions(id) on delete set null,
  question_snapshot jsonb not null,
  response jsonb,
  awarded_marks numeric(9,2),
  feedback text not null default '',
  ai_marking jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(attempt_id, question_id)
);

create table public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  notes text not null default '',
  category text not null default 'study' check (category in ('study','assignment','revision','exam','other')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null default 'Study conversation',
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant','system','tool')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.music_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  title text not null,
  artist text not null,
  album text,
  genre text,
  artwork_url text,
  duration_seconds integer,
  is_public boolean not null default false,
  metadata_status text not null default 'needs_review' check (metadata_status in ('needs_review','reviewed','verified')),
  created_at timestamptz not null default now()
);

create table public.music_playlist_tracks (
  playlist_id uuid not null references public.music_playlists(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

create table public.music_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.music_tracks(id) on delete cascade,
  provider text not null check (provider in ('youtube','spotify','apple_music','direct_url')),
  external_id text,
  source_url text not null,
  verified_by_user boolean not null default false,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(user_id, track_id, provider)
);

create table public.music_playback_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid references public.music_tracks(id) on delete set null,
  provider text,
  event_type text not null check (event_type in ('play','pause','skip','ended','error')),
  occurred_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index courses_user_idx on public.courses(user_id);
create index topics_course_idx on public.course_topics(course_id, position);
create index materials_course_idx on public.study_materials(course_id, created_at desc);
create index questions_course_topic_idx on public.questions(course_id, topic_id, assessment_type);
create index attempts_user_course_idx on public.assessment_attempts(user_id, course_id, started_at desc);
create index responses_attempt_idx on public.assessment_responses(attempt_id);
create index tasks_user_due_idx on public.study_tasks(user_id, due_at);
create index conversations_user_idx on public.ai_conversations(user_id, updated_at desc);
create index messages_conversation_idx on public.ai_messages(conversation_id, created_at);
create index music_tracks_title_idx on public.music_tracks(title);
create index playback_user_time_idx on public.music_playback_events(user_id, occurred_at desc);

-- Row Level Security: private records are visible only to their owner.
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','courses','course_topics','study_materials','questions',
    'assessment_attempts','assessment_responses','study_tasks',
    'ai_conversations','ai_messages','music_playlists','music_playlist_tracks',
    'music_sources','music_playback_events','user_preferences'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "profile_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profile_insert_own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profile_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array[
    'courses','course_topics','study_materials','questions','assessment_attempts',
    'assessment_responses','study_tasks','ai_conversations','ai_messages',
    'music_playlists','music_sources','music_playback_events'
  ] loop
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_owner_all', t);
  end loop;
end $$;

create policy "music_playlist_tracks_owner_all" on public.music_playlist_tracks
for all to authenticated
using (exists (select 1 from public.music_playlists p where p.id = playlist_id and p.user_id = (select auth.uid())))
with check (exists (select 1 from public.music_playlists p where p.id = playlist_id and p.user_id = (select auth.uid())));

create policy "music_tracks_read_public_or_owned" on public.music_tracks
for select to authenticated
using (is_public = true or owner_id = (select auth.uid()));
create policy "music_tracks_insert_owned" on public.music_tracks
for insert to authenticated with check (owner_id = (select auth.uid()) and is_public = false);
create policy "music_tracks_update_owned" on public.music_tracks
for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and is_public = false);
create policy "music_tracks_delete_owned" on public.music_tracks
for delete to authenticated using (owner_id = (select auth.uid()));

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger courses_updated_at before update on public.courses for each row execute function public.set_updated_at();
create trigger materials_updated_at before update on public.study_materials for each row execute function public.set_updated_at();
create trigger questions_updated_at before update on public.questions for each row execute function public.set_updated_at();
create trigger responses_updated_at before update on public.assessment_responses for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.study_tasks for each row execute function public.set_updated_at();
create trigger conversations_updated_at before update on public.ai_conversations for each row execute function public.set_updated_at();
create trigger playlists_updated_at before update on public.music_playlists for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('nexora-avatars','nexora-avatars',false,5242880,array['image/jpeg','image/png','image/webp']),
  ('nexora-materials','nexora-materials',false,52428800,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','text/plain','image/png','image/jpeg'])
on conflict (id) do nothing;

create policy "avatars_owner_read" on storage.objects for select to authenticated
using (bucket_id = 'nexora-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_owner_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'nexora-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_owner_update" on storage.objects for update to authenticated
using (bucket_id = 'nexora-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'nexora-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_owner_delete" on storage.objects for delete to authenticated
using (bucket_id = 'nexora-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "materials_owner_read" on storage.objects for select to authenticated
using (bucket_id = 'nexora-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "materials_owner_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'nexora-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "materials_owner_update" on storage.objects for update to authenticated
using (bucket_id = 'nexora-materials' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'nexora-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "materials_owner_delete" on storage.objects for delete to authenticated
using (bucket_id = 'nexora-materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
