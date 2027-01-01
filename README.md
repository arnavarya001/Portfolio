# Arnav Arya — Portfolio

A responsive single-page portfolio built with React, Tailwind CSS, Framer Motion and Lucide icons.

The Projects section reviews and ranks 22 GitHub projects. It includes score and tier badges, featured work, search, tier/focus/technology filters, score sorting and project detail modals with live demo links. Three additional projects described in the supplied CV appear in a separate section with source review pending. The complete source-based review is in `PROJECT_AUDIT.md` and is also served with the built site.

## Run locally

```sh
npm install
# terminal 1: the API + admin backend
npm run server

# terminal 2: the Vite frontend
npm run dev
```

Create a production build with `npm run build`; preview it with `npm run preview`.

## Admin content management

Open `http://localhost:5173/admin` while the backend is running. The local default login is `admin` / `portfolio-admin`. Before deploying, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in the server environment.

The admin page can create, edit, publish/unpublish, and delete projects. The **Site & media** tab edits profile copy, profile picture, resume, links, skills, about-story cards and education. The **Certificates** tab adds and edits credentials. Project data is persisted to `server/data/projects.json` and site content to `server/data/site.json`; missing files are seeded from the bundled defaults. The public portfolio reads `/api/projects` and `/api/settings` on load and keeps the bundled data as an offline fallback.

The Open Source section fetches merged public pull requests from GitHub using the editable GitHub username in Site & media. It groups the results by organization/repository and refreshes from GitHub on page load; the admin preview has a force-refresh button. Set `GITHUB_TOKEN` on the backend if you need GitHub's authenticated API rate limit.

The **Problem solving** admin tab manages LeetCode, HackerRank, Codeforces and CodeChef handles, platform visibility, and section text. Use **Fetch preview** to check unsaved handles, then **Save problem solving**. The public section shows solved counts, ratings, correctly scoped ranks, difficulty/track breakdowns and recent contest rating history where available. It refreshes on load, when returning to the page, and every five minutes while visible. **Refresh stats** requests an earlier update, subject to a 30-second cooldown.

`GET /api/problem-solving` aggregates public platform data server-side. LeetCode uses its public profile GraphQL endpoint; Codeforces uses its official API with request spacing and unique accepted-problem counting; CodeChef reads its public profile; HackerRank reads public badge and practice-track data. HackerRank's count is labeled **Public track solves**, and its ranks belong to named tracks. Totals sum platform counts and do not deduplicate problems across websites. Missing data is displayed as unavailable rather than zero. Public endpoints can change or become unavailable, so each platform fails independently; last successful results persist in the ignored `server/data/problem-solving-cache.json` file and are marked stale during an outage. No platform login or API key is required.

Run `node --test server/problem-solving.test.mjs` to verify parsing, deduplication, partial failures, handle validation, cache cooldown, coalescing and persisted stale-data fallback.

For a built production server:

```sh
npm run build
ADMIN_USERNAME=your-name ADMIN_PASSWORD=use-a-strong-password npm start
```

## Personalize before publishing

- Contact email is configured in `src/App.jsx` (`CONTACT_EMAIL = 'arnavarya2004@gmail.com'`). The contact form delivers messages directly to Gmail via FormSubmit with automatic mail client fallback.
- Check `PROJECT_AUDIT.md` before updating project descriptions or scores. The Guidance repository is currently inaccessible at its supplied GitHub URL; its entry is marked provisional.
- Project cards use source-derived interface previews, with the repository-provided Helpdesk artwork clearly labeled. Detail views embed the live deployment when its host permits it.
- Update the editable milestone placeholders in `src/App.jsx` with verified achievements, certifications, competitions or workshops.
- Replace the concept interface previews with real screenshots when you have them.
- `public/resume.pdf` is the CV supplied for this portfolio. Keep the file updated when the CV changes.

The design uses CSS and Framer Motion for its interactions. It respects reduced-motion preferences and avoids invented project URLs, experience, statistics and contact details. Team contributions and unverified deployment behavior are called out in the audit rather than presented as independent or confirmed work.
