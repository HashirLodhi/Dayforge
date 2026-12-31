-- Keep goal rewards controlled by the progression system, like a game-level reward table.
create or replace function public.apply_goal_reward_preset()
returns trigger
language plpgsql
as $$
begin
  if new.goal_type = 'daily' then
    new.xp_reward := 10; new.coin_reward := 2;
  elsif new.goal_type = 'weekly' then
    new.xp_reward := 30; new.coin_reward := 5;
  elsif new.goal_type = 'monthly' then
    new.xp_reward := 75; new.coin_reward := 15;
  else
    new.xp_reward := 150; new.coin_reward := 30;
  end if;
  return new;
end;
$$;

drop trigger if exists goals_apply_reward_preset on public.goals;
create trigger goals_apply_reward_preset
before insert or update of goal_type, xp_reward, coin_reward on public.goals
for each row execute function public.apply_goal_reward_preset();

-- Normalize goals created before this preset system was introduced.
update public.goals set goal_type = goal_type;
