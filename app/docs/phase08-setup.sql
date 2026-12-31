-- NEXUS AI 0007: Phase 08 college research + interview community (additive, idempotent).
-- Apply in the Supabase SQL editor (whole file, once), then seed_colleges.sql.
-- Admin role = moderator for now (role enum is student/admin; documented).

-- 1. Source attribution on every factual college table.
alter table public.colleges add column if not exists source_name text;
alter table public.colleges add column if not exists academic_year text;
alter table public.college_courses add column if not exists source_name text;
alter table public.college_courses add column if not exists academic_year text;
alter table public.college_courses add column if not exists branch text;
alter table public.college_rankings add column if not exists source_name text;
alter table public.college_placements add column if not exists source_name text;

-- 2. Interview experience fields.
alter table public.interview_experiences add column if not exists interview_date date;
alter table public.interview_experiences add column if not exists difficulty text
  check (difficulty in ('easy','medium','hard','very_hard'));
alter table public.interview_experiences add column if not exists description text
  check (char_length(description) <= 10000);
alter table public.interview_experiences add column if not exists questions jsonb not null default '[]'::jsonb;

-- Published questions as rows so students can save individual questions.
create table if not exists public.experience_questions (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.interview_experiences(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  question text not null check (char_length(question) between 5 and 1000),
  topic text check (char_length(topic) <= 60),
  status content_status not null default 'published',
  created_at timestamptz not null default now()
);
create index if not exists experience_questions_exp_idx
  on public.experience_questions (experience_id, created_at);
alter table public.experience_questions enable row level security;
drop policy if exists exp_questions_select on public.experience_questions;
create policy exp_questions_select on public.experience_questions for select
  using ((status = 'published' and auth.uid() is not null) or author_id = auth.uid() or public.is_admin());
drop policy if exists exp_questions_insert_own on public.experience_questions;
create policy exp_questions_insert_own on public.experience_questions for insert
  with check (author_id = auth.uid() and public.is_active_user());
drop policy if exists exp_questions_update_own on public.experience_questions;
create policy exp_questions_update_own on public.experience_questions for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
drop policy if exists exp_questions_delete_own on public.experience_questions;
create policy exp_questions_delete_own on public.experience_questions for delete
  using (author_id = auth.uid() or public.is_admin());

-- Allow saving individual questions.
alter table public.saves drop constraint if exists saves_target_type_check;
alter table public.saves add constraint saves_target_type_check
  check (target_type in ('post','experience','question'));

-- 3. Indexes for search/filters/feeds.
create index if not exists colleges_state_idx on public.colleges (state) where is_published;
create index if not exists college_courses_branch_idx on public.college_courses (branch);
create index if not exists experiences_company_role_idx on public.interview_experiences (company, role);
create index if not exists experiences_difficulty_idx on public.interview_experiences (difficulty, created_at desc);
create index if not exists likes_target_idx on public.likes (target_type, target_id);
create index if not exists saves_target_idx on public.saves (target_type, target_id);

-- 4. Grants (RLS still decides rows). Colleges: guest read published.
grant select on public.colleges, public.college_courses, public.college_rankings,
  public.college_placements to anon, authenticated;
grant select, insert, update, delete on public.saved_colleges to authenticated;
grant select, insert, update, delete on public.interview_experiences to authenticated;
grant select, insert, update, delete on public.experience_questions to authenticated;
grant select, insert, update, delete on public.comments to authenticated;
grant select, insert, delete on public.likes to authenticated;
grant select, insert, delete on public.saves to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert on public.moderation_actions to authenticated;
-- NEXUS AI seed: verified colleges (official sources, fetched 2026-12-31).
-- Idempotent. Apply AFTER 0007_phase08_colleges_community.sql in Supabase SQL editor.
-- Fees/placements absent where no official source with year was verified -> UI shows Information not verified.

insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indian Institute of Technology Madras','iit-madras','Chennai','Tamil Nadu','iit',1959,'https://study.iitm.ac.in/aboutIITM.html','IIT Madras describes itself as one of the foremost institutes of national importance in higher technological education and research. It was formally inaugurated in 1959 and its campus is in Chennai, the capital of Tamil Nadu.','https://study.iitm.ac.in/aboutIITM.html','IIT Madras official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indian Institute of Technology Bombay','iit-bombay','Mumbai','Maharashtra','iit',1958,'https://www.iitb.ac.in/','IIT Bombay was established in 1958. Its campus is at Powai, Mumbai, Maharashtra.','https://www.iitb.ac.in/contact-us','IIT Bombay official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indian Institute of Technology Delhi','iit-delhi','New Delhi','Delhi','iit',1961,'https://www.iitd.ac.in/','IIT Delhi was established in 1961 and declared an Institute of National Importance in 1963. Its main campus is at Hauz Khas, New Delhi.','https://home.iitd.ac.in/for-faculty-thinking-what-iitd.php','IIT Delhi official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indian Institute of Technology Hyderabad','iit-hyderabad','Sangareddy','Telangana','iit',2008,'https://iith.ac.in/','IIT Hyderabad is a premier institute of science and technology established in 2008, founded on research and innovation. Its official address is Kandi, Sangareddy, Telangana.','https://iith.ac.in/about/aboutiith/','IIT Hyderabad official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_rankings (college_id,body,category,rank,year,source_url,source_name,last_verified_at)
select id,'NIRF','Engineering',7,2025,'https://iith.ac.in/about/aboutiith/','IIT Hyderabad official website (states NIRF-2025 rank; NIRF site itself was under maintenance when fetched)','2026-12-31'
from public.colleges where slug='iit-hyderabad'
on conflict (college_id,body,category,year) do update set rank=excluded.rank,source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indian Institute of Technology Kanpur','iit-kanpur','Kanpur','Uttar Pradesh','iit',1959,'https://iitk.ac.in/','IIT Kanpur is a premier institution established by the Government of India in 1959 and is one of the first-generation IITs. It is located in Kanpur, Uttar Pradesh.','https://iitk.ac.in/institute','IIT Kanpur official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('National Institute of Technology Tiruchirappalli','nit-tiruchirappalli','Tiruchirappalli','Tamil Nadu','nit',1964,'https://energaia.nitt.edu/about.html','NIT Tiruchirappalli, formerly Regional Engineering College Tiruchirappalli, started in 1964 as a joint venture of the Government of India and the Government of Tamil Nadu. It received deemed university status in 2003 and was renamed National Institute of Technology.','https://energaia.nitt.edu/about.html','NIT Tiruchirappalli official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('National Institute of Technology Karnataka, Surathkal','nit-karnataka-surathkal','Surathkal','Karnataka','nit',1960,'https://old.nitk.ac.in/basic-page/rti-handbook','NIT Karnataka, Surathkal, formerly Karnataka Regional Engineering College, was established in 1960 at Srinivasnagar, Surathkal, in Karnataka. The institute states it offers nine B.Tech programmes along with postgraduate and doctoral programmes.','https://old.nitk.ac.in/basic-page/rti-handbook','NIT Karnataka Surathkal official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('National Institute of Technology Warangal','nit-warangal','Warangal','Telangana','nit',1959,'https://www.nitw.ac.in/','NIT Warangal, formerly Regional Engineering College, was established in 1959 and offers ten undergraduate B.Tech programmes. Its official venue address is in Hanamkonda, Telangana.','https://www.nitw.ac.in/about-us/history/','NIT Warangal official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'B.Tech. in Computer Science and Engineering','btech','Computer Science',null,null,null,null,null,'https://www.nitw.ac.in/about-us/history/','NIT Warangal official website',null,'2026-12-31'
from public.colleges where slug='nit-warangal'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.college_rankings (college_id,body,category,rank,year,source_url,source_name,last_verified_at)
select id,'NIRF','Engineering',21,2023,'https://www.nitw.ac.in/about-us/history/','NIT Warangal official website (states NIRF RANK 2023; NIRF site itself was under maintenance when fetched)','2026-12-31'
from public.colleges where slug='nit-warangal'
on conflict (college_id,body,category,year) do update set rank=excluded.rank,source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('International Institute of Information Technology Hyderabad','iiit-hyderabad','Hyderabad','Telangana','iiit',1998,'https://www.iiit.ac.in/','IIIT Hyderabad was founded in 1998 as a not-for-profit public-private partnership. It is located at Gachibowli, Hyderabad, Telangana, and offers B.Tech. programmes including Computer Science and Engineering and Electronics and Communication Engineering.','https://www.iiit.ac.in/academic-programmes-3/','IIIT Hyderabad official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'B.Tech. in Computer Science and Engineering (CSE)','btech','Computer Science',null,null,null,null,null,'https://www.iiit.ac.in/academic-programmes-3/','IIIT Hyderabad official website',null,'2026-12-31'
from public.colleges where slug='iiit-hyderabad'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'B.Tech. in Electronics and Communication Engineering (ECE)','btech','Electronics',null,null,null,null,null,'https://www.iiit.ac.in/academic-programmes-3/','IIIT Hyderabad official website',null,'2026-12-31'
from public.colleges where slug='iiit-hyderabad'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Indraprastha Institute of Information Technology Delhi','iiit-delhi','New Delhi','Delhi','iiit',2008,'https://www.iiitd.ac.in/','IIIT Delhi was created on 10 June 2008 as a State University by an act of the Government of NCT of Delhi. Its address is Okhla Industrial Area Phase-III, New Delhi.','https://www.iiitd.ac.in/sites/default/files/docs/about/Annual_Report_12-13.pdf','IIIT Delhi official website (Annual Report 2012-13)','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Vellore Institute of Technology','vit-vellore','Vellore','Tamil Nadu','deemed',1984,'https://vit.ac.in/contactus','VIT Vellore was established in 1984 as Vellore Engineering College and later evolved into a deemed to be University. Its Vellore campus address is Vellore, Tamil Nadu.','https://uatcc.vit.ac.in/about/ranking-and-accreditation/','VIT official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_rankings (college_id,body,category,rank,year,source_url,source_name,last_verified_at)
select id,'NIRF','Engineering',16,2025,'https://uatcc.vit.ac.in/about/ranking-and-accreditation/','VIT official website (states NIRF 2025 rank; NIRF site itself was under maintenance when fetched)','2026-12-31'
from public.colleges where slug='vit-vellore'
on conflict (college_id,body,category,year) do update set rank=excluded.rank,source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Birla Institute of Technology and Science, Pilani','bits-pilani','Pilani','Rajasthan','deemed',1964,'https://www.bits-pilani.ac.in/','BITS Pilani is a deemed university and Institution of Eminence established in 1964, with campuses including Pilani, Goa and Hyderabad. The Pilani campus address is Vidya Vihar, Pilani, Rajasthan.','https://www.bits-pilani.ac.in/crsi/about-bits','BITS Pilani official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Anna University','anna-university','Chennai','Tamil Nadu','government',1978,'https://www.annauniv.edu/','Anna University was established on 4 September 1978 and is situated in southern Chennai. It is a state affiliating university for engineering colleges in Tamil Nadu.','https://www.annauniv.edu/Anna%20University%20Profile.pdf','Anna University official website (university profile PDF)','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Andhra University','andhra-university','Visakhapatnam','Andhra Pradesh','government',1926,'https://andhrauniversity.edu.in/','Andhra University was established in 1926 as a residential teaching-cum-affiliating multidisciplinary university. It is located in Visakhapatnam, Andhra Pradesh.','https://andhrauniversity.edu.in/history.php','Andhra University official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('COEP Technological University Pune','coep-technological-university-pune','Pune','Maharashtra','government',1854,'https://www.coeptech.ac.in/','COEP Technological University, formerly Government College of Engineering Pune, was established in 1854 and is now a unitary public university of the Government of Maharashtra. Its undergraduate programmes include Computer Science Engineering and Mechanical Engineering.','https://www.coeptech.ac.in/first-year-b-tech/','COEP Technological University official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'Computer Science Engineering','btech','Computer Science',null,null,null,null,null,'https://www.coeptech.ac.in/first-year-b-tech/','COEP Technological University official website',null,'2026-12-31'
from public.colleges where slug='coep-technological-university-pune'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'Mechanical Engineering','btech','Mechanical',null,null,null,null,null,'https://www.coeptech.ac.in/first-year-b-tech/','COEP Technological University official website',null,'2026-12-31'
from public.colleges where slug='coep-technological-university-pune'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Delhi Technological University','delhi-technological-university','Delhi','Delhi','government',1941,'https://dtu.ac.in/','Delhi Technological University began as Delhi Polytechnic in 1941, later became Delhi College of Engineering, and became a university in July 2009 under the Government of NCT of Delhi. Its campus is on Bawana Road, Rohini, Delhi.','https://dtu.ac.in/Web/About/history.php','Delhi Technological University official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Jadavpur University','jadavpur-university','Kolkata','West Bengal','government',1955,'https://jadavpuruniversity.in/','Jadavpur University is a State University founded on 24 December 1955 under the Jadavpur University Act of West Bengal. Its main campus is at 188 Raja S. C. Mallick Road, Kolkata.','https://jadavpuruniversity.in/about/','Jadavpur University official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('B.M.S. College of Engineering','bms-college-of-engineering','Bengaluru','Karnataka','private',1946,'https://www.bmsce.ac.in/','B.M.S. College of Engineering was founded in 1946 and describes itself as the first engineering college in the country established by private enterprise; it is also an aided institution of the Government of Karnataka, affiliated to VTU. It is located in Bengaluru, Karnataka.','https://www.bmsce.ac.in/assets/files/NewsEvents/brochure_%20News%20June%202025%20v13.pdf','B.M.S. College of Engineering official website (June 2025 brochure PDF)','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Koneru Lakshmaiah Education Foundation (KL University)','kl-university','Vaddeswaram','Andhra Pradesh','deemed',1980,'https://www.kluniversity.in/','Koneru Lakshmaiah Education Foundation was established as KL College of Engineering in 1980-81 and was recognised as a Deemed to be University in 2009. Its campus is at Vaddeswaram, Guntur District, Andhra Pradesh.','https://www.kluniversity.in/','KL University official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.colleges (name,slug,city,state,type,established_year,website_url,overview,source_url,source_name,last_verified_at,is_published)
values ('Government Polytechnic Mumbai','government-polytechnic-mumbai','Mumbai','Maharashtra','polytechnic',1960,'http://gpmumbai.ac.in/gpmweb/','Government Polytechnic Mumbai is an academically autonomous institute of the Government of Maharashtra established in 1960. It offers 3-year AICTE-approved diploma programmes including Computer Engineering and Information Technology (sandwich pattern).','http://gpmumbai.ac.in/gpmweb/','Government Polytechnic Mumbai official website','2026-12-31',true)
on conflict (slug) do update set name=excluded.name,city=excluded.city,state=excluded.state,type=excluded.type,
 established_year=excluded.established_year,website_url=excluded.website_url,overview=excluded.overview,
 source_url=excluded.source_url,source_name=excluded.source_name,last_verified_at=excluded.last_verified_at,is_published=true;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'Diploma in Computer Engineering (sandwich pattern)','diploma',null,3,null,null,null,null,'http://gpmumbai.ac.in/gpmweb/','Government Polytechnic Mumbai official website',null,'2026-12-31'
from public.colleges where slug='government-polytechnic-mumbai'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
insert into public.college_courses (college_id,name,level,branch,duration_years,total_fee_inr,fee_notes,eligibility,min_marks_percent,source_url,source_name,academic_year,last_verified_at)
select id,'Diploma in Information Technology (sandwich pattern)','diploma','Information Technology',3,null,null,null,null,'http://gpmumbai.ac.in/gpmweb/','Government Polytechnic Mumbai official website',null,'2026-12-31'
from public.colleges where slug='government-polytechnic-mumbai'
on conflict (college_id,name) do update set level=excluded.level,branch=excluded.branch,duration_years=excluded.duration_years,
 total_fee_inr=excluded.total_fee_inr,eligibility=excluded.eligibility,source_url=excluded.source_url,
 source_name=excluded.source_name,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at;
