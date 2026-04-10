@AGENTS.md

# Quorum — Group Decision Layer for Travel

Group trip planning app that takes groups from WhatsApp chaos to a confirmed trip.

## Stack
- **Framework**: Next.js 16.2.2 (App Router, Turbopack)
- **Database/Auth/Realtime**: Supabase (PostgreSQL + Phone OTP + Realtime subscriptions)
- **UI**: React 19, Tailwind CSS v4, Lucide React
- **Language**: TypeScript

## Project Structure
```
app/
  page.tsx                        # Home: landing (unauthenticated) or trip list
  auth/page.tsx                   # Phone OTP → 6-digit code → Name collection
  trips/new/page.tsx              # Create trip form
  trips/[id]/page.tsx             # Trip dashboard (server component, auto-joins member)
  trips/[id]/dates/page.tsx       # Date availability calendar + heatmap
  trips/[id]/destinations/page.tsx # Destination voting cards
  trips/[id]/budget/page.tsx      # Anonymous budget range slider
  trips/[id]/commit/page.tsx      # Commitment checkpoint (In/Maybe/Out)
components/
  TripDashboard.tsx               # Full dashboard with 5-stage progress bar + WhatsApp share
lib/
  supabase/client.ts              # Singleton browser client (createBrowserClient)
  supabase/server.ts              # Async server client (createServerClient + cookies)
  types.ts                        # TypeScript interfaces for all DB tables
db/
  schema.sql                      # Full schema: 6 tables + RLS policies + realtime
```

## Setup
1. Create a Supabase project
2. Run `db/schema.sql` in the Supabase SQL editor
3. Enable Phone OTP in Supabase Auth → Providers (requires Twilio for SMS)
4. Update `.env.local` with real credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. `npm run dev` → http://localhost:3000

## Known Issues (as of dev session)
- `GET /icon-192.png 404` — PWA icon files not yet created (add to `public/`)
- `TypeError: Failed to fetch` at `signInWithOtp` — expected with placeholder Supabase credentials; resolves once real credentials are in `.env.local`

## Dev Server
```bash
npm run dev      # http://localhost:3000 (or 3001 if 3000 is taken)
npm run build
npm run start
```

## Core User Flow (5 Stages)
1. **Trip Creation** → organizer creates trip, shareable link generated
2. **Date Alignment** → members tap available dates on calendar, system detects overlap windows
3. **Destination Vote** → organizer adds destination cards, members vote, winner auto-surfaces
4. **Budget Alignment** → anonymous ₹ range slider per member, group overlap zone revealed
5. **Commitment** → In / Maybe / Out with deadline, live roster, organizer nudge copy

## Design Principles
- Mobile-first, max-w-md centered layout
- 30-second rule: every passive member action completes in < 30s
- Anonymous by default for budget data
- WhatsApp-adjacent: every output is shareable back to the group
- Primary color: indigo-600 (#4f46e5)
