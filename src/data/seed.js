// Seed content — for The Legacy of Love Global Foundation.
// When Supabase is connected, the same shapes live in the database (see supabase/schema.sql).

const img = (name) => `/images/${name}.webp`

export const settings = {
  children_in_care: 110,
  founded: 2016,
  announcement: 'Our dairy herd appeal is live — every $800 buys a cow that feeds children every day.',
  announcement_link: '/campaigns/dairy-herd',
  impact_tiers: null, // null = use defaults from config
  mobile_money_numbers: '',
  bank_details: '',
}

export const programmes = [
  {
    slug: 'nutrition',
    title: 'Nutrition',
    icon: 'Soup',
    image: img('cooking-meals'),
    summary: 'Balanced daily meals for children from the poorest homes in Lwamata, Kiboga.',
    body: 'We run feeding programmes for children in Lwamata, Kiboga, Uganda. Balanced nutrition gives children from poor backgrounds the energy to learn, play and prepare for their future. Meals are cooked on site by caregivers and shared together every day.',
  },
  {
    slug: 'education',
    title: 'Child sponsorship and education',
    icon: 'BookOpen',
    image: img('classroom-writing'),
    summary: '$38 a month keeps one child in school, fed and cared for.',
    body: 'We partner with sponsors to keep children in school. Your support of $38 per month provides life-changing opportunities for a child to attend or stay in school — fees, books, uniform and the daily care that makes learning possible.',
  },
  {
    slug: 'health',
    title: 'Health',
    icon: 'HeartPulse',
    image: img('feeding-little-ones'),
    summary: 'Working with local health centres so every child can see a nurse when they need one.',
    body: 'To improve equitable access to quality health care, we have partnered with the local health centres in Lwamata, Kiboga District, to provide care for the children and the wider community.',
  },
  {
    slug: 'women-empowerment',
    title: 'Women empowerment',
    icon: 'Sprout',
    image: img('fetching-water'),
    summary: 'Clean water, farm inputs and dairy skills so mothers can support their families.',
    body: 'We provide clean water, inputs for small-scale farming and support for sustainable milk production for family use and sale. Through these services, women in our communities are equipped to support themselves and their children.',
  },
  {
    slug: 'capacity-building',
    title: 'Capacity building',
    icon: 'Users',
    image: img('outdoor-lesson'),
    summary: 'Skills and knowledge for the community in agriculture, trade and climate resilience.',
    body: 'We support the community with skills and knowledge to advocate for pro-poor and gender-sensitive policies, through programmes in agriculture, trade, climate change and improved service delivery.',
  },
]

export const campaigns = [
  {
    id: 'c-dairy',
    slug: 'dairy-herd',
    title: 'Build the dairy herd',
    summary: 'Help us sustain more than 100 orphans by giving dairy cows. One cow costs $800 and produces about $100 of milk every month.',
    body: `The Legacy of Love Global Foundation, established in 2016, works to transform the lives of HIV/AIDS orphans and vulnerable children in Kiboga – Kyankwanzi. We are raising funds for dairy cows. These cows are not just animals; they are a lifeline, offering a sustainable source of nutrition and income to cover the children's essential needs.

For $800, one dairy cow can be bought. It produces about $100 worth of milk every month — enough to cover the yearly expenses of an orphan, including food, housing, clothes and schooling.

Beyond milk, the herd teaches children and caregivers valuable farming skills. Surplus milk will be turned into products for sale, creating more income for the orphanage. Our goal is a herd large enough to sustain all 110 children indefinitely.`,
    image: img('dairy-cows'),
    art: img('art-cow'),
    goal_amount: 16000, // confirm target with the orphanage (currently 20 cows)
    raised_amount: 0,
    unit_label: 'cow',
    unit_price: 800,
    active: true,
    featured: true,
    faqs: [
      { q: 'How does a dairy cow support an orphan for a year?', a: "Through milk production and sales, a cow generates approximately $100 every month, covering an orphan's yearly needs." },
      { q: 'Can I give towards part of a cow?', a: 'Yes. Every contribution helps — we pool gifts to fund the purchase of each cow.' },
      { q: 'How are the cows cared for?', a: 'Local dairy farming experts help keep the cows healthy and productive, and train the older children and staff as they go.' },
    ],
  },
  {
    id: 'c-general',
    slug: 'where-most-needed',
    title: 'Where it is needed most',
    summary: 'Food, school fees, medicine and shelter — your gift goes to whatever the children need this month.',
    body: 'General gifts let the team respond to what matters this month: a clinic visit, a term of school fees, a roof repair or the weekly market run. It is the most flexible way to help.',
    image: img('happy-faces'),
    goal_amount: null,
    raised_amount: 0,
    active: true,
    featured: false,
    faqs: [],
  },
]

export const stories = [
  {
    id: 's-1',
    slug: 'beyond-milk-how-dairy-farming-supports-education-and-growth',
    title: 'Beyond milk: how dairy farming supports education and growth',
    excerpt: 'Milk sales flow straight back into school fees, books and activities — and caring for the herd teaches responsibility.',
    cover: img('children-eating'),
    category: 'Dairy',
    published_at: '2024-02-21',
    published: true,
    body: `Dairy farming at The Legacy of Love Global Foundation reaches far beyond the milk cup.

## Funding education
Proceeds from the sale of milk and milk products go back into the orphanage, directly funding education — from textbooks to extracurricular activities.

## Personal growth
Caring for the cows teaches the children responsibility, compassion and hard work. These experiences shape who they become.

## A sustainable future
The initiative meets immediate needs while laying a foundation for the future. It shows how one integrated approach can support both the physical and educational growth of children in need.`,
  },
  {
    id: 's-2',
    slug: 'sustainable-farming-a-pathway-to-empowerment-for-orphans',
    title: 'Sustainable farming: a pathway to empowerment',
    excerpt: 'Hands-on training in animal care and milk processing gives children skills they will carry for life.',
    cover: img('water-source'),
    category: 'Dairy',
    published_at: '2024-02-21',
    published: true,
    body: `At The Legacy of Love Global Foundation, farming is part of growing up.

## Learning through farming
Children and caregivers receive hands-on training in dairy farming, from animal care to milk processing. The skills support the orphanage today and equip the children for tomorrow.

## Empowerment through knowledge
Practical skills foster independence and self-sufficiency — traits that matter as the children grow into adults.

## A wider ripple
By bringing sustainable farming into daily life, the children receive an education that combines classroom learning with real-world skills.`,
  },
  {
    id: 's-3',
    slug: 'the-journey-of-a-dairy-cow-from-donation-to-nourishment',
    title: 'The journey of a dairy cow, from gift to glass of milk',
    excerpt: 'What happens after you give a cow: arrival, daily care, milking and a steady source of nutrition for every child.',
    cover: img('cow-and-calf'),
    category: 'Dairy',
    published_at: '2024-02-21',
    published: true,
    body: `Every cow given to The Legacy of Love Global Foundation begins a journey that ends in a child's cup.

## The arrival
Each cow is welcomed into a caring environment with a healthy diet and regular check-ups so she can produce well.

## Milking
Milking happens daily with careful hygiene, producing quality milk that becomes a key part of the children's diet.

## The impact
A steady source of nutrition gives the children security. Knowing there is food tomorrow helps them focus on school and their future.`,
  },
]

const g = (file, caption, category) => ({ id: 'g-' + file, url: img(file), thumb: `/images/${file}-sm.webp`, caption, category })
export const gallery = [
  g('hero-sisters', 'Two sisters at the home in Kiboga', 'Children'),
  g('caregiver-and-baby', 'A caregiver with one of our little ones', 'Children'),
  g('happy-faces', 'Smiles all round', 'Children'),
  g('smiling-friends', 'Best friends', 'Children'),
  g('classroom-writing', 'Writing practice', 'Education'),
  g('classroom', 'A full classroom', 'Education'),
  g('outdoor-lesson', 'Lessons under the trees', 'Education'),
  g('cooking-meals', 'Preparing the day’s meals', 'Nutrition'),
  g('children-eating', 'Lunch together', 'Nutrition'),
  g('feeding-little-ones', 'Feeding the little ones', 'Nutrition'),
  g('lunch-on-grass', 'Lunch on the grass', 'Nutrition'),
  g('meal-line', 'Lining up for food', 'Nutrition'),
  g('new-clothes-day', 'New clothes day', 'Community'),
  g('clothes-distribution', 'Clothes distribution', 'Community'),
  g('community-gathering', 'Community gathering', 'Community'),
  g('volunteers-and-children', 'Volunteers with the children', 'Community'),
  g('team-with-children', 'The team with the children', 'Community'),
  g('selfie-with-children', 'Visiting the home', 'Community'),
  g('church-fundraiser', 'Church fundraiser', 'Community'),
  g('story-time', 'Story time', 'Children'),
  g('toddler-standing', 'First steps', 'Children'),
  g('dairy-cows', 'The first cow and calf', 'Dairy'),
  g('cow-and-calf', 'Cow and calf grazing', 'Dairy'),
  g('fetching-water', 'Fetching water', 'Water'),
  g('water-source', 'The local water source', 'Water'),
  g('burundi-outreach-team', 'Our team with partners on an outreach in Burundi', 'Outreach'),
  g('burundi-outreach-waterfall', 'On outreach in Burundi', 'Outreach'),
  g('building-site', 'Building work at the home', 'Building'),
]

export const children = [] // Add sponsorable children from the dashboard (first name + photo only).

// Leadership — managed from Dashboard → Team once the database table exists.
export const team = [
  {
    id: 't-1', sort: 1, visible: true, photo: '/images/team/bazatsida-misheri-portrait.webp',
    name: 'Bazatsida Misheri',
    role: 'Founder & Chief Executive Officer',
    title: 'Executive Director',
    bio: 'Provides overall strategic leadership and governance of the Foundation. Sets organisational direction and priorities, represents the Foundation before donors, partners and government, and supervises all departments to ensure accountability, compliance and measurable impact for children and families.',
  },
  {
    id: 't-2', sort: 2, visible: true, photo: '/images/team/kabatesi-sylvia-portrait.webp',
    name: 'Kabatesi Sylvia',
    role: 'Director of Programmes and Projects',
    title: 'Programmes & Projects',
    bio: 'Leads the design, planning and implementation of the Foundation’s programmes, including education support and community development. Oversees programme budgets, monitoring and evaluation, and prepares progress and impact reports for donors and partners.',
  },
  {
    id: 't-3', sort: 3, visible: true, photo: '/images/team/kamashanyu-olivia-portrait.webp',
    name: 'Kamashanyu Olivia',
    role: 'Director of Medical Outreach',
    title: 'Health & Medical Outreach',
    bio: 'Directs the Foundation’s health portfolio, including medical camps, community health initiatives and health awareness campaigns. Builds partnerships with medical professionals and health facilities to extend quality care to children and their communities.',
  },
  {
    id: 't-4', sort: 4, visible: true, photo: '/images/team/kyakwera-alicia-portrait.webp',
    name: 'Kyakwera Alicia',
    role: 'Director of Finance and Administration',
    title: 'Finance & Administration',
    bio: 'Oversees the Foundation’s financial management, budgeting and accountability. Maintains accurate financial records and reporting for donors and regulators, and manages the administrative operations, policies and systems that keep the organisation running efficiently.',
  },
]
