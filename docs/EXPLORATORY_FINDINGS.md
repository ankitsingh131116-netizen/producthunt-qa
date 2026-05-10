# Exploratory Testing & Security Findings for Product Hunt

**Tested by:** Ankit Singh | **Date:** May 10, 2026 | **Scope:** producthunt.com and GraphQL API v2

---

## How I Tested

I spent time poking at both the website and the API to see how they behave outside the happy path. I used curl for raw HTTP probing, Playwright for browser-based checks, and manual multi-tab testing in Chrome. Everything was read-only -- I didn't try to modify any data, exploit anything, or hammer the rate limits.

Here's what I found.

---

## UI Bugs

### UI-BUG-01: Logging out in one tab doesn't log you out of other tabs (High)

This is a real session management bug. If you have Product Hunt open in multiple browser tabs and you log out from one tab, the other tabs still show you as logged in. When you go back to one of those tabs and refresh, you're still in a logged-in state. You can continue browsing, upvoting, and interacting as if you never logged out.

**Steps to reproduce:**
1. Log in to Product Hunt
2. Open the same site in a second browser tab
3. In Tab 1, click your avatar and log out
4. Switch to Tab 2 and refresh the page
5. You're still logged in

**Expected behavior:** Logging out should invalidate the session server-side. When any other tab refreshes, the server should recognize the session is invalid and force a logged-out state.

**Why this matters:** If someone logs out on a shared computer and walks away, another person could refresh a leftover tab and have full access to the previous user's account. This is a security issue, not just a UX annoyance.

**Recommendation:** Invalidate the session token server-side on logout, not just clear the client-side cookie. Alternatively, implement a short-lived session check (polling or BroadcastChannel API) so other tabs detect the logout within seconds.

### UI-BUG-02: Upvote count increases for logged-out users without completing login (High)

When you're logged out and click the upvote button on a product, the vote count visually increments immediately -- before you've logged in. A login/signup popup appears, but even if you close that popup without logging in, the upvote count still shows the incremented number for that tab session.

**Steps to reproduce:**
1. Open a product page while logged out
2. Note the current upvote count (e.g., 150)
3. Click the upvote button
4. A login popup appears -- close it without signing in
5. The upvote count now shows 151

**Expected behavior:** The vote count should not change until the user actually completes authentication and the vote is persisted server-side. If the user dismisses the login prompt, the count should revert to the original number.

**Why this matters:** This creates a false impression of engagement. Users see inflated vote counts, and makers might think they're getting more traction than they actually are. The daily leaderboard is the core product -- vote integrity is everything.

**Recommendation:** Don't optimistically update the vote count until the upvote API call succeeds. If the user isn't authenticated, show the login prompt first and only increment the count after a successful vote response.

### UI-BUG-03: HTTP link in the 404 error page (Low)

The API's 404 HTML page has a link pointing to `http://producthunt.com` (not HTTPS). HSTS would upgrade this in most browsers, but it's still sloppy and could cause a brief insecure redirect for first-time visitors.

### UI-BUG-04: CSRF token cookie expires in 20 years (Low)

The `/v2/docs` page sets a `csrf_token` cookie that expires in 2046. CSRF tokens are supposed to be short-lived -- session-scoped or a few hours at most. A 20-year CSRF token basically defeats the purpose.

---

## API Bugs

### API-BUG-01: Sending garbage JSON gives you a silent empty response (Medium)

If you send `Content-Type: application/json` but the body is just random text (not valid JSON), the API returns a completely empty 200 response. No error message, no body, nothing. It should return a 400 with a clear parse error. Silent failures like this are painful to debug in production pipelines.

### API-BUG-02: CORS preflight is broken (Medium)

OPTIONS requests to the GraphQL endpoint return a 404 with HTML. This means any browser-based JavaScript app trying to call the API directly will fail on the CORS preflight check. I noticed the `Vary: Origin` header is present on POST responses, so it looks like CORS was partially set up but the preflight handler was missed. This might be intentional (forcing server-to-server usage), but it's not documented anywhere.

### API-BUG-03: Client-only tokens silently redact user data (Medium)

When you use a developer token (which is a client-level token without user context) to query a user profile, the `username` field comes back as `[REDACTED]` and `createdAt` comes back as `null`. The schema says both of these are non-nullable (`String!` and `DateTime!`), so this is a contract violation. There's no error, no warning -- the data just quietly comes back wrong. Anyone building user-facing features with a client-only token is going to hit this and have no idea why.

### API-BUG-04: Error messages leak scope implementation details (Low)

When you send a request without a valid token, the error comes back with a helpful suggestion like *"Please also make sure you require the correct scopes. Eg 'private public'..."*. That's great for developers reading docs, but in production, it gives potential attackers a free hint about how the authorization model works. I'd recommend keeping error messages generic and putting the detailed guidance in the documentation instead.

### API-BUG-05: Missing Content-Type isn't rejected properly (Low)

If you send a POST without the `Content-Type: application/json` header, the API doesn't reject it with a 415. Instead, it tries to parse the body, fails, and returns a "query missing" error. It's not a security risk, but it makes debugging harder for anyone integrating with the API.

### API-BUG-06: GET requests return an HTML error page (Low)

Sending a GET to the GraphQL endpoint gives back a styled HTML "Page not found" page. Since API clients expect JSON, this is confusing. A JSON response with a 405 status would be cleaner.

---

## API Data Observations

These came up while building and running the API test suite against real data.

### API-DATA-01: The GitHub schema doesn't match the docs

The schema file on GitHub includes types like `Goal`, `MakerGroup`, and `MakerProject` with full CRUD mutations, but the official API docs only list `userFollow` and `userFollowUndo`. Either the GitHub schema is ahead of what's deployed, or there are undocumented endpoints. Either way, developers are going to be confused.

### API-DATA-02: The `website` field on posts is a redirect URL

When you query a post's `website` field, you don't get a direct link to the product's site. You get a Product Hunt tracking redirect URL. This is worth documenting clearly for API consumers who might not expect the extra redirect hop.

### API-DATA-03: The `url` field on posts isn't what you'd expect

I assumed `post.url` would return something like `/posts/chatgpt`. Instead, it returns a product-page URL with UTM tracking parameters baked in, like `producthunt.com/products/chatgpt?utm_campaign=producthunt-api&...`. Not a bug exactly, but definitely surprising if you're building something that displays these URLs.

### API-DATA-04: Some collections have empty taglines

The schema says `tagline` is `String!` (required, non-null). And technically it's not null -- but some featured collections return an empty string `""`. If you're displaying these in a UI, you'll get blank spots where the tagline should be.

---

## Positive Findings & Observations

### UI-OBS-01: Cloudflare bot protection is active (Informational)

Plain curl requests to producthunt.com get a 403 Cloudflare challenge page. This is standard and expected -- it just means E2E tests need to run in a real browser (Playwright handles this fine).

### UI-OBS-02: Security headers look solid (Positive)

The website has a strong set of security headers:
- Clickjacking protection (`X-Frame-Options: SAMEORIGIN`)
- MIME sniffing prevention (`X-Content-Type-Options: nosniff`)
- HSTS with subdomain coverage and preload flag
- Cross-origin isolation headers (COEP, COOP, CORP)
- A restrictive Permissions-Policy that blocks access to camera, microphone, etc.

One small note: the HSTS max-age is 30 days, but the HSTS preload list recommends at least 1 year. Not urgent, but worth bumping.

### UI-OBS-03: Different referrer policies for API vs website (Low)

The website sends `Referrer-Policy: same-origin` (strict) while the API sends `strict-origin-when-cross-origin` (leaks the origin on cross-origin requests). The API policy is acceptable, but it's worth being intentional about the difference.

### API-OBS-01: Full API schema is public on GitHub (Informational)

Even though all queries need authentication, the entire GraphQL schema is published at `producthunt/producthunt-api` on GitHub. This isn't necessarily a problem for a public API, but the team should make sure the published schema actually matches what's deployed. If it drifts, developers end up trying queries that don't work.

### API-OBS-02: Session cookies are set up correctly (Positive)

The `_producthunt_session_production` cookie has `Secure`, `HttpOnly`, and `SameSite=Lax` flags, which is exactly right. Cloudflare's `__cf_bm` cookie is also properly secured.

### API-OBS-03: No rate limiting on failed auth attempts? (Informational)

When a request fails with a 401, no `X-Rate-Limit-*` headers come back. This raises a question: are unauthenticated requests rate-limited at all? If not, someone could brute-force tokens against the auth endpoint. It's possible Cloudflare handles this, but I couldn't confirm from the outside. Worth checking with the infrastructure team.

---

## Summary

| ID | Severity | Area | What I found |
|----|----------|------|--------------|
| UI-BUG-01 | **High** | Web | Logout doesn't invalidate sessions in other tabs |
| UI-BUG-02 | **High** | Web | Upvote count inflates for logged-out users without completing login |
| API-BUG-01 | Medium | API | Garbage JSON body returns a silent empty 200 |
| API-BUG-02 | Medium | API | CORS preflight is broken, blocking browser clients |
| API-BUG-03 | Medium | API | Client tokens silently redact usernames and null out createdAt |
| API-BUG-04 | Low | API | Error messages leak scope implementation details |
| API-BUG-05 | Low | API | Missing Content-Type isn't rejected with 415 |
| API-BUG-06 | Low | API | GET request returns HTML instead of JSON 405 |
| UI-BUG-03 | Low | Web | HTTP link (not HTTPS) on the 404 page |
| UI-BUG-04 | Low | Web | CSRF token cookie expires in 20 years |
| API-DATA-01 | Info | API | GitHub schema is out of sync with the documented API |
| API-DATA-02 | Info | API | Post `website` field is a tracking redirect URL |
| API-DATA-03 | Info | API | Post `url` includes UTM params, not a clean permalink |
| API-DATA-04 | Info | API | Empty taglines on some collections despite `String!` type |
| API-OBS-01 | Info | API | Full schema is public on GitHub |
| API-OBS-02 | Positive | Web | Session cookies have the right security flags |
| UI-OBS-02 | Positive | Web | Strong security headers across the board |
