# Problem solving section

Purpose: show the owner's current public practice and contest statistics, with editable handles and section copy in admin.

Design: extend the existing black/paper/orange editorial portfolio. A large aggregate count precedes a two-column platform ledger; each platform shows solved counts, rating/rank, and an expandable breakdown. Use existing type, borders, and theme variables. Keep Tech Stack unchanged.

Primary actions: open the source profile, refresh statistics, edit handles and visibility in admin. Public ranks must say whether they are profile, country, contest, or practice-track ranks. Unknown values use an em dash; zero is reserved for confirmed zero. HackerRank track solves are explicitly scoped. Counts summed across platforms do not imply cross-platform deduplication.

Viewports: 1440x900 and 390x844. At narrow widths platform panels stack, labels wrap, links and disclosure controls remain accessible. Keyboard focus is visible; motion respects reduced motion.

States: loading keeps four platform placeholders; empty handles explain admin setup; errors retain source links and offer refresh; partial failures do not hide successful platforms; cached stale values retain their original timestamp; successful results show fetched times. Stats are public; editing settings requires the existing admin session.

Refresh: server-side cache for five minutes, request coalescing, cooldown for explicit refresh, source timeouts, Codeforces request spacing, and last successful data persisted for upstream outages. Refresh on page load, focus, and periodically while the page is visible. Never require platform passwords or expose third-party credentials.
