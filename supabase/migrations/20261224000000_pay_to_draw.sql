-- Pay to Draw (RULINGS.md): in a game between two accounts, the player who casts it ends the game
-- in a draw and pays the opponent 1,000 ChessBucks plus their own draw reward. Each account may
-- do this once a day. Free in games against the computer, which never touch ChessBucks.
--
-- Like the other game functions, only the server may call pay_for_draw, after it has checked
-- that the spell was really cast in a finished game. The rest of the game is settled as a draw
-- with settle_game_for_player; the payer's draw reward is included in p_amount here and left out
-- there.

-- The day an account last paid for a draw. Players can't change it (they may update only name,
-- phone and country; see the profiles migration).
alter table public.profiles add column last_paid_draw date;

create function public.pay_for_draw(
  p_payer uuid,
  p_receiver uuid,
  p_amount integer,
  p_reason_payer text,
  p_reason_receiver text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  payer_balance integer;
  receiver_balance integer;
begin
  if p_amount <= 0 then
    raise exception 'The payment must be positive.';
  end if;
  if p_payer = p_receiver then
    raise exception 'A player cannot pay themselves.';
  end if;
  -- Lock the payer's row so two payments can't both pass the checks.
  select chessbucks into payer_balance from public.profiles where id = p_payer for update;
  if payer_balance is null then
    raise exception 'Unknown payer.';
  end if;
  if exists (select 1 from public.profiles where id = p_payer and last_paid_draw = current_date) then
    raise exception 'Pay to Draw can be used once a day.';
  end if;
  if payer_balance < p_amount then
    raise exception 'Not enough ChessBucks.';
  end if;

  update public.profiles set chessbucks = chessbucks - p_amount, last_paid_draw = current_date
    where id = p_payer
    returning chessbucks into payer_balance;
  insert into public.chessbucks_transactions (user_id, amount, reason, balance_after)
    values (p_payer, -p_amount, p_reason_payer, payer_balance);

  update public.profiles set chessbucks = chessbucks + p_amount
    where id = p_receiver
    returning chessbucks into receiver_balance;
  if receiver_balance is null then
    raise exception 'Unknown receiver.';
  end if;
  insert into public.chessbucks_transactions (user_id, amount, reason, balance_after)
    values (p_receiver, p_amount, p_reason_receiver, receiver_balance);
end;
$$;

-- Only the server may call it: not players, signed in or not.
revoke execute on function public.pay_for_draw(uuid, uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.pay_for_draw(uuid, uuid, integer, text, text) to service_role;
