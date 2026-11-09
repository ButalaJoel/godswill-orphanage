-- Seed content from the original website. Run after schema.sql.

insert into campaigns (slug,title,summary,body,image,art,goal_amount,raised_amount,unit_label,unit_price,faqs,active,featured) values ('dairy-herd','Build the dairy herd','Help us sustain 110 orphans by giving dairy cows. One cow costs $800 and produces about $100 of milk every month.','God''s Will Orphanage, established in 2016, works to transform the lives of HIV/AIDS orphans and vulnerable children in Kiboga – Kyankwanzi. We are raising funds for dairy cows. These cows are not just animals; they are a lifeline, offering a sustainable source of nutrition and income to cover the children''s essential needs.

For $800, one dairy cow can be bought. It produces about $100 worth of milk every month — enough to cover the yearly expenses of an orphan, including food, housing, clothes and schooling.

Beyond milk, the herd teaches children and caregivers valuable farming skills. Surplus milk will be turned into products for sale, creating more income for the orphanage. Our goal is a herd large enough to sustain all 110 children indefinitely.','/images/dairy-cows.webp','/images/art-cow.webp',16000,0,'cow',800,'[{"q":"How does a dairy cow support an orphan for a year?","a":"Through milk production and sales, a cow generates approximately $100 every month, covering an orphan''s yearly needs."},{"q":"Can I give towards part of a cow?","a":"Yes. Every contribution helps — we pool gifts to fund the purchase of each cow."},{"q":"How are the cows cared for?","a":"Local dairy farming experts help keep the cows healthy and productive, and train the older children and staff as they go."}]'::jsonb,true,true) on conflict (slug) do nothing;
insert into campaigns (slug,title,summary,body,image,art,goal_amount,raised_amount,unit_label,unit_price,faqs,active,featured) values ('where-most-needed','Where it is needed most','Food, school fees, medicine and shelter — your gift goes to whatever the children need this month.','General gifts let the team respond to what matters this month: a clinic visit, a term of school fees, a roof repair or the weekly market run. It is the most flexible way to help.','/images/happy-faces.webp',null,null,0,null,null,'[]'::jsonb,true,false) on conflict (slug) do nothing;

insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('beyond-milk-how-dairy-farming-supports-education-and-growth','Beyond milk: how dairy farming supports education and growth','Milk sales flow straight back into school fees, books and activities — and caring for the herd teaches responsibility.','Dairy farming at God''s Will reaches far beyond the milk cup.

## Funding education
Proceeds from the sale of milk and milk products go back into the orphanage, directly funding education — from textbooks to extracurricular activities.

## Personal growth
Caring for the cows teaches the children responsibility, compassion and hard work. These experiences shape who they become.

## A sustainable future
The initiative meets immediate needs while laying a foundation for the future. It shows how one integrated approach can support both the physical and educational growth of children in need.','/images/children-eating.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;
insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('sustainable-farming-a-pathway-to-empowerment-for-orphans','Sustainable farming: a pathway to empowerment','Hands-on training in animal care and milk processing gives children skills they will carry for life.','At God''s Will, farming is part of growing up.

## Learning through farming
Children and caregivers receive hands-on training in dairy farming, from animal care to milk processing. The skills support the orphanage today and equip the children for tomorrow.

## Empowerment through knowledge
Practical skills foster independence and self-sufficiency — traits that matter as the children grow into adults.

## A wider ripple
By bringing sustainable farming into daily life, the children receive an education that combines classroom learning with real-world skills.','/images/water-source.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;
insert into stories (slug,title,excerpt,body,cover,category,published,published_at) values ('the-journey-of-a-dairy-cow-from-donation-to-nourishment','The journey of a dairy cow, from gift to glass of milk','What happens after you give a cow: arrival, daily care, milking and a steady source of nutrition for every child.','Every cow given to God''s Will begins a journey that ends in a child''s cup.

## The arrival
Each cow is welcomed into a caring environment with a healthy diet and regular check-ups so she can produce well.

## Milking
Milking happens daily with careful hygiene, producing quality milk that becomes a key part of the children''s diet.

## The impact
A steady source of nutrition gives the children security. Knowing there is food tomorrow helps them focus on school and their future.','/images/cow-and-calf.webp','Dairy',true,'2024-02-21') on conflict (slug) do nothing;

insert into gallery (url,thumb,caption,category,sort) values ('/images/hero-sisters.webp','/images/hero-sisters-sm.webp','Two sisters at the home in Kiboga','Children',0);
insert into gallery (url,thumb,caption,category,sort) values ('/images/happy-faces.webp','/images/happy-faces-sm.webp','Smiles all round','Children',1);
insert into gallery (url,thumb,caption,category,sort) values ('/images/smiling-friends.webp','/images/smiling-friends-sm.webp','Best friends','Children',2);
insert into gallery (url,thumb,caption,category,sort) values ('/images/classroom-writing.webp','/images/classroom-writing-sm.webp','Writing practice','Education',3);
insert into gallery (url,thumb,caption,category,sort) values ('/images/classroom.webp','/images/classroom-sm.webp','A full classroom','Education',4);
insert into gallery (url,thumb,caption,category,sort) values ('/images/outdoor-lesson.webp','/images/outdoor-lesson-sm.webp','Lessons under the trees','Education',5);
insert into gallery (url,thumb,caption,category,sort) values ('/images/cooking-meals.webp','/images/cooking-meals-sm.webp','Preparing the day’s meals','Nutrition',6);
insert into gallery (url,thumb,caption,category,sort) values ('/images/children-eating.webp','/images/children-eating-sm.webp','Lunch together','Nutrition',7);
insert into gallery (url,thumb,caption,category,sort) values ('/images/feeding-little-ones.webp','/images/feeding-little-ones-sm.webp','Feeding the little ones','Nutrition',8);
insert into gallery (url,thumb,caption,category,sort) values ('/images/lunch-on-grass.webp','/images/lunch-on-grass-sm.webp','Lunch on the grass','Nutrition',9);
insert into gallery (url,thumb,caption,category,sort) values ('/images/meal-line.webp','/images/meal-line-sm.webp','Lining up for food','Nutrition',10);
insert into gallery (url,thumb,caption,category,sort) values ('/images/new-clothes-day.webp','/images/new-clothes-day-sm.webp','New clothes day','Community',11);
insert into gallery (url,thumb,caption,category,sort) values ('/images/clothes-distribution.webp','/images/clothes-distribution-sm.webp','Clothes distribution','Community',12);
insert into gallery (url,thumb,caption,category,sort) values ('/images/community-gathering.webp','/images/community-gathering-sm.webp','Community gathering','Community',13);
insert into gallery (url,thumb,caption,category,sort) values ('/images/volunteers-and-children.webp','/images/volunteers-and-children-sm.webp','Volunteers with the children','Community',14);
insert into gallery (url,thumb,caption,category,sort) values ('/images/team-with-children.webp','/images/team-with-children-sm.webp','The team with the children','Community',15);
insert into gallery (url,thumb,caption,category,sort) values ('/images/selfie-with-children.webp','/images/selfie-with-children-sm.webp','Visiting the home','Community',16);
insert into gallery (url,thumb,caption,category,sort) values ('/images/church-fundraiser.webp','/images/church-fundraiser-sm.webp','Church fundraiser','Community',17);
insert into gallery (url,thumb,caption,category,sort) values ('/images/story-time.webp','/images/story-time-sm.webp','Story time','Children',18);
insert into gallery (url,thumb,caption,category,sort) values ('/images/toddler-standing.webp','/images/toddler-standing-sm.webp','First steps','Children',19);
insert into gallery (url,thumb,caption,category,sort) values ('/images/dairy-cows.webp','/images/dairy-cows-sm.webp','The first cow and calf','Dairy',20);
insert into gallery (url,thumb,caption,category,sort) values ('/images/cow-and-calf.webp','/images/cow-and-calf-sm.webp','Cow and calf grazing','Dairy',21);
insert into gallery (url,thumb,caption,category,sort) values ('/images/fetching-water.webp','/images/fetching-water-sm.webp','Fetching water','Water',22);
insert into gallery (url,thumb,caption,category,sort) values ('/images/water-source.webp','/images/water-source-sm.webp','The local water source','Water',23);
insert into gallery (url,thumb,caption,category,sort) values ('/images/building-site.webp','/images/building-site-sm.webp','Building work at the home','Building',24);
