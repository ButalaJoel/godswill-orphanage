-- Run once in Supabase → SQL Editor (December 2026).
-- Adds the leaders' photos and the Burundi outreach photos to the live site.

update team set photo = '/images/team/bazatsida-misheri-portrait.webp' where name = 'Bazatsida Misheri';
update team set photo = '/images/team/kabatesi-sylvia-portrait.webp'   where name = 'Kabatesi Sylvia';
update team set photo = '/images/team/kamashanyu-olivia-portrait.webp' where name = 'Kamashanyu Olivia';
update team set photo = '/images/team/kyakwera-alicia-portrait.webp'   where name = 'Kyakwera Alicia';

insert into gallery (url, thumb, caption, category)
select v.url, v.thumb, v.caption, 'Outreach'
from (values
  ('/images/burundi-outreach-team.webp', '/images/burundi-outreach-team-sm.webp', 'Our team with partners on an outreach in Burundi'),
  ('/images/burundi-outreach-waterfall.webp', '/images/burundi-outreach-waterfall-sm.webp', 'On outreach in Burundi')
) v(url, thumb, caption)
where not exists (select 1 from gallery g where g.url = v.url);
