-- God's Will Orphanage — Supabase schema
-- Run once in Supabase → SQL Editor. Safe to re-run (uses IF NOT EXISTS / OR REPLACE).

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ staff
-- Only people listed here can use the dashboard. After creating a user in
-- Authentication → Users, run:  insert into staff (user_id, email) values ('<uuid>', 'name@example.com');
create table if not exists staff (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null,
  created_at timestamptz default now()
);
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where user_id = auth.uid());
$$;

-- ------------------------------------------------------------------ settings (single row)
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  children_in_care int default 110,
  announcement text,
  announcement_link text,
  impact_tiers jsonb,
  paypal_plans jsonb default '{}'::jsonb,
  mobile_money_numbers text,
  bank_details text,
  updated_at timestamptz default now()
);
insert into settings (id, announcement, announcement_link)
values (1, 'Our dairy herd appeal is live — every $800 buys a cow that feeds children every day.', '/campaigns/dairy-herd')
on conflict (id) do nothing;

-- ------------------------------------------------------------------ campaigns
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  body text,
  image text,
  art text,
  goal_amount numeric,
  raised_amount numeric default 0,       -- money raised offline, added to website gifts
  unit_label text,
  unit_price numeric,
  faqs jsonb default '[]'::jsonb,
  active boolean default true,
  featured boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------------ donations
create table if not exists donations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  donor_name text,
  donor_email text,
  amount numeric not null check (amount > 0),
  currency text default 'USD',
  frequency text default 'once' check (frequency in ('once', 'monthly')),
  campaign_id uuid references campaigns on delete set null,
  designation text,
  child_id uuid,
  method text,
  status text default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  provider_ref text,
  message text,
  anonymous boolean default false,
  wants_updates boolean default true
);
create index if not exists donations_campaign_idx on donations (campaign_id);
create unique index if not exists donations_provider_ref_idx on donations (provider_ref) where provider_ref is not null;

-- Public progress per campaign (exposes totals only, never donor details)
create or replace view campaigns_with_progress as
  select c.*,
    coalesce(c.raised_amount, 0) + coalesce((
      select sum(d.amount) from donations d where d.campaign_id = c.id and d.status = 'completed'
    ), 0) as raised
  from campaigns c;

-- ------------------------------------------------------------------ stories
create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text,
  body text,
  cover text,
  gallery jsonb default '[]'::jsonb,
  pdf_url text,
  category text default 'News',
  published boolean default false,
  published_at date default current_date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ------------------------------------------------------------------ gallery
create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  thumb text,
  caption text,
  category text,
  sort int default 0,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------------ sponsorship children
create table if not exists children (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  age int,
  photo text,
  bio text,
  status text default 'waiting' check (status in ('waiting', 'sponsored')),
  visible boolean default true,
  sponsor_name text,      -- private
  sponsor_email text,     -- private
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create or replace view public_children as
  select id, first_name, age, photo, bio, status, created_at from children where visible = true;

-- ------------------------------------------------------------------ messages + subscribers
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'sponsorship', 'volunteer', 'partner')),
  name text, email text, phone text, message text,
  meta jsonb default '{}'::jsonb,
  status text default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz default now()
);
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------------ row level security
alter table staff enable row level security;
alter table settings enable row level security;
alter table campaigns enable row level security;
alter table donations enable row level security;
alter table stories enable row level security;
alter table gallery enable row level security;
alter table children enable row level security;
alter table messages enable row level security;
alter table subscribers enable row level security;

drop policy if exists staff_self on staff;
create policy staff_self on staff for select using (user_id = auth.uid());

-- public read
drop policy if exists settings_read on settings;            create policy settings_read on settings for select using (true);
drop policy if exists campaigns_read on campaigns;          create policy campaigns_read on campaigns for select using (active or is_staff());
drop policy if exists stories_read on stories;              create policy stories_read on stories for select using (published or is_staff());
drop policy if exists gallery_read on gallery;              create policy gallery_read on gallery for select using (true);

-- public submit (insert only, constrained)
drop policy if exists donations_insert on donations;
create policy donations_insert on donations for insert with check (status = 'pending' and amount > 0 and amount < 1000000);
drop policy if exists messages_insert on messages;
create policy messages_insert on messages for insert with check (status = 'new');
drop policy if exists subscribers_insert on subscribers;
create policy subscribers_insert on subscribers for insert with check (true);

-- staff full access
drop policy if exists settings_staff on settings;       create policy settings_staff on settings for all using (is_staff()) with check (is_staff());
drop policy if exists campaigns_staff on campaigns;     create policy campaigns_staff on campaigns for all using (is_staff()) with check (is_staff());
drop policy if exists donations_staff on donations;     create policy donations_staff on donations for all using (is_staff()) with check (is_staff());
drop policy if exists stories_staff on stories;         create policy stories_staff on stories for all using (is_staff()) with check (is_staff());
drop policy if exists gallery_staff on gallery;         create policy gallery_staff on gallery for all using (is_staff()) with check (is_staff());
drop policy if exists children_staff on children;       create policy children_staff on children for all using (is_staff()) with check (is_staff());
drop policy if exists messages_staff on messages;       create policy messages_staff on messages for all using (is_staff()) with check (is_staff());
drop policy if exists subscribers_staff on subscribers; create policy subscribers_staff on subscribers for all using (is_staff()) with check (is_staff());

-- views run with the owner's rights; grant read to visitors
grant select on campaigns_with_progress to anon, authenticated;
grant select on public_children to anon, authenticated;

-- ------------------------------------------------------------------ storage bucket for uploads
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
drop policy if exists media_read on storage.objects;
create policy media_read on storage.objects for select using (bucket_id = 'media');
drop policy if exists media_staff on storage.objects;
create policy media_staff on storage.objects for all using (bucket_id = 'media' and is_staff()) with check (bucket_id = 'media' and is_staff());
