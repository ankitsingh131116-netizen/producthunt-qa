# Product Hunt QA Suite

This is a quality assurance project for [Product Hunt](https://www.producthunt.com). It includes a test strategy, a written report of bugs and security observations I found during exploratory testing, and two automated test suites -- one for the web app (Playwright) and one for the GraphQL API (Bun + TypeScript).

Everything here is designed to be CI-ready, easy to run locally, and straightforward enough for another engineer to pick up and extend.

## What's in the Repo

```
producthunt-qa/
├── docs/
│   ├── TEST_STRATEGY.md          # My approach to testing this product
│   └── EXPLORATORY_FINDINGS.md   # Bugs, quirks, and security observations
├── api/                          # API tests (TypeScript + Bun)
│   ├── src/
│   │   ├── client.ts             # Typed GraphQL client wrapper
│   │   ├── types.ts              # Zod schemas for runtime validation
│   │   └── fixtures.ts           # Reference data (known slugs, usernames)
│   └── tests/
│       ├── queries.test.ts       # Core queries: posts, topics, users
│       ├── pagination.test.ts    # Cursor-based pagination
│       ├── schema-contracts.test.ts # Zod schema contract validation
│       └── errors.test.ts        # Malformed queries and auth failures
├── e2e/                          # Browser tests (Playwright)
│   ├── playwright.config.ts      # 45s timeout, Chromium, CI-ready
│   └── tests/
│       ├── fixtures.ts           # Custom test fixture with Cloudflare warmup + routes
│       ├── homepage.spec.ts      # All major sections: nav, launches, forums, footer
│       ├── product-detail.spec.ts # Product content + upvote triggers auth prompt
│       ├── search.spec.ts        # Results load + click navigates to product
│       ├── topics.spec.ts        # Subcategories visible + click navigates away
│       ├── navigation.spec.ts    # Click header nav links + verify URL changes
│       └── responsive.spec.ts    # Mobile viewport: product headings + hamburger menu
├── .github/workflows/ci.yml     # Runs both suites on every push and PR
├── .env.example                  # Template for your API token
└── README.md
```

## Getting Started

### You'll need

- [Node.js](https://nodejs.org/) 18 or higher
- [Bun](https://bun.sh/) 1.0 or higher
- A free Product Hunt API token from https://www.producthunt.com/v2/oauth/applications

### Setup

```bash
git clone <repo-url>
cd producthunt-qa

# Add your API token
cp .env.example .env
# Open .env and paste your developer token

# Install API test dependencies
cd api && bun install && cd ..

# Install E2E test dependencies
cd e2e && npm install && npx playwright install chromium && cd ..
```

## Running the Tests

### API tests (8 tests, takes about 5 seconds)

```bash
cd api
bun test
```

### E2E browser tests (6 scenarios, takes about 35 seconds)

```bash
cd e2e
npx playwright test              # headless
npx playwright test --headed     # watch in a real browser
npx playwright test --debug      # step through interactively
npx playwright show-report       # open the HTML report
```

### In CI

Both suites run automatically through GitHub Actions whenever you push to `main` or open a PR. The API tests need a `PH_API_TOKEN` secret configured in the repository settings.

## What the Tests Cover

### Browser tests (Playwright -- 6 scenarios)

| File | What it checks | Interaction |
|------|----------------|-------------|
| `homepage.spec.ts` | Header nav (Launches, Forums), 4 product sections (today/yesterday/week/month), trending forums sidebar, footer | -- |
| `product-detail.spec.ts` | Title contains "ChatGPT", product content, upvote button visible | Clicks upvote -> verifies login prompt appears |
| `search.spec.ts` | Search results page loads with product links | Clicks first result -> verifies URL navigates to `/products/` |
| `topics.spec.ts` | H1 "Artificial Intelligence" heading, "AI Agents" subcategory link | Clicks subcategory -> verifies URL changes |
| `navigation.spec.ts` | Homepage loads, "Forums" link in header | Clicks Forums -> verifies URL changes to `/discussions` or `/forums` |
| `responsive.spec.ts` | Mobile viewport (390px), "Top Products Launching Today" heading, hamburger menu icon | -- |

### API tests (Bun -- 8 tests)

| File | Tests | What it checks |
|------|-------|----------------|
| `queries.test.ts` | 4 | Ranked posts, post by slug, topic by slug, user profile lookup |
| `pagination.test.ts` | 1 | Cursor-based pagination with no overlap between pages |
| `schema-contracts.test.ts` | 1 | Post response validated against a Zod schema |
| `errors.test.ts` | 2 | Malformed query returns errors, invalid token is rejected |

## What I Found

The full writeup is in [docs/EXPLORATORY_FINDINGS.md](docs/EXPLORATORY_FINDINGS.md). Here are the highlights:

**Two high-severity bugs:**
- **Logout doesn't work across tabs.** If you log out in one tab, other tabs still show you as logged in after refresh. On a shared computer, this means someone else could access your account from a leftover tab.
- **Upvote count inflates without login.** Clicking upvote while logged out visually increments the count before you authenticate. If you close the login popup, the count stays inflated. This directly undermines vote integrity on the daily leaderboard.

**Medium-severity API issues:**
- Sending malformed JSON to the API returns a silent empty 200 response -- no error, no body.
- CORS preflight requests fail with a 404 HTML page, blocking browser-based API clients.
- Client-only tokens silently redact user data (username comes back as `[REDACTED]`, createdAt as `null`).

**The good news:**
- Session cookies have proper security flags (Secure, HttpOnly, SameSite).
- The website has strong security headers across the board.
- Rate limiting works as documented on authenticated requests.

## Why I Built It This Way

| Choice | Reasoning |
|--------|-----------|
| **Two separate packages** | Playwright needs Node, the API tests use Bun. Keeping them separate means independent installs, independent CI jobs, and no runtime conflicts. |
| **Bun for API tests** | It runs TypeScript natively, starts in ~50ms, and has a built-in test runner. No build step, no config fuss. |
| **Playwright for browser tests** | It's the industry standard. Auto-waiting means I don't need brittle `setTimeout` calls, and it generates useful HTML reports. |
| **Custom Playwright fixture** | Product Hunt uses Cloudflare bot protection. Instead of per-test hacks, I extended Playwright's `test` object with a custom `page` fixture that establishes a Cloudflare session once per test context. Every spec imports `test` from `fixtures.ts` and gets a working session automatically. |
| **Single 45s test timeout** | Rather than scattering separate timeouts for navigation, actions, and assertions, there's one 45-second budget per test. Simpler to reason about and enough headroom for a live production site behind Cloudflare. |
| **Zod schemas** | TypeScript checks types at compile time, but Zod checks them at runtime against real API responses. If Product Hunt quietly removes a field, the schema test catches it. |
| **Click interactions + state validation** | E2E tests don't just check that pages load. They click upvote buttons, search results, nav links, and subcategory links, then verify the resulting state change (URL change, login prompt, page navigation). |
| **`data-test` attributes for stable locators** | Where Product Hunt provides `data-test` attributes (like `header-nav-link-launches`), I use them instead of text matchers that break when copy changes or multiple elements match. |
| **Read-only tests, no data seeding** | This is a live production app I don't control. Every test is a read operation against stable, well-known data. |
| **Token in `.env`** | The `.env.example` file shows what's needed. The actual token stays in `.env` (gitignored). CI pulls it from GitHub Secrets. |

## What I'd Do Next

If I had more time, here's where I'd go:

- **Automate the multi-tab logout bug** -- Write a Playwright test with two browser contexts sharing the same storage state, log out in one, refresh the other, and assert the session is invalidated.
- **Automate the upvote inflation bug** -- Write a test that captures the vote count, clicks upvote, dismisses the login popup, and asserts the count reverts.
- **Visual regression** -- Screenshot comparisons for product cards and responsive layouts using Playwright snapshots.
- **Schema drift detection** -- Periodically pull the live schema and diff it against a saved baseline to catch undocumented changes.
- **Performance tracking** -- Measure API response times and web vitals (LCP, CLS) over time to catch regressions early.
- **Write operation testing** -- Test mutations like follow/unfollow with a dedicated test account on staging.
- **Cross-browser coverage** -- Add Firefox and WebKit to the Playwright config.
- **Accessibility** -- Hook up axe-core to flag WCAG violations automatically.
