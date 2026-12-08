alter table public.music_tracks enable row level security;
alter table public.user_preferences enable row level security;
create policy "user_preferences_owner_all" on public.user_preferences
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));