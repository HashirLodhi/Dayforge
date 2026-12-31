create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Dayforger' check (char_length(display_name) between 1 and 60),
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80), description text not null default '',
  category text not null default 'Other', color text not null default '#a68af5' check (color ~ '^#[0-9a-fA-F]{6}$'),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  frequency text not null default 'daily' check (frequency in ('daily','weekdays','weekends','custom')),
  weekdays smallint[] not null default '{}', scheduled_time time not null default '09:00',
  xp_reward smallint not null default 10 check (xp_reward between 1 and 100),
  active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id, id)
);
create index habits_user_active_idx on public.habits(user_id, active);

create table public.habit_completions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade, local_date date not null,
  completed_at timestamptz not null default now(), note text not null default '', undone_at timestamptz,
  unique(habit_id, local_date), unique(user_id, id), xp_awarded smallint not null default 0
);
create index habit_completions_user_date_idx on public.habit_completions(user_id, local_date desc);

create table public.goals (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100), description text not null default '',
  category text not null default 'Other', goal_type text not null default 'long-term' check (goal_type in ('daily','weekly','monthly','long-term')),
  target_date date not null, priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'active' check (status in ('active','completed','archived')),
  xp_reward integer not null default 40 check (xp_reward between 0 and 1000), coin_reward integer not null default 5 check (coin_reward between 0 and 500),
  created_at timestamptz not null default now(), completed_at timestamptz, updated_at timestamptz not null default now(), unique(user_id, id)
);
create index goals_user_status_target_idx on public.goals(user_id, status, target_date);
create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null, title text not null check (char_length(title) between 1 and 120),
  sort_order integer not null default 0, completed_at timestamptz, created_at timestamptz not null default now()
);
alter table public.goal_milestones add constraint goal_milestones_owner_goal_fk foreign key(user_id, goal_id) references public.goals(user_id, id) on delete cascade;
create index goal_milestones_goal_idx on public.goal_milestones(user_id, goal_id, sort_order);

create table public.routines (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80), active boolean not null default true,
  weekdays smallint[] not null default '{0,1,2,3,4,5,6}', created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id, id)
);
create table public.routine_items (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid not null, habit_id uuid,
  title text not null check (char_length(title) between 1 and 120), starts_at time not null, ends_at time not null,
  sort_order integer not null default 0, created_at timestamptz not null default now(), check (starts_at <> ends_at), unique(user_id, id),
  foreign key(user_id, routine_id) references public.routines(user_id, id) on delete cascade,
  foreign key(user_id, habit_id) references public.habits(user_id, id) on delete set null (habit_id)
);
create table public.routine_completions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  routine_item_id uuid not null, local_date date not null, completed_at timestamptz not null default now(),
  unique(routine_item_id, local_date), foreign key(user_id, routine_item_id) references public.routine_items(user_id, id) on delete cascade
);
create index routine_completions_user_date_idx on public.routine_completions(user_id, local_date desc);

create table public.xp_transactions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null, amount integer not null check (amount <> 0), reason text not null,
  entity_id uuid, created_at timestamptz not null default now(), unique(user_id, event_key)
);
create index xp_transactions_user_created_idx on public.xp_transactions(user_id, created_at desc);
create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null, amount integer not null check (amount <> 0), reason text not null,
  entity_id uuid, created_at timestamptz not null default now(), unique(user_id, event_key)
);
create index coin_transactions_user_created_idx on public.coin_transactions(user_id, created_at desc);

create table public.achievements (
  id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, description text not null,
  xp_reward integer not null default 0, coin_reward integer not null default 0, created_at timestamptz not null default now()
);
create table public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade, achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(), primary key(user_id, achievement_id)
);
insert into public.achievements(code, name, description, xp_reward, coin_reward) values
  ('first_steps','First Steps','Complete your first scheduled habit.',10,2),
  ('getting_started','Getting Started','Complete 10 scheduled habit occurrences.',25,5),
  ('consistency_7','Consistency','Keep a schedule-aware 7-day streak.',150,20),
  ('unstoppable_30','Unstoppable','Keep a schedule-aware 30-day streak.',500,50),
  ('century_club','Century Club','Complete 100 scheduled habit occurrences.',300,40),
  ('perfect_day','Perfect Day','Complete every currently scheduled habit in one day.',50,10),
  ('first_goal','Goal Crusher','Complete your first goal.',40,5),
  ('goal_crusher_25','Twenty-Five Wins','Complete 25 goals.',300,35)
on conflict (code) do nothing;
create table public.rewards (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80), description text not null default '', category text not null default 'Personal',
  coin_cost integer not null check (coin_cost > 0), active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index rewards_user_active_idx on public.rewards(user_id, active);
create table public.reward_redemptions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  reward_id uuid references public.rewards(id) on delete set null, reward_name text not null, coin_cost integer not null check (coin_cost > 0),
  event_key text not null, created_at timestamptz not null default now(), unique(user_id, event_key)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, description text not null,
  starts_at timestamptz not null, ends_at timestamptz not null, xp_reward integer not null default 0, coin_reward integer not null default 0,
  created_at timestamptz not null default now(), check (ends_at > starts_at)
);
create table public.user_challenges (
  user_id uuid not null references auth.users(id) on delete cascade, challenge_id uuid not null references public.challenges(id) on delete cascade,
  progress integer not null default 0 check (progress >= 0), completed_at timestamptz, joined_at timestamptz not null default now(),
  primary key(user_id, challenge_id)
);
create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade, enabled boolean not null default false,
  quiet_start time, quiet_end time, timezone text not null default 'UTC', updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name) values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name',''), 'Dayforger')) on conflict (id) do nothing;
  insert into public.notification_preferences(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id, display_name) select id, coalesce(nullif(raw_user_meta_data ->> 'display_name',''), 'Dayforger') from auth.users on conflict (id) do nothing;
insert into public.notification_preferences(user_id) select id from auth.users on conflict (user_id) do nothing;

create or replace function public.unlock_achievement(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_achievement public.achievements%rowtype; v_inserted uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_achievement from public.achievements where code = p_code;
  if not found then return; end if;
  insert into public.user_achievements(user_id, achievement_id) values (v_user, v_achievement.id)
    on conflict (user_id, achievement_id) do nothing returning achievement_id into v_inserted;
  if v_inserted is null then return; end if;
  if v_achievement.xp_reward > 0 then
    insert into public.xp_transactions(user_id,event_key,amount,reason,entity_id) values (v_user,'achievement:' || p_code,v_achievement.xp_reward,'Achievement: ' || v_achievement.name,v_achievement.id) on conflict do nothing;
  end if;
  if v_achievement.coin_reward > 0 then
    insert into public.coin_transactions(user_id,event_key,amount,reason,entity_id) values (v_user,'achievement:' || p_code,v_achievement.coin_reward,'Achievement: ' || v_achievement.name,v_achievement.id) on conflict do nothing;
  end if;
end;
$$;

create or replace function public.evaluate_achievements()
returns integer language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_count integer; v_goal_count integer; v_streak integer := 0; v_day date; v_scheduled integer; v_completed integer; v_unlocked integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select count(*) into v_count from public.habit_completions where user_id = v_user and undone_at is null;
  select count(*) into v_goal_count from public.goals where user_id = v_user and status = 'completed';
  for v_day in select generate_series(current_date, current_date - interval '10 years', interval '-1 day')::date loop
    select count(*) into v_scheduled from public.habits h where h.user_id = v_user and h.active and
      (h.frequency = 'daily' or (h.frequency = 'weekdays' and extract(dow from v_day) between 1 and 5) or
       (h.frequency = 'weekends' and extract(dow from v_day) in (0,6)) or (h.frequency = 'custom' and extract(dow from v_day)::smallint = any(h.weekdays)));
    if v_scheduled = 0 or v_day = current_date then continue; end if;
    select count(*) into v_completed from public.habit_completions c join public.habits h on h.id = c.habit_id
      where c.user_id = v_user and c.local_date = v_day and c.undone_at is null and h.user_id = v_user and h.active and
      (h.frequency = 'daily' or (h.frequency = 'weekdays' and extract(dow from v_day) between 1 and 5) or
       (h.frequency = 'weekends' and extract(dow from v_day) in (0,6)) or (h.frequency = 'custom' and extract(dow from v_day)::smallint = any(h.weekdays)));
    if v_completed < v_scheduled then exit; end if;
    v_streak := v_streak + 1;
  end loop;
  if v_count >= 1 then perform public.unlock_achievement('first_steps'); end if;
  if v_count >= 10 then perform public.unlock_achievement('getting_started'); end if;
  if v_count >= 100 then perform public.unlock_achievement('century_club'); end if;
  if v_streak >= 7 then perform public.unlock_achievement('consistency_7'); end if;
  if v_streak >= 30 then perform public.unlock_achievement('unstoppable_30'); end if;
  if v_goal_count >= 1 then perform public.unlock_achievement('first_goal'); end if;
  if v_goal_count >= 25 then perform public.unlock_achievement('goal_crusher_25'); end if;
  if exists (select 1 from public.habit_completions c where c.user_id = v_user and c.undone_at is null and exists (
    select 1 from public.habits scheduled where scheduled.user_id = v_user and scheduled.active and
      (scheduled.frequency = 'daily' or (scheduled.frequency = 'weekdays' and extract(dow from c.local_date) between 1 and 5) or
       (scheduled.frequency = 'weekends' and extract(dow from c.local_date) in (0,6)) or (scheduled.frequency = 'custom' and extract(dow from c.local_date)::smallint = any(scheduled.weekdays)))
  ) and not exists (select 1 from public.habits h where h.user_id = v_user and h.active and
    (h.frequency = 'daily' or (h.frequency = 'weekdays' and extract(dow from c.local_date) between 1 and 5) or
     (h.frequency = 'weekends' and extract(dow from c.local_date) in (0,6)) or (h.frequency = 'custom' and extract(dow from c.local_date)::smallint = any(h.weekdays))) and
    not exists (select 1 from public.habit_completions required where required.user_id = v_user and required.habit_id = h.id and required.local_date = c.local_date and required.undone_at is null)
  )) then perform public.unlock_achievement('perfect_day'); end if;
  select count(*) into v_unlocked from public.user_achievements where user_id = v_user;
  return v_unlocked;
end;
$$;

create or replace function public.complete_habit(p_habit_id uuid, p_local_date date, p_note text default '')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_habit public.habits%rowtype; v_completion uuid; v_inserted boolean := false;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_habit from public.habits where id = p_habit_id and user_id = v_user and active for update;
  if not found then raise exception 'Active habit not found'; end if;
  if v_habit.frequency = 'weekdays' and extract(dow from p_local_date) not between 1 and 5 then raise exception 'Habit is not scheduled for this date'; end if;
  if v_habit.frequency = 'weekends' and extract(dow from p_local_date) not in (0,6) then raise exception 'Habit is not scheduled for this date'; end if;
  if v_habit.frequency = 'custom' and not (extract(dow from p_local_date)::smallint = any(v_habit.weekdays)) then raise exception 'Habit is not scheduled for this date'; end if;
  insert into public.habit_completions(user_id, habit_id, local_date, note, xp_awarded)
    values (v_user, p_habit_id, p_local_date, left(coalesce(p_note,''), 1000), v_habit.xp_reward)
    on conflict (habit_id, local_date) do nothing returning id into v_completion;
  if v_completion is null then
    select id into v_completion from public.habit_completions where user_id = v_user and habit_id = p_habit_id and local_date = p_local_date;
    return jsonb_build_object('completion_id', v_completion, 'rewarded', false, 'duplicate', true);
  end if;
  insert into public.xp_transactions(user_id, event_key, amount, reason, entity_id)
    values (v_user, 'habit:' || p_habit_id::text || ':' || p_local_date::text, v_habit.xp_reward, 'Completed: ' || v_habit.name, p_habit_id) on conflict do nothing;
  insert into public.coin_transactions(user_id, event_key, amount, reason, entity_id)
    values (v_user, 'habit:' || p_habit_id::text || ':' || p_local_date::text, 1, 'Completed: ' || v_habit.name, p_habit_id) on conflict do nothing;
  perform public.evaluate_achievements();
  return jsonb_build_object('completion_id', v_completion, 'rewarded', true, 'duplicate', false);
end;
$$;

create or replace function public.undo_habit_completion(p_habit_id uuid, p_local_date date)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_completion public.habit_completions%rowtype; v_habit public.habits%rowtype;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_completion from public.habit_completions where user_id = v_user and habit_id = p_habit_id and local_date = p_local_date for update;
  if not found or v_completion.undone_at is not null then return false; end if;
  select * into v_habit from public.habits where id = p_habit_id and user_id = v_user;
  update public.habit_completions set undone_at = now() where id = v_completion.id;
  insert into public.xp_transactions(user_id, event_key, amount, reason, entity_id)
    values (v_user, 'undo:habit:' || p_habit_id::text || ':' || p_local_date::text, -v_completion.xp_awarded, 'Undo habit: ' || coalesce(v_habit.name, ''), p_habit_id) on conflict do nothing;
  insert into public.coin_transactions(user_id, event_key, amount, reason, entity_id)
    values (v_user, 'undo:habit:' || p_habit_id::text || ':' || p_local_date::text, -1, 'Undo habit: ' || coalesce(v_habit.name, ''), p_habit_id) on conflict do nothing;
  return true;
end;
$$;

create or replace function public.restore_habit_completion(p_habit_id uuid, p_local_date date)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_changed integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  update public.habit_completions set undone_at = null
    where user_id = v_user and habit_id = p_habit_id and local_date = p_local_date and undone_at is not null;
  get diagnostics v_changed = row_count;
  return v_changed > 0;
end;
$$;

create or replace function public.complete_goal(p_goal_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_goal public.goals%rowtype;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_goal from public.goals where id = p_goal_id and user_id = v_user and status = 'active' for update;
  if not found then return false; end if;
  update public.goals set status = 'completed', completed_at = now(), updated_at = now() where id = p_goal_id;
  insert into public.xp_transactions(user_id, event_key, amount, reason, entity_id) values (v_user, 'goal:' || p_goal_id::text, v_goal.xp_reward, 'Completed goal: ' || v_goal.title, p_goal_id) on conflict do nothing;
  if v_goal.coin_reward > 0 then
    insert into public.coin_transactions(user_id, event_key, amount, reason, entity_id) values (v_user, 'goal:' || p_goal_id::text, v_goal.coin_reward, 'Completed goal: ' || v_goal.title, p_goal_id) on conflict do nothing;
  end if;
  perform public.evaluate_achievements();
  return true;
end;
$$;

create or replace function public.redeem_reward(p_reward_id uuid, p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_reward public.rewards%rowtype; v_balance bigint; v_redemption uuid; v_event text;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 120 then raise exception 'Invalid idempotency key'; end if;
  v_event := 'redeem:' || p_idempotency_key;
  perform 1 from public.profiles where id = v_user for update;
  select id into v_redemption from public.reward_redemptions where user_id = v_user and event_key = v_event;
  if v_redemption is not null then return jsonb_build_object('redemption_id', v_redemption, 'duplicate', true); end if;
  select * into v_reward from public.rewards where id = p_reward_id and user_id = v_user and active for update;
  if not found then raise exception 'Active reward not found'; end if;
  select coalesce(sum(amount),0) into v_balance from public.coin_transactions where user_id = v_user;
  if v_balance < v_reward.coin_cost then raise exception 'Not enough Forge Coins'; end if;
  insert into public.reward_redemptions(user_id, reward_id, reward_name, coin_cost, event_key)
    values (v_user, v_reward.id, v_reward.name, v_reward.coin_cost, v_event) returning id into v_redemption;
  insert into public.coin_transactions(user_id, event_key, amount, reason, entity_id)
    values (v_user, v_event, -v_reward.coin_cost, 'Redeemed: ' || v_reward.name, v_reward.id);
  return jsonb_build_object('redemption_id', v_redemption, 'duplicate', false);
end;
$$;

alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.routines enable row level security;
alter table public.routine_items enable row level security;
alter table public.routine_completions enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;
alter table public.notification_preferences enable row level security;

create policy profiles_owner_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_owner_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy habits_owner_all on public.habits for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy completions_owner_select on public.habit_completions for select to authenticated using (user_id = (select auth.uid()));
create policy goals_owner_select on public.goals for select to authenticated using (user_id = (select auth.uid()));
create policy goals_owner_insert on public.goals for insert to authenticated with check (user_id = (select auth.uid()) and status = 'active');
create policy goals_owner_update on public.goals for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and status <> 'completed');
create policy milestones_owner_all on public.goal_milestones for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy routines_owner_all on public.routines for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy routine_items_owner_all on public.routine_items for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy routine_completions_owner_all on public.routine_completions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy xp_owner_select on public.xp_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy coins_owner_select on public.coin_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy achievement_catalog_select on public.achievements for select to authenticated using (true);
create policy user_achievements_owner_select on public.user_achievements for select to authenticated using (user_id = (select auth.uid()));
create policy rewards_owner_all on public.rewards for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy redemptions_owner_select on public.reward_redemptions for select to authenticated using (user_id = (select auth.uid()));
create policy challenge_catalog_select on public.challenges for select to authenticated using (true);
create policy user_challenges_owner_select on public.user_challenges for select to authenticated using (user_id = (select auth.uid()));
create policy user_challenges_owner_insert on public.user_challenges for insert to authenticated with check (user_id = (select auth.uid()));
create policy notification_preferences_owner_all on public.notification_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on function public.complete_habit(uuid,date,text) from public;
revoke all on function public.undo_habit_completion(uuid,date) from public;
revoke all on function public.restore_habit_completion(uuid,date) from public;
revoke all on function public.complete_goal(uuid) from public;
revoke all on function public.redeem_reward(uuid,text) from public;
revoke all on function public.evaluate_achievements() from public;
revoke all on function public.unlock_achievement(text) from public;
grant execute on function public.complete_habit(uuid,date,text) to authenticated;
grant execute on function public.undo_habit_completion(uuid,date) to authenticated;
grant execute on function public.restore_habit_completion(uuid,date) to authenticated;
grant execute on function public.complete_goal(uuid) to authenticated;
grant execute on function public.redeem_reward(uuid,text) to authenticated;
grant execute on function public.evaluate_achievements() to authenticated;
grant execute on function public.unlock_achievement(text) to authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant execute on functions to authenticated;
