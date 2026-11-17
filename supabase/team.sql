-- Team / Leadership page. Safe to run more than once.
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

-- New photo for the gallery (skipped if it's already there)
insert into gallery (url, thumb, caption, category, sort)
select '/images/caregiver-and-baby.webp', '/images/caregiver-and-baby-sm.webp', 'A caregiver with one of our little ones', 'Children', -1
where not exists (select 1 from gallery where url = '/images/caregiver-and-baby.webp');
