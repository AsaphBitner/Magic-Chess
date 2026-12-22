-- Player profiles and ChessBucks, the in-game currency (no real money).
--
-- Run this once in the Supabase dashboard (SQL Editor) after creating the project, or with the
-- Supabase CLI (`supabase db push`).
--
-- Accounts themselves live in Supabase's auth.users (email and password). The sign-up form sends
-- the other details as user metadata; a trigger then creates the profile, checks the minimum age,
-- and grants the welcome ChessBucks. Players can read their own profile and balance and edit a
-- few details, but can never change their balance themselves: only database functions can.

-- ---------------------------------------------------------------------------------------------
-- Profiles

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 100),
  username      text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  date_of_birth date not null,
  phone         text check (char_length(phone) <= 30),
  country       text check (char_length(country) <= 60),
  chessbucks    integer not null default 1000 check (chessbucks >= 0),
  created_at    timestamptz not null default now()
);

-- Usernames are unique regardless of capitals ("Magnus" and "magnus" can't both exist).
create unique index profiles_username_unique on public.profiles (lower(username));

-- ---------------------------------------------------------------------------------------------
-- ChessBucks history: every change to a balance, so it can always be explained.

create table public.chessbucks_transactions (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  amount        integer not null,          -- positive = received, negative = spent
  reason        text not null,             -- e.g. 'welcome'
  balance_after integer not null,
  created_at    timestamptz not null default now()
);

create index chessbucks_transactions_user on public.chessbucks_transactions (user_id, created_at);

-- ---------------------------------------------------------------------------------------------
-- New accounts: create the profile and grant the welcome ChessBucks.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  welcome constant integer := 1000;  -- ChessBucks a new player starts with
  meta jsonb := new.raw_user_meta_data;
  dob date := (meta ->> 'date_of_birth')::date;
begin
  if dob is null or dob > (current_date - interval '18 years') then
    raise exception 'You must be 18 or older to create an account.';
  end if;

  insert into public.profiles (id, name, username, date_of_birth, phone, country, chessbucks)
  values (
    new.id,
    meta ->> 'name',
    meta ->> 'username',
    dob,
    nullif(meta ->> 'phone', ''),
    nullif(meta ->> 'country', ''),
    welcome
  );

  insert into public.chessbucks_transactions (user_id, amount, reason, balance_after)
  values (new.id, welcome, 'welcome', welcome);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------------------------
-- Who may see and change what

alter table public.profiles enable row level security;
alter table public.chessbucks_transactions enable row level security;

create policy "Players can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Players can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Of their own profile, players may change only these columns: never their balance, username or
-- date of birth.
revoke update on public.profiles from anon, authenticated;
grant update (name, phone, country) on public.profiles to authenticated;

create policy "Players can read their own ChessBucks history"
  on public.chessbucks_transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- No insert, update or delete policies: profiles and transactions are written only by the
-- functions above (and future ones for earning and spending).
