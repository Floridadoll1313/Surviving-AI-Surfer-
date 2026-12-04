-- Surviving AI Surfer Supabase Schema
-- Run this in your Supabase SQL Editor when connecting SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.compute_players (
  id text primary key,
  email text not null unique,
  display_name text not null,
  password_hash text not null,
  membership_tier text not null default 'free' check (membership_tier in ('free', 'member')),
  total_points integer not null default 0,
  streak_days integer not null default 0,
  last_checkin_date text,
  last_dispatch_date text,
  dispatch_streak integer not null default 0,
  dispatches_solved integer not null default 0,
  best_breach_score integer not null default 0,
  duels_won integer not null default 0,
  unlocked_badges jsonb not null default '[]'::jsonb,
  active_badge text,
  active_perks jsonb not null default '{}'::jsonb,
  seasons_won integer not null default 0,
  challenges_completed integer not null default 0,
  season_state jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migrations if upgrading an existing compute_players table:
alter table public.compute_players add column if not exists last_dispatch_date text;
alter table public.compute_players add column if not exists dispatch_streak integer not null default 0;
alter table public.compute_players add column if not exists dispatches_solved integer not null default 0;
alter table public.compute_players add column if not exists best_breach_score integer not null default 0;
alter table public.compute_players add column if not exists duels_won integer not null default 0;
alter table public.compute_players add column if not exists unlocked_badges jsonb not null default '[]'::jsonb;
alter table public.compute_players add column if not exists active_badge text;
alter table public.compute_players add column if not exists active_perks jsonb not null default '{}'::jsonb;

create index if not exists idx_compute_players_points
  on public.compute_players (total_points desc);

alter table public.compute_players enable row level security;
