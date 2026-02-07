# Legal & Compliance Research: Job Discovery

**Last Updated:** February 2026  
**Purpose:** Document findings on legality of search-based job discovery and how to avoid scraping Google Jobs. Not legal advice; recommend lawyer review for production/commercial use.

---

## 1. Do Not Scrape Google Jobs (or Google Search)

- **Google Jobs** is a job aggregator with terms of service and technical measures that restrict automated scraping. Scraping it violates Google’s ToS and can create CFAA risk in the US if you bypass access controls.
- **Our approach:** Use a **search API** only to obtain **URLs**. Job data is then fetched from **destination sites** (ATS/company career pages), not from Google. We never scrape `google.com/search` or `google.com/jobs`.
- **Conclusion:** We avoid “scraping Google Jobs” by design. No job listing data is taken from Google’s own pages.

---

## 2. Three Layers of Legality

### 2.1 Using a Search API (Google, Bing, etc.)

**Google Custom Search JSON API**

- Requires accepting: Google APIs ToS, Programmable Search Engine ToS, and Custom Search JSON API Additional Terms.
- Programmable Search ToS (1.4): You must not *“crawl, spider, index or in any non-transitory manner store or cache information obtained from the Service (including Results)”*.
- **Implication:** Using the API to get links is allowed; **storing/caching those Results** (e.g. building a persistent index or DB from them) is not. Using URLs only transiently (fetch destination once, then store only what came from the destination) is a grey area; strict reading favours not persisting “Results” long term.

**Bing Web Search API**

- Has an explicit **“Non-display URL discovery”** exception: you may use search responses only to discover URLs for a user/customer query and copy those URLs in a **report or similar response** to **that user/customer**, with **significant additional valuable content**. You must **not**:
  - cache, copy, or store data/content from or **derived from** the search response (other than that limited URL copying in the report), or
  - use the data (including URLs) for a **search index** or **machine learning** (or similar algorithmic) use.
- **Implication:** **Real-time, per-request use** (get URLs → fetch jobs from those URLs → show to **that user** in a report with added value, e.g. fit score) can fit. **Storing** those jobs in a central DB is “content derived from the search response” and is **not** permitted under this exception.

**Practical takeaway**

- Use search APIs only for **session/request-scoped discovery**: query → URLs → fetch from ATS → show to that user with added content. **Do not** build a long-term job database from search-derived URLs.
- Any **persistent** job store should be populated only from **direct, permitted sources** (e.g. known ATS boards via their public APIs), not from “results of a search API.”

### 2.2 Getting Job Data from ATS / Career Pages (After You Have the URL)

- **Greenhouse / Lever:** Public Job Board / Postings APIs are intended for building career pages and custom job UIs. Using them to **fetch job data** (by board token or known URL) is the intended, compliant path.
- **Workable:** Same idea when using their public widget/API as documented.
- **Indeed / LinkedIn, etc.:** Generally prohibit scraping; they offer partner/API programs. Use official APIs or partnerships, not scraping.
- **Unknown or small career pages:** If we add a generic scraper, we must respect each site’s **ToS**, **robots.txt**, and **jurisdiction** (e.g. CFAA in the US, GDPR if we process personal data in the EU). Many sites forbid automated scraping; scraping job boards is often not legal without permission.

**Conclusion:** ATS public APIs / documented endpoints = compliant. Scraping job boards in general = high risk unless we have permission or a clear allowance.

### 2.3 Jurisdiction

- **US (CFAA):** Scraping **public** data without bypassing access controls is often considered permissible (EFF, some court rulings); bypassing technical measures can create CFAA risk.
- **EU/UK (GDPR):** Focus on **personal data**. Do not scrape or store candidate PII (names, emails, etc.) from job posts without a lawful basis.
- **Elsewhere:** e.g. Canada (PIPEDA), France — similar themes: consent/legitimate basis for personal data; computer misuse / ToS for access.

---

## 3. Compliant Architecture: What We Do and Don’t Do

| Do | Don’t |
|----|--------|
| Use a **search API** only to get **URLs** for real-time, per-user discovery. | Scrape `google.com/search`, `google.com/jobs`, or any Google page that serves job results. |
| From those URLs, **detect ATS** and use **existing clients** (Greenhouse, Workable, Lever) to pull job data. | Display or store “Google’s job results”; we display only our presentation of data from destination sites. |
| Show search-derived job data to the user with added value (e.g. fit score); treat as session/request-scoped. | Cache or store “Results” (or a permanent list of result URLs) from the search API beyond what’s needed for that request/session. |
| Populate **persistent job DB** only from **direct ATS board sync** (known boards, public APIs). | Store job records in the DB **because** they were discovered via search (“derived from” the search response). |
| Use only approved search APIs and ATS/public APIs. | Scrape third-party job boards without permission or explicit allowance. |

---

## 4. Session-Scoped Search Flow (If Using Bing “URL Discovery”)

- For a **user query**: call search API → get URLs → resolve ATS from URL → fetch jobs from ATS (API or one-off page load) → return to **that user** in a report with added value (e.g. fit score).
- Treat this as “URL discovery” + “report to that user”; do not feed this into a shared job DB or search index.
- **Persistent job store:** Only from **known ATS boards** (and similar) via their **public APIs**. No Google Jobs, no search-result-derived DB.

---

## 5. Recommendations

1. **Implement:** Search API for **real-time URL discovery** → detect ATS from URL → use existing Greenhouse/Workable/Lever clients to pull job data → show to user with added value; **do not** persist those jobs into the central DB.
2. **Persist:** Only jobs from **direct ATS board sync** (no search-derived URLs).
3. **Avoid:** Scraping Google, Google Jobs, or third-party job boards; use only approved search APIs and ATS/public APIs.
4. **Deep research / legal:** Read full ToS of the chosen search API (Google and/or Bing) and of any job board we might scrape; check **robots.txt** and developer/API docs for each target; if we add broad scraping or commercial use at scale, get a **lawyer’s review** (one-off cost for clarity on CFAA, GDPR, and contracts).

---

## 6. Reference Links

- [Programmable Search Engine Terms of Service](https://support.google.com/programmable-search/answer/1714300?hl=en)
- [Custom Search JSON API Additional Terms](https://developers.google.com/custom-search/terms)
- [Bing Search API Use and Display Requirements](https://learn.microsoft.com/en-us/bing/search-apis/bing-web-search/use-display-requirements) (incl. “Non-display URL discovery”)
- [Greenhouse Job Board API](https://developers.greenhouse.io/job-board.html)
- [Lever Postings API](https://hire.lever.co/developer/documentation)
- [SerpApi Legal](https://serpapi.com/legal) (if considering third-party search API)
