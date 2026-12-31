# College Seed Data — Sources and Coverage

Research date: **2026-12-31**. Seed file: `college-seed-research.json` (20 colleges).

## Method and rules applied

- Only official sources were used as evidence: official college/university websites (including official PDFs hosted on them). No aggregator data (Shiksha / Collegedunia / Careers360 etc.) was used for any field.
- Search-result snippets were used only to locate official pages. A fact was included only if it appeared on an official page actually fetched in this task.
- Every `source_url` in the JSON is a URL actually fetched on 2026-12-31. No source URLs were constructed or guessed.
- `website_url` is the official domain root of a fetched official page where that root is unambiguous; where the fetched evidence was on a subdomain (e.g. `study.iitm.ac.in`, `energaia.nitt.edu`, `old.nitk.ac.in`, `uatcc.vit.ac.in`), `website_url` points at the fetched official page itself rather than an unverified homepage. The parent/seed step may normalise these to homepages after checking them.
- Fees and placements were included only if found on an official fetched page **with a year**. None met that bar, so all `placements` arrays are empty and all course `total_fee_inr` values are `null` (see Coverage notes).
- Course names were included only where a specific programme was named on a fetched official page. Course `duration_years` is `null` where the fetched page named the programme but did not state its duration — duration was not assumed.

## Failure: NIRF website

On 2026-12-31, fetching `https://www.nirfindia.org/Rankings/2025/OverallRanking.html` and `https://www.nirfindia.org/Rankings/2025/EngineeringRanking150.html` returned only a "Website Under Maintenance" page. NIRF therefore could **not** be cited directly. The three rankings in the JSON are NIRF ranks as stated on the colleges' own official fetched pages, and their `source_name` says so explicitly. Re-verify against nirfindia.org when it is back before presenting them as NIRF-sourced.

## Source table

All rows verified 2026-12-31. "Fields verified" lists what the fetched page(s) support; anything not listed for a college is unverified and left empty/null in the JSON.

| College | Fields verified | Source name | Source URL | Date |
|---|---|---|---|---|
| Indian Institute of Technology Madras | name, city (Chennai), state (Tamil Nadu), type (iit), established 1959, overview | IIT Madras official website | https://study.iitm.ac.in/aboutIITM.html | 2026-12-31 |
| Indian Institute of Technology Bombay | name, city (Mumbai), state (Maharashtra), type (iit), established 1958, overview | IIT Bombay official website | https://www.iitb.ac.in/contact-us (also fetched: http://www.iitb.ac.in/about) | 2026-12-31 |
| Indian Institute of Technology Delhi | name, city (New Delhi), state (Delhi), type (iit), established 1961, overview, website domain | IIT Delhi official website | https://home.iitd.ac.in/for-faculty-thinking-what-iitd.php | 2026-12-31 |
| Indian Institute of Technology Hyderabad | name, city (Sangareddy — official address Kandi, Sangareddy), state (Telangana), type (iit), established 2008, overview, NIRF 2025 Engineering rank 7 (as stated by institute) | IIT Hyderabad official website | https://iith.ac.in/about/aboutiith/ (also fetched: https://iith.ac.in/rti/) | 2026-12-31 |
| Indian Institute of Technology Kanpur | name, city (Kanpur), state (Uttar Pradesh), type (iit), established 1959, overview | IIT Kanpur official website | https://iitk.ac.in/institute (also fetched: https://iitk.ac.in/see/contact.html) | 2026-12-31 |
| National Institute of Technology Tiruchirappalli | name, city (Tiruchirappalli), state (Tamil Nadu), type (nit), established 1964, overview | NIT Tiruchirappalli official website (department subdomain) | https://energaia.nitt.edu/about.html | 2026-12-31 |
| National Institute of Technology Karnataka, Surathkal | name, city (Surathkal), state (Karnataka), type (nit), established 1960, overview (programme counts only, no named courses) | NIT Karnataka Surathkal official website (RTI handbook) | https://old.nitk.ac.in/basic-page/rti-handbook | 2026-12-31 |
| National Institute of Technology Warangal | name, city (Warangal; official venue address Hanamkonda), state (Telangana), type (nit), established 1959, overview, course: B.Tech. CSE, NIRF 2023 Engineering rank 21 (as stated by institute) | NIT Warangal official website | https://www.nitw.ac.in/about-us/history/ (also fetched: https://cms.nitw.ac.in/conference/bda2027/venue.html) | 2026-12-31 |
| International Institute of Information Technology Hyderabad | name, city (Hyderabad), state (Telangana), type (iiit), founded 1998, overview, courses: B.Tech. CSE, B.Tech. ECE | IIIT Hyderabad official website | https://www.iiit.ac.in/academic-programmes-3/ (also fetched: https://giving.iiit.ac.in/giving) | 2026-12-31 |
| Indraprastha Institute of Information Technology Delhi | name, city (New Delhi), state (Delhi), type (iiit), established 2008, overview, website domain | IIIT Delhi official website (Annual Report 2012-13 PDF) | https://www.iiitd.ac.in/sites/default/files/docs/about/Annual_Report_12-13.pdf | 2026-12-31 |
| Vellore Institute of Technology | name, city (Vellore), state (Tamil Nadu), type (deemed), established 1984, overview, NIRF 2025 Engineering rank 16 (as stated by institute) | VIT official website | https://uatcc.vit.ac.in/about/ranking-and-accreditation/ (also fetched: https://vit.ac.in/contactus) | 2026-12-31 |
| Birla Institute of Technology and Science, Pilani | name, city (Pilani), state (Rajasthan), type (deemed), established 1964, overview | BITS Pilani official website | https://www.bits-pilani.ac.in/crsi/about-bits (also fetched: https://www.bits-pilani.ac.in/contact-us/) | 2026-12-31 |
| Anna University | name, city (Chennai), state (Tamil Nadu), type (government — state affiliating university), established 1978, overview | Anna University official website (university profile PDF) | https://www.annauniv.edu/Anna%20University%20Profile.pdf | 2026-12-31 |
| Andhra University | name, city (Visakhapatnam), state (Andhra Pradesh), established 1926, overview; type recorded as government (see note below) | Andhra University official website | https://andhrauniversity.edu.in/history.php | 2026-12-31 |
| COEP Technological University Pune | name, city (Pune), state (Maharashtra), type (government — unitary public university of Govt. of Maharashtra), established 1854, overview, courses: Computer Science Engineering, Mechanical Engineering (First Year B.Tech list) | COEP Technological University official website | https://www.coeptech.ac.in/first-year-b-tech/ | 2026-12-31 |
| Delhi Technological University | name, city (Delhi), state (Delhi), type (government — Govt. of NCT of Delhi), established 1941, overview | Delhi Technological University official website | https://dtu.ac.in/Web/About/history.php | 2026-12-31 |
| Jadavpur University | name, city (Kolkata), state (West Bengal), type (government — State University), established 1955, overview | Jadavpur University official website | https://jadavpuruniversity.in/about/ | 2026-12-31 |
| B.M.S. College of Engineering | name, city (Bengaluru), state (Karnataka), type (private — founded by private enterprise; also Govt. of Karnataka aided, VTU-affiliated), founded 1946, overview | B.M.S. College of Engineering official website (June 2025 brochure PDF) | https://www.bmsce.ac.in/assets/files/NewsEvents/brochure_%20News%20June%202025%20v13.pdf | 2026-12-31 |
| Koneru Lakshmaiah Education Foundation (KL University) | name, city (Vaddeswaram), state (Andhra Pradesh), type (deemed), established 1980 (page says established as KL College of Engineering in 1980-81; deemed recognition 2009), overview | KL University official website | https://www.kluniversity.in/ (also fetched: https://library.kluniversity.in/) | 2026-12-31 |
| Government Polytechnic Mumbai | name, city (Mumbai), state (Maharashtra), type (polytechnic), established 1960, overview, courses: Diploma Computer Engineering + Diploma Information Technology (sandwich pattern), duration 3 years | Government Polytechnic Mumbai official website | http://gpmumbai.ac.in/gpmweb/ (also fetched: https://gpmumbai.ac.in/gpmweb/admissions/) | 2026-12-31 |

## Coverage counts

- Colleges: **20** (IIT 5, NIT 3, IIIT 2, government 5, deemed 3, private 1, polytechnic 1)
- States: Tamil Nadu 4, Maharashtra 3, Delhi 3, Telangana 3, Karnataka 2, Andhra Pradesh 2, Uttar Pradesh 1, Rajasthan 1, West Bengal 1
- Name / city / state / type / source: 20/20
- Established year: 20/20 (KL University recorded as 1980 from "1980-81" on its homepage)
- Overview: 20/20
- Colleges with at least one named course: **4/20** (7 courses total: NIT Warangal 1, IIIT Hyderabad 2, COEP 2, Government Polytechnic Mumbai 2)
- Courses with verified duration: **2/7** (the two GP Mumbai diplomas, 3 years). The five B.Tech courses have `duration_years: null` because the fetched pages named the programmes without stating duration.
- Courses with verified fee: **0/7**. Eligibility / minimum marks: **0/7**.
- Colleges with placements: **0/20**.
- Colleges with rankings: **3/20** (IIT Hyderabad NIRF 2025 Engineering 7; VIT NIRF 2025 Engineering 16; NIT Warangal NIRF 2023 Engineering 21 — all as stated on the institutes' own official pages, not fetched from NIRF; see NIRF failure above).

## What is NOT verified (honest gaps)

- **Fees: none.** No fetched official page gave a course fee together with an academic year. Government Polytechnic Mumbai's admissions page showed a total fee figure (Rs 10,276) with no academic year/period stated, so it was not recorded. Do not fill fees from aggregators; fetch official fee notifications per college/academic year instead.
- **Placements: none.** No fetched official page gave median/highest package or placement percentage tied to a specific year. Undated or branch-specific claims (e.g. GP Mumbai Rubber Technology "100% placements every year") were not recorded as placement stats.
- **Courses for 16/20 colleges: none recorded.** Their fetched official pages either gave only programme counts/levels or no programme list. Specific branch names seen only in search snippets were not used. Notably omitted as weak/stale evidence: IIIT Delhi B.Tech. CSE/ECE (only verified in its 2012-13 annual report), VIT B.Tech. CSE (only in a page "variants" list), IIT Hyderabad BTech in Artificial Intelligence (director's message), Anna University/Andhra University branch mentions.
- **Rankings for 17/20 colleges: none recorded.** NIRF's site was under maintenance (above). Stale/undated ranks on fetched pages were omitted: Anna University NIRF 2017 Engineering rank 8 (profile PDF), DTU's undated "27th best Engineering Institution" wording, Jadavpur's ranking counters (rendered as 0 in fetched text).
- **City naming choices:** IIT Hyderabad is recorded under Sangareddy (its official address: Kandi, Sangareddy, Telangana), not Hyderabad. NIT Karnataka under Surathkal (official location), not Mangaluru. NIT Warangal under Warangal, with its official venue address in Hanamkonda, Telangana noted. Rename only with a deliberate product decision, not as a data correction.
- **Andhra University type:** the fetched history page calls it a residential teaching-cum-affiliating multidisciplinary university in Visakhapatnam, Andhra Pradesh, but the lines fetched did not explicitly say "state/government university". It is recorded as `government`; re-verify the classification on an official page if strictness matters.
- **Private coverage is thin:** only 1/20 colleges is classified private (B.M.S. College of Engineering, which is private-enterprise-founded but also government-aided). SRM Institute of Science and Technology and R.V. College of Engineering official pages were fetched during research but dropped to keep the set at 20; they are candidates if more private/deemed coverage is wanted.
- **IIIT Delhi source is dated:** identity/establishment/address come from its official Annual Report 2012-13 PDF. Facts used are historical (creation in 2008, address), but a current official about page should replace it when fetched.
- **NIT Tiruchirappalli and NIT Karnataka sources** are official subdomains/legacy pages (department about page; RTI handbook), not their main about pages.
- No JoSAA/AICTE/state-counselling pages were needed for the fields recorded; nothing in the JSON is sourced from them. Cutoffs, seat matrices, accreditation status, intake, hostel/campus facilities, and contact details were out of scope and are unverified.
