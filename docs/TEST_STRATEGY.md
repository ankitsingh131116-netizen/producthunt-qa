# Test Strategy for Product Hunt

**Written by:** Ankit Singh | **Date:** May 10, 2026 | **Covers:** producthunt.com and the public GraphQL API (v2)

---

## Why Quality Matters Here

Product Hunt runs on trust. Every day, makers put their work out there and the community decides what rises to the top. If the leaderboard is wrong, if votes don't count, or if a product page shows the wrong info, people notice immediately. It's not just a bug -- it's a credibility hit.

During exploratory testing, I found two bugs that go straight to the heart of this: upvote counts can inflate without the user actually logging in, and logging out in one tab doesn't log you out everywhere. Both of these undermine user trust in the platform's integrity.

On top of that, there's a public API that third-party tools and integrations depend on. If a field quietly changes or pagination breaks, someone's dashboard goes down and they have no idea why until their users complain.

So the stakes aren't theoretical. Quality failures here hurt real people and real businesses.

## What I'd Focus On First

I've ranked these by how much damage a failure would cause:

| Priority | Area | Why it matters |
|----------|------|----------------|
| **P0** | **The daily leaderboard and voting** | This is the product. If rankings are off, vote counts drift, or the timezone-based reset misbehaves, the whole platform loses trust overnight. The upvote inflation bug I found (UI-BUG-02) is a live example. |
| **P0** | **API contracts** | External developers build on top of this schema. If a field disappears or a type changes without warning, their apps break silently. |
| **P0** | **Session management** | Logout must invalidate sessions everywhere. The multi-tab logout bug (UI-BUG-01) means a logged-out user can still be accessed from another tab -- a real security risk on shared machines. |
| **P1** | **How product pages render** | If the name, tagline, screenshots, or comments on a product page don't match what the API returns, users get confused and makers get frustrated. |
| **P1** | **Auth and permissions** | OAuth scopes need to actually enforce boundaries. If a public-only token can access private data, that's a security incident. |
| **P2** | **Search and browsing** | People rely on categories, topics, and search to find things. If those break, engagement drops quietly. |
| **P2** | **Speed and rate limiting** | The homepage needs to be fast, especially during peak launch hours. And rate limits need to work so no one can abuse the API. |

## How I'd Test It

- **End-to-end tests with Playwright** -- I cover the core user journeys: loading the homepage with all its sections, viewing a product and clicking upvote, searching and clicking through to results, browsing topics, navigating via header links, and verifying mobile rendering. These run in a real headless browser with a single 45-second timeout per test. A custom Playwright fixture handles Cloudflare bot protection transparently.
- **API tests with Bun and TypeScript** -- I validate that the GraphQL API returns what the schema promises. That means checking ranked post queries, topic and user lookups, cursor-based pagination, Zod schema contract validation, and error handling for malformed queries and missing auth. Bun makes this fast.
- **Hands-on exploratory testing** -- Some things you only find by poking around. I manually tested multi-tab sessions, upvote behavior without login, edge cases in error responses, and security headers. All findings go in a written report for the team.
- **Down the road: visual regression** -- I'd add screenshot comparisons so we catch layout shifts and styling bugs automatically.
- **Down the road: load testing** -- To simulate launch-day traffic, but that needs access to a staging environment or coordination with infrastructure.

## What I'd Skip (and Why)

- **Unit tests** -- That's the dev team's job. I don't own the application code.
- **Payment and premium features** -- I can't see into the billing system from the outside, so I can't meaningfully test it.
- **Mobile apps** -- They'd need a completely separate setup with Appium or Detox. Out of scope for now.
- **Full-scale load testing** -- I'd need infrastructure access and SRE coordination to do this safely against production.

## General Approach

Everything runs against the live production site and API. I'm not seeding test data -- instead I use stable, well-known reference points (like established usernames and popular product slugs) and keep them in a single fixtures file so they're easy to update. All tests are read-only. Nothing destructive. CI runs on every push and PR through GitHub Actions.

The E2E tests go beyond checking that pages load. They click buttons, follow links, and verify the resulting state changes -- upvote prompts appearing, URLs changing after navigation, subcategory pages loading. This catches real user-facing regressions, not just "page didn't crash."
