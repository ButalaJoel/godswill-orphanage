-- The Legacy of Love Global Foundation — Supabase schema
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
  paypal_product_id text,
  usd_to_ugx numeric default 3700,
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
  donor_phone text,
  amount numeric not null check (amount > 0),
  currency text default 'USD',
  frequency text default 'once' check (frequency in ('once', 'monthly')),
  campaign_id uuid references campaigns on delete set null,
  designation text,
  child_id uuid,
  method text,
  status text default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  provider_ref text,
  subscription_id text,
  message text,
  anonymous boolean default false,
  wants_updates boolean default true
);
create index if not exists donations_campaign_idx on donations (campaign_id);
create unique index if not exists donations_provider_ref_idx on donations (provider_ref);
create index if not exists donations_subscription_idx on donations (subscription_id);

-- Public progress per campaign (exposes totals only, never donor details)
create or replace view campaigns_with_progress as
  select c.*,
    coalesce(c.raised_amount, 0) + coalesce((
      select sum(case when d.currency = 'UGX' then d.amount / coalesce((select usd_to_ugx from settings where id = 1), 3700) else d.amount end)
      from donations d where d.campaign_id = c.id and d.status = 'completed'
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
create policy donations_insert on donations for insert with check (status = 'pending' and amount > 0 and amount <= 10000000);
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

-- ------------------------------------------------------------------ starting content
insert into campaigns (slug,title,summary,body,image,art,goal_amount,raised_amount,unit_label,unit_price,faqs,active,featured) values ('dairy-herd','Build the dairy herd','Help us sustain 110 orphans by giving dairy cows. One cow costs $800 and produces about $100 of milk every month.','The Legacy of Love Global Foundation, established in 2016, works to transform the lives of HIV/AIDS orphans and vulnerable children in Kiboga – Kyankwanzi. We are raising funds for dairy cows. These cows are not just animals; they are a lifeline, offering a sustainable source of nutrition and income to cover the children''s essential needs.

For $800, one dairy cow can be bought. It produces about $100 worth of milk every month — enough to cover the yearly expenses of an orphan, including food, housing, clothes and schooling.

Beyond milk, the herd teaches children and caregivers valuable farming skills. Surplus milk will be turned into products for sale, creating more income for the orphanage. Our goal is a herd large enough to sustain all 110 children indefinitely.','/images/dairy-cows.webp','/images/art-cow.webp',16000,0,'cow',800,'[{"q":"How does a dairy cow support an orphan for a year?","a":"Through milk production and sales, a cow generates approximately $100 every month, covering an orphan''s yearly needs."},{"q":"Can I give towards part of a cow?","a":"Yes. Every contribution helps — we pool gifts to fund the purchase of each cow."},{"q":"How are the cows cared for?","a":"Local dairy farming experts help keep the cows healthy and productive, and train the older children and staff as they go."}]'::jsonb,true,true) on conflict (slug) do nothing;
insert into campaigns (slug,title,summary,body,image,art,goal_amount,raised_amount,unit_label,unit_price,faqs,active,featured) values ('where-most-needed','Where it is needed most','Food, school fees, medicine and shelter — your gift goes to whatever the children need this month.','General gifts let the team respond to what matters this month: a clinic visit, a term of school fees, a roof repair or the weekly market run. It is the most flexible way to help.','/images/happy-faces.webp',null,null,0,null,null,'[]'::jsonb,true,false) on conflict (slug) do nothing;
insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('beyond-milk-how-dairy-farming-supports-education-and-growth','Beyond milk: how dairy farming supports education and growth','Milk sales flow straight back into school fees, books and activities — and caring for the herd teaches responsibility.','Dairy farming at The Legacy of Love Global Foundation reaches far beyond the milk cup.

## Funding education
Proceeds from the sale of milk and milk products go back into the orphanage, directly funding education — from textbooks to extracurricular activities.

## Personal growth
Caring for the cows teaches the children responsibility, compassion and hard work. These experiences shape who they become.

## A sustainable future
The initiative meets immediate needs while laying a foundation for the future. It shows how one integrated approach can support both the physical and educational growth of children in need.','/images/children-eating.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;
insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('sustainable-farming-a-pathway-to-empowerment-for-orphans','Sustainable farming: a pathway to empowerment','Hands-on training in animal care and milk processing gives children skills they will carry for life.','At The Legacy of Love Global Foundation, farming is part of growing up.

## Learning through farming
Children and caregivers receive hands-on training in dairy farming, from animal care to milk processing. The skills support the orphanage today and equip the children for tomorrow.

## Empowerment through knowledge
Practical skills foster independence and self-sufficiency — traits that matter as the children grow into adults.

## A wider ripple
By bringing sustainable farming into daily life, the children receive an education that combines classroom learning with real-world skills.','/images/water-source.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;
insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('the-journey-of-a-dairy-cow-from-donation-to-nourishment','The journey of a dairy cow, from gift to glass of milk','What happens after you give a cow: arrival, daily care, milking and a steady source of nutrition for every child.','Every cow given to The Legacy of Love Global Foundation begins a journey that ends in a child''s cup.

## The arrival
Each cow is welcomed into a caring environment with a healthy diet and regular check-ups so she can produce well.

## Milking
Milking happens daily with careful hygiene, producing quality milk that becomes a key part of the children''s diet.

## The impact
A steady source of nutrition gives the children security. Knowing there is food tomorrow helps them focus on school and their future.','/images/cow-and-calf.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;
insert into gallery (url,thumb,caption,category,sort)
select * from (values
  ('/images/hero-sisters.webp','/images/hero-sisters-sm.webp','Two sisters at the home in Kiboga','Children',0),
  ('/images/happy-faces.webp','/images/happy-faces-sm.webp','Smiles all round','Children',1),
  ('/images/smiling-friends.webp','/images/smiling-friends-sm.webp','Best friends','Children',2),
  ('/images/classroom-writing.webp','/images/classroom-writing-sm.webp','Writing practice','Education',3),
  ('/images/classroom.webp','/images/classroom-sm.webp','A full classroom','Education',4),
  ('/images/outdoor-lesson.webp','/images/outdoor-lesson-sm.webp','Lessons under the trees','Education',5),
  ('/images/cooking-meals.webp','/images/cooking-meals-sm.webp','Preparing the day’s meals','Nutrition',6),
  ('/images/children-eating.webp','/images/children-eating-sm.webp','Lunch together','Nutrition',7),
  ('/images/feeding-little-ones.webp','/images/feeding-little-ones-sm.webp','Feeding the little ones','Nutrition',8),
  ('/images/lunch-on-grass.webp','/images/lunch-on-grass-sm.webp','Lunch on the grass','Nutrition',9),
  ('/images/meal-line.webp','/images/meal-line-sm.webp','Lining up for food','Nutrition',10),
  ('/images/new-clothes-day.webp','/images/new-clothes-day-sm.webp','New clothes day','Community',11),
  ('/images/clothes-distribution.webp','/images/clothes-distribution-sm.webp','Clothes distribution','Community',12),
  ('/images/community-gathering.webp','/images/community-gathering-sm.webp','Community gathering','Community',13),
  ('/images/volunteers-and-children.webp','/images/volunteers-and-children-sm.webp','Volunteers with the children','Community',14),
  ('/images/team-with-children.webp','/images/team-with-children-sm.webp','The team with the children','Community',15),
  ('/images/selfie-with-children.webp','/images/selfie-with-children-sm.webp','Visiting the home','Community',16),
  ('/images/church-fundraiser.webp','/images/church-fundraiser-sm.webp','Church fundraiser','Community',17),
  ('/images/story-time.webp','/images/story-time-sm.webp','Story time','Children',18),
  ('/images/toddler-standing.webp','/images/toddler-standing-sm.webp','First steps','Children',19),
  ('/images/dairy-cows.webp','/images/dairy-cows-sm.webp','The first cow and calf','Dairy',20),
  ('/images/cow-and-calf.webp','/images/cow-and-calf-sm.webp','Cow and calf grazing','Dairy',21),
  ('/images/fetching-water.webp','/images/fetching-water-sm.webp','Fetching water','Water',22),
  ('/images/water-source.webp','/images/water-source-sm.webp','The local water source','Water',23),
  ('/images/building-site.webp','/images/building-site-sm.webp','Building work at the home','Building',24)
) v(url,thumb,caption,category,sort)
where not exists (select 1 from gallery);

-- ------------------------------------------------------------------ team (leadership page)
create table if not exists team (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  title text,
  bio text,
  photo text,
  sort int default 0,
  visible boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table team enable row level security;
drop policy if exists team_read on team;   create policy team_read on team for select using (visible or is_staff());
drop policy if exists team_staff on team;  create policy team_staff on team for all using (is_staff()) with check (is_staff());

insert into team (name, role, title, bio, sort, visible)
select * from (values
  ('Bazatsida Misheri', 'Founder & Chief Executive Officer', 'Executive Director', 'Provides overall strategic leadership and governance of the Foundation. Sets organisational direction and priorities, represents the Foundation before donors, partners and government, and supervises all departments to ensure accountability, compliance and measurable impact for children and families.', 1, true),
  ('Kabatesi Sylvia', 'Director of Programmes and Projects', 'Programmes & Projects', 'Leads the design, planning and implementation of the Foundation’s programmes, including education support and community development. Oversees programme budgets, monitoring and evaluation, and prepares progress and impact reports for donors and partners.', 2, true),
  ('Kamashanyu Olivia', 'Director of Medical Outreach', 'Health & Medical Outreach', 'Directs the Foundation’s health portfolio, including medical camps, community health initiatives and health awareness campaigns. Builds partnerships with medical professionals and health facilities to extend quality care to children and their communities.', 3, true),
  ('Kyakwera Alicia', 'Director of Finance and Administration', 'Finance & Administration', 'Oversees the Foundation’s financial management, budgeting and accountability. Maintains accurate financial records and reporting for donors and regulators, and manages the administrative operations, policies and systems that keep the organisation running efficiently.', 4, true)
) v(name, role, title, bio, sort, visible)
where not exists (select 1 from team);

-- ------------------------------------------------------------------ give yourself dashboard access
-- 1. Supabase → Authentication → Users → Add user → Create new user (tick "Auto Confirm User").
-- 2. Put that email below, remove the two dashes in front of "insert", and run just this line:
-- insert into staff (user_id, email) select id, email from auth.users where email = 'you@example.com' on conflict do nothing;
