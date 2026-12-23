-- Spell card inventories, and the functions that move cards and ChessBucks when games start and end.
--
-- Run after 20261222000000_profiles_and_chessbucks.sql.
--
-- Players can read their own inventory but never change it, and the functions below can't be
-- called by players either: only by the server (the service_role key), because a game's result
-- has to be checked there before anyone is rewarded. A player picks up to three cards before a game
-- against another person; `take_cards_for_game` removes them, and `settle_game_for_player` gives
-- back what the player keeps and grants their ChessBucks. The rules for what is kept and earned
-- are in src/rewards.js.

create table public.spell_inventory (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  spell      text not null check (spell ~ '^[A-Za-z]{1,40}$'),
  count      integer not null check (count > 0),
  primary key (user_id, spell)
);

alter table public.spell_inventory enable row level security;

create policy "Players can read their own spell cards"
  on public.spell_inventory for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------
-- Taking the cards a player picked out of their inventory as a game starts. Fails, taking
-- nothing, if they don't hold them all.

create function public.take_cards_for_game(p_user uuid, p_spells text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s text;
begin
  if coalesce(array_length(p_spells, 1), 0) > 3 then
    raise exception 'At most three cards can be taken into a game.';
  end if;
  foreach s in array coalesce(p_spells, '{}') loop
    update public.spell_inventory set count = count - 1
      where user_id = p_user and spell = s and count > 0;
    if not found then
      raise exception 'The player does not hold %.', s;
    end if;
  end loop;
  delete from public.spell_inventory where user_id = p_user and count = 0;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- After a game: adds the cards the player keeps to their inventory and grants their ChessBucks,
-- recording the change in chessbucks_transactions.

create function public.settle_game_for_player(
  p_user uuid,
  p_keep text[],
  p_chessbucks integer,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s text;
  new_balance integer;
begin
  if p_chessbucks < 0 then
    raise exception 'Games never take ChessBucks away.';
  end if;
  foreach s in array coalesce(p_keep, '{}') loop
    insert into public.spell_inventory (user_id, spell, count) values (p_user, s, 1)
      on conflict (user_id, spell) do update set count = public.spell_inventory.count + 1;
  end loop;
  if p_chessbucks > 0 then
    update public.profiles set chessbucks = chessbucks + p_chessbucks
      where id = p_user
      returning chessbucks into new_balance;
    insert into public.chessbucks_transactions (user_id, amount, reason, balance_after)
      values (p_user, p_chessbucks, p_reason, new_balance);
  end if;
end;
$$;

-- Only the server may call these: not players, signed in or not.
revoke execute on function public.take_cards_for_game(uuid, text[]) from public, anon, authenticated;
revoke execute on function public.settle_game_for_player(uuid, text[], integer, text) from public, anon, authenticated;
grant execute on function public.take_cards_for_game(uuid, text[]) to service_role;
grant execute on function public.settle_game_for_player(uuid, text[], integer, text) to service_role;
