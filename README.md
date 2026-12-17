# JobFeed Importer & Nature Island Careers

Full-stack job aggregation, curation, and publishing platform combining the **Nature Island Careers** classified job board with **JobFeed Importer** — an administrative ingestion, normalization, and multi-format export console (`/jobfeed`).

---

## Supported Job Sources

JobFeed Importer only collects listings through **public APIs, structured feeds, or explicitly permissioned partner feeds**:

1. **Company Job Boards (Public ATS Endpoints)**
   - **Greenhouse**: Public Job Board API (`boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`)
   - **Lever**: Public Postings API (`api.lever.co/v0/postings/{token}`)
   - **Ashby**: Public Job Board API (`api.ashbyhq.com/posting-api/job-board/{token}`)
2. **Licensed APIs**
   - **Adzuna** (`api.adzuna.com/v1/api/jobs/...`) — requires admin credentials (`ADZUNA_APP_ID`, `ADZUNA_APP_KEY`) and provider attribution.
   - **USAJobs** (`data.usajobs.gov/api/search`) — requires `USAJOBS_API_KEY` and `USAJOBS_USER_AGENT`.
   - **Remotive** (`remotive.com/api/remote-jobs`) — public/licensed remote jobs feed with Remotive attribution.
3. **RSS / JSON Feeds & CSV Upload**
   - Admin supplies a valid RSS 2.0 / Atom / JSON feed URL or uploads CSV/Excel-compatible tabular files and maps columns to normalized job fields.
4. **Permissioned Partner Feeds (e.g. FirstJobKit)**
   - Disabled until the admin explicitly checks **"I have written permission or a license to use this data"** and logs who granted permission and the approval date.
5. **Manual Single-Job Entry**
   - Direct admin entry form producing standardized job records.

---

## Legal & Compliance Policy

- **No Unauthorized Scraping**: JobFeed Importer does **not** scrape HTML pages, ignore `robots.txt`, or bypass logins/CAPTCHAs. Sources without a supported API, structured feed, or logged written permission return `"Not supported."`.
- **Attribution & Original Apply Links**: Every imported listing retains its original `applyUrl` pointing directly to the employer or originating source, displays `Source: [name]`, and preserves required provider attribution text.
- **Suspicious Listing Screening**: Listings soliciting payments from applicants, requesting sensitive personal identity documents, or directing candidates exclusively to messaging-only contacts are automatically flagged and hidden for admin review.
- **Truthful Optional AI Cleanup**: Optional Gemini (`gemini-2.5-flash`) cleanup only classifies field/category, seniority level, work mode, and produces a concise 2-sentence summary. Missing salary, location, or company fields remain empty rather than invented.

---

## Environment Variables

Copy `.env.example` to `.env` for local development or configure secrets in your hosting environment:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side Gemini API key for optional job cleanup and Brand Voice analysis |
| `ADMIN_EMAIL` | Recommended | Google Sign-In email permitted to access JobFeed Importer (defaults to `info@natureislecareers.com` if unset) |
| `ADZUNA_APP_ID` | Optional | Adzuna API application ID |
| `ADZUNA_APP_KEY` | Optional | Adzuna API application key |
| `USAJOBS_API_KEY` | Optional | USAJobs API authorization key |
| `USAJOBS_USER_AGENT` | Optional | Contact User-Agent required by USAJobs (`AppName (email)`) |
| `REMOTIVE_API_KEY` | Optional | Remotive partner API key (if applicable) |
| `STRIPE_SECRET_KEY` | Optional | Server-side Stripe secret key for employer checkout |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Optional | Client-side Stripe publishable key |
| `APP_URL` | Runtime | Canonical base URL used for sitemaps, RSS links, and widget snippets |

Firebase client configuration is loaded from `firebase-applet-config.json`. When Firestore is unavailable or an admin is working offline, JobFeed Importer automatically falls back to persistent server storage and browser `localStorage`.

---

## Public Export & Publish Endpoints

- `GET /api/jobs` — Public JSON API with optional filters (`q`, `level`, `workMode`, `country`, `field`, `source`, `status`, `page`, `limit`).
- `GET /api/jobfeed/rss` — RSS 2.0 XML feed of active non-flagged jobs with original `applyUrl` links.
- `GET /api/jobfeed/csv` — RFC-4180 CSV export of normalized job listings.
- `GET /api/jobfeed/sitemap.xml` — XML sitemap of active job URLs.
- `GET /widget.js` — Embeddable vanilla JavaScript job-list widget (`<div id="jobfeed-widget"></div><script src=".../widget.js"></script>`).
