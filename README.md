# NearU — Local Beta

NearU now runs **fully locally with no Supabase, no Docker and no database server**. All data is stored in your
browser (`localStorage`) and is seeded automatically the first time you open the app. Nothing is sent anywhere.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. That's it — no `.env` values are required.

## Beta accounts (all use the same password: `BetaDemo123!`)

| Account | Email | What it can do |
| --- | --- | --- |
| **Beta Demo Account** | `beta@demo.local` | Admin + merchant + resident, can reset demo data |
| Merchant | `merchant@demo.local` | Business owner (Min-ji Park) — owns most listings |
| Student | `student@demo.local` | Regular resident (Jun-ho Kim) with saved places & claimed offers |

Other seeded community members (same password): `seoyeon@`, `daniel@`, `hana@`, `taemin@` `demo.local`.
The login page has one-click buttons for the three main accounts. You can also register your own account.

## What's in the demo data

All names, addresses, people and reviews are **fictional**, set around Incheon (Inha University, Songdo, Bupyeong,
Chinatown, Sinpo, Juan, Yonghyeon, Guwol).

- 33 businesses — 30 published across 9 categories, 3 pending review for the admin queue — with coordinates, price level, amenities and weekly opening hours
- 24 offers (active, draft, paused and expired) and 16 coupon claims (claimed + redeemed)
- 20 events (upcoming, one draft, two past) across networking, sports, workshops, music, markets and culture
- 82 reviews with ratings, 18 community posts, 5 moderation reports, notifications and favourites
- ~1,100 analytics events over the last 30 days, so the merchant dashboard has real numbers
- 7 accounts spanning admin, business owner, business manager and resident roles

Dates are generated relative to the day the data is first created, so offers and events always look current.

## What changed from the Supabase version

- `src/lib/localdb.ts` — a small in-browser database that implements the Supabase calls the app used (queries, joins,
  auth, and the `claim_offer`, `verify_redemption` and `reset_demo_data` functions). Pages kept the same structure.
- `src/lib/seed.ts` — the seed data above.
- `src/lib/discover.ts` + `/api/ai/discover` — AI discovery now extracts filters (area, category, budget, amenities,
  late-night, etc.) and ranks results from the local data. Works with no AI key; set `AI_API_KEY` to refine parsing.
- Removed: `@supabase/*` packages, `supabase/` folder, SQL migrations, Docker script and all Supabase env vars.
- New: ratings + reviews (Explore and business pages), offline map in Explore (pins from coordinates), amenities and
  live offers on business pages, event category filters, saved events, platform totals in the admin panel.
- Forgot/reset password works locally (no email is sent; you go straight to choosing a new password).

## Resetting and backups

- **Admin panel → Reset demo data** (Beta Demo Account only) restores the demo records and keeps accounts/data created by normal users.
- **Settings → Erase everything & restore seed** wipes all local data in this browser, including accounts you created.
- **Settings → Download backup (JSON)** exports the data (password hashes are never included).
- Clearing your browser's site data also resets the app.

## Good to know

- Data lives **per browser profile and origin** (`localhost:3000`). A different browser, a private window or a different port starts with a fresh copy of the seed data.
- Passwords are stored as a salted hash in `localStorage`. That is fine for a local beta but is **not secure** — this build is not meant to be deployed as a multi-user service. A real backend is needed for that.
- Map directions still open Google Maps in a new tab; the in-app map is a lightweight pin view.
- Image upload, push notifications and native apps are not included.

## Validation

```bash
npm run typecheck
npm run build
```
# nearu-
