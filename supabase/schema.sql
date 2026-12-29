create extension if not exists pgcrypto;

create table if not exists public.admin_users (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());

create or replace function public.is_saurbu_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()); $$;

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(), name text not null, url text not null,
  category text not null default 'Arcade', description text not null default '', tag text not null default 'Community pick',
  colors text[] not null default array['#6c5ce7','#13b8a6'], art text not null default '🎮',
  show_on_instagram boolean not null default false, is_published boolean not null default true,
  tap_count bigint not null default 0, created_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(), name text not null, url text not null,
  platform text not null default 'Other', description text not null default '', icon text not null default '🎮',
  color text not null default '#8b5cf6', is_published boolean not null default true,
  tap_count bigint not null default 0, created_at timestamptz not null default now()
);

create table if not exists public.site_stats (id integer primary key check (id = 1), visits bigint not null default 0, taps bigint not null default 0, updated_at timestamptz not null default now());
insert into public.site_stats (id) values (1) on conflict (id) do nothing;

alter table public.admin_users enable row level security;
alter table public.games enable row level security;
alter table public.groups enable row level security;
alter table public.site_stats enable row level security;

drop policy if exists "Admins can read their admin record" on public.admin_users;
create policy "Admins can read their admin record" on public.admin_users for select to authenticated using (user_id = auth.uid());
drop policy if exists "Published games are public" on public.games;
create policy "Published games are public" on public.games for select to anon, authenticated using (is_published = true or public.is_saurbu_admin());
drop policy if exists "Admins manage games" on public.games;
create policy "Admins manage games" on public.games for all to authenticated using (public.is_saurbu_admin()) with check (public.is_saurbu_admin());
drop policy if exists "Published groups are public" on public.groups;
create policy "Published groups are public" on public.groups for select to anon, authenticated using (is_published = true or public.is_saurbu_admin());
drop policy if exists "Admins manage groups" on public.groups;
create policy "Admins manage groups" on public.groups for all to authenticated using (public.is_saurbu_admin()) with check (public.is_saurbu_admin());
drop policy if exists "Stats are publicly readable" on public.site_stats;
create policy "Stats are publicly readable" on public.site_stats for select to anon, authenticated using (true);

create or replace function public.record_site_visit() returns bigint language plpgsql security definer set search_path = public as $$
declare total bigint;
begin update public.site_stats set visits = visits + 1, updated_at = now() where id = 1 returning visits into total; return total; end; $$;

create or replace function public.record_link_tap(p_kind text, p_link_id uuid) returns bigint language plpgsql security definer set search_path = public as $$
declare total bigint;
begin
  if p_kind = 'game' then update public.games set tap_count = tap_count + 1 where id = p_link_id;
  elsif p_kind = 'group' then update public.groups set tap_count = tap_count + 1 where id = p_link_id;
  else raise exception 'Unsupported link type'; end if;
  update public.site_stats set taps = taps + 1, updated_at = now() where id = 1 returning taps into total;
  return total;
end; $$;

revoke all on function public.record_site_visit() from public;
grant execute on function public.record_site_visit() to anon, authenticated;
revoke all on function public.record_link_tap(text, uuid) from public;
grant execute on function public.record_link_tap(text, uuid) to anon, authenticated;
grant select on public.games, public.groups, public.site_stats to anon, authenticated;
grant insert, update, delete on public.games, public.groups to authenticated;
grant select on public.admin_users to authenticated;
