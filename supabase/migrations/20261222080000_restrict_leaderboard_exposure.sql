-- Remove anonymous access to leaderboard RPCs that expose internal user ids.
-- The leaderboard API runs server-side with the service role and strips user_id.

begin;

revoke all on function public.get_leaderboard(integer) from anon;
revoke all on function public.get_leaderboard_entries(text, integer) from anon, authenticated;
grant execute on function public.get_leaderboard_entries(text, integer) to service_role;
revoke all on function public.get_my_leaderboard_entry(text, uuid) from anon, authenticated;
grant execute on function public.get_my_leaderboard_entry(text, uuid) to service_role;

commit;
