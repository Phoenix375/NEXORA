-- NEXORA security hardening: least privilege, owner-consistent relationships,
-- and visibility checks for user-created music relationships.
begin;

revoke all privileges on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke delete on table public.profiles from authenticated;
revoke all privileges on all functions in schema public from public, anon, authenticated;

alter default privileges for role postgres in schema public
  revoke all privileges on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all privileges on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(btrim(username)))
  where username is not null;

alter table public.courses
  add constraint courses_id_user_id_unique unique (id, user_id);
alter table public.course_topics
  add constraint course_topics_id_user_course_unique unique (id, user_id, course_id);
alter table public.study_materials
  add constraint study_materials_id_user_course_unique unique (id, user_id, course_id);
alter table public.questions
  add constraint questions_id_user_id_unique unique (id, user_id);
alter table public.assessment_attempts
  add constraint assessment_attempts_id_user_id_unique unique (id, user_id);
alter table public.ai_conversations
  add constraint ai_conversations_id_user_id_unique unique (id, user_id);

alter table public.course_topics
  add constraint course_topics_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id);

alter table public.study_materials
  add constraint study_materials_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id),
  add constraint study_materials_topic_owner_course_fk
  foreign key (topic_id, user_id, course_id)
  references public.course_topics (id, user_id, course_id);

alter table public.questions
  add constraint questions_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id),
  add constraint questions_topic_owner_course_fk
  foreign key (topic_id, user_id, course_id)
  references public.course_topics (id, user_id, course_id),
  add constraint questions_source_material_owner_course_fk
  foreign key (source_material_id, user_id, course_id)
  references public.study_materials (id, user_id, course_id);

alter table public.assessment_attempts
  add constraint assessment_attempts_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id);

alter table public.assessment_responses
  add constraint assessment_responses_attempt_owner_fk
  foreign key (attempt_id, user_id)
  references public.assessment_attempts (id, user_id),
  add constraint assessment_responses_question_owner_fk
  foreign key (question_id, user_id)
  references public.questions (id, user_id);

alter table public.ai_conversations
  add constraint ai_conversations_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id);

alter table public.ai_messages
  add constraint ai_messages_conversation_owner_fk
  foreign key (conversation_id, user_id)
  references public.ai_conversations (id, user_id);

alter table public.study_tasks
  add constraint study_tasks_course_owner_fk
  foreign key (course_id, user_id)
  references public.courses (id, user_id);

alter table public.music_tracks
  add constraint music_tracks_private_requires_owner_check
  check (is_public or owner_id is not null);

create schema if not exists private authorization postgres;
revoke all privileges on schema private from public, anon, authenticated;

create or replace function private.enforce_music_track_visibility()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  playlist_owner uuid;
begin
  if tg_table_name = 'music_playlist_tracks' then
    select p.user_id into playlist_owner
    from public.music_playlists as p
    where p.id = new.playlist_id;
    if not found then
      raise exception 'Playlist is unavailable' using errcode = '23503';
    end if;
    if not exists (
      select 1 from public.music_tracks as t
      where t.id = new.track_id
        and (t.is_public or t.owner_id = playlist_owner)
    ) then
      raise exception 'Track is not available to this playlist owner' using errcode = '23503';
    end if;
  elsif tg_table_name = 'music_sources' then
    if not exists (
      select 1 from public.music_tracks as t
      where t.id = new.track_id
        and (t.is_public or t.owner_id = new.user_id)
    ) then
      raise exception 'Track is not available to this user' using errcode = '23503';
    end if;
  elsif tg_table_name = 'music_playback_events' then
    if new.track_id is not null and not exists (
      select 1 from public.music_tracks as t
      where t.id = new.track_id
        and (t.is_public or t.owner_id = new.user_id)
    ) then
      raise exception 'Track is not available to this user' using errcode = '23503';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists music_playlist_tracks_visibility_guard on public.music_playlist_tracks;
create trigger music_playlist_tracks_visibility_guard
before insert or update of playlist_id, track_id on public.music_playlist_tracks
for each row execute function private.enforce_music_track_visibility();

drop trigger if exists music_sources_visibility_guard on public.music_sources;
create trigger music_sources_visibility_guard
before insert or update of user_id, track_id on public.music_sources
for each row execute function private.enforce_music_track_visibility();

drop trigger if exists music_playback_events_visibility_guard on public.music_playback_events;
create trigger music_playback_events_visibility_guard
before insert or update of user_id, track_id on public.music_playback_events
for each row execute function private.enforce_music_track_visibility();

revoke all privileges on function private.enforce_music_track_visibility()
  from public, anon, authenticated;
commit;
