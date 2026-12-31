# SEO and Growth Plan — NEXUS AI

Simple plan to make the website appear on Google and become popular.
Live site: https://nexus-ai-murex-two.vercel.app

## Honest expectations first

- **Top result for your own unique name:** achievable. If the name is unique
  (for example Placedly or Navora), searching that name can show your site
  first within days to weeks after indexing.
- **Top result for generic words** like "AI career platform" or "resume
  analyser": this takes months. Big companies already rank there. Google
  ranks sites with useful content, many visitors, and many other sites
  linking to them. Nobody can guarantee #1. Anyone promising instant #1 is
  selling a scam.
- **"Nexus AI" is a crowded name.** Many big sites use it, so ranking for
  that exact search is hard. A unique name is the single biggest SEO help.
- Popularity comes from people, not tricks: students sharing the link,
  useful free content, and backlinks (other sites linking to you).
  Never buy fake traffic or fake backlinks — Google can punish the site.

## What is already done in the code (2026-12-31 / 2027-01-01)

- `robots.txt` — tells Google which pages to index (public) and which to
  skip (admin, dashboard, API, private pages).
- `sitemap.xml` — list of public pages including every published college
  page, so Google finds them fast.
- Page titles, descriptions, keywords for Indian students.
- OpenGraph + Twitter cards with a generated black/lime preview image —
  when you share the link on WhatsApp/LinkedIn/X, it shows a nice card.
- Structured data (JSON-LD: WebSite, Organization, SoftwareApplication) —
  helps Google understand the site. No fake ratings or user counts.
- Canonical URL, index/follow settings, fast loading, mobile-friendly.
- Central site config (`app/src/lib/site.ts`) — rename in one place.

## Your step 1: Google Search Console (free, 5 minutes)

This is the most important step. It tells Google your site exists.

1. Open https://search.google.com/search-console in Chrome.
2. Sign in with your Gmail.
3. Click **Add property** → choose **URL prefix**.
4. Paste: `https://nexus-ai-murex-two.vercel.app` → **Continue**.
5. Google asks to verify ownership. Easiest: **HTML tag** method.
   Copy the meta tag value and give it to Muse — it will be added to the
   site code and redeployed. Then click **Verify**.
   (Alternative: verify through Vercel DNS later when you buy a domain.)
6. After verification: left menu → **Sitemaps** → type `sitemap.xml` →
   **Submit**.
7. Left menu → **URL inspection** → paste your homepage URL →
   **Request indexing**. Do the same for `/colleges`.
8. Wait. Indexing usually starts in a few days. Check **Pages** report
   weekly to see how many pages Google indexed.

## Your step 2: Bing Webmaster Tools (free, 3 minutes)

1. Open https://www.bing.com/webmasters
2. Sign in, choose **Import from Google Search Console** (fastest), or add
   the site manually and submit the same sitemap.
3. Bing also powers DuckDuckGo and some AI search answers.

## Your step 3: Claim your name everywhere (free)

Use the same name + same profile photo + website link on:

- LinkedIn (personal profile + a company page for the product)
- GitHub (already done — add the live URL to repo About section)
- Instagram, X (Twitter), YouTube, Telegram channel
- Product Hunt (launch later when ready — see below)

Every profile linking to your site is a real backlink.

## Content plan — this is how generic searches are won

Google ranks helpful pages. Add these public pages over time (Muse can
build them; you approve):

1. **College pages** — already have 20 sourced colleges. Grow to 50+.
   Each college page can rank for "XYZ college fees / placements" searches.
   Only verified, sourced facts. Never invent numbers.
2. **Interview question guides** — one public page per topic:
   "Python interview questions for freshers", "SQL interview questions",
   "HR interview questions and answers", etc. (11 topics already in app.)
3. **Resume guides** — "Fresher resume format India", "B.Tech resume
   examples", with a button to try the free analyser.
4. **Roadmap guides** — "How to become a data analyst after B.Tech",
   "Full stack developer roadmap 2027".
5. **Blog** — 1 short post per week: placement tips, your building story,
   student success stories (only real ones, with permission).

Rule: write for students first, Google second. No copied content.

## Sharing checklist (backlinks + users)

- [ ] WhatsApp: share website link (not APK) in college/class groups with
      one line: what it does + free. Do not spam the same group daily.
- [ ] Instagram: reel showing the app (screen recording), link in bio.
- [ ] LinkedIn: post your building story — "I built an AI career platform
      for Indian students" with screenshots and link. Pin it.
- [ ] GitHub README: live link at the top (done in repo; verify visible).
- [ ] College: ask placement cell / faculty / coding club to share.
      One college website link is worth more than 100 random links.
- [ ] Product Hunt: launch when AI live mode + email confirmation are on.
      Prepare screenshots, tagline, first comment.
- [ ] Dev.to / Hashnode: write "How I built NEXUS AI with Next.js and
      Supabase" — developers share these, and they link back.
- [ ] Friends with YouTube/Instagram pages: honest review requests.

## Weekly growth actions (30 minutes/week)

1. Check Search Console: impressions, clicks, top searches. Note growth.
2. Publish or improve one content page (guide/college/blog).
3. Share one useful post (LinkedIn/Instagram/WhatsApp) linking to it.
4. Reply to every user feedback/report in admin.
5. Ask 5 new students to try it and tell you one problem.

## Metrics to track (simple)

| Metric | Where | Good sign |
| --- | --- | --- |
| Indexed pages | Search Console → Pages | Growing every week |
| Impressions / clicks | Search Console → Performance | Growing month to month |
| Registered users | Admin dashboard | New users every week |
| Returning users | Admin / Vercel analytics | Students come back |
| Top search words | Search Console | Your brand name first, then topics |

## Later, when ready (small cost, big trust)

- **Custom domain** (for example `placedly.in`, ~₹500–900/year): shorter,
  professional, better for Google and sharing than a vercel.app subdomain.
  Muse can connect it to Vercel after you buy it.
- **Email confirmation + SMTP** before big public promotion.
- **Live AI key in Vercel** so mentor answers are real AI.

## Timeline you can expect

- Week 1: Google indexes homepage + colleges after Search Console setup.
- Month 1: brand-name search shows your site; first organic visitors.
- Months 2–6: topic pages start ranking if content + sharing continue.
- Popularity = consistent content + real students + word of mouth.
  There is no shortcut, but the foundation is now correct.
