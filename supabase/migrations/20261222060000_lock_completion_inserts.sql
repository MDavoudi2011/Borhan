-- Only SELECT-own remains on completion tables; completions must go through the
-- SECURITY DEFINER RPCs (complete_daily_challenge / complete_practice_exercise).

begin;

drop policy if exists "Users can insert own daily completions"
  on public.daily_challenge_completions;
drop policy if exists "Users can insert own practice completions"
  on public.practice_completions;

commit;
