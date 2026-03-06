# tourney.ai

Premium private-club tournament platform monorepo.

## Stack Choice
Backend uses **Fastify + TypeScript** for high-throughput JSON APIs, low overhead WebSocket support, and straightforward modular route composition for an MVP that must stay deterministic and testable.

## Monorepo Layout
- `apps/admin-web`: Next.js staff admin UI
- `apps/tv-display`: Next.js read-only leaderboard for 65" displays
- `apps/mobile`: Expo React Native member scoring app (offline queue + sync)
- `services/api`: Fastify API, deterministic rules, event-sourced scoring, projections, WebSocket realtime
- `services/render`: PDF rendering service (PDFKit) for scorecards/cart signs/pairing sheet with QR links
- `services/ai-tool-gateway`: schema-validated AI tool endpoints with audit logging
- `packages/shared`: shared zod schemas, domain types, deterministic handicap utilities
- `prisma`: schema, migration, seed data

## Architecture Overview
- **Source of truth**: `ScoringEvent` append-only event stream (`SCORE_ENTERED`, `SCORE_EDITED`, `ATTESTATION_SUBMITTED`, `ROUND_FINALIZED`).
- **Projection layer**: `LeaderboardProjection` gets updated after accepted scoring events.
- **Realtime**: API publishes leaderboard updates via WebSocket (`/api/ws/leaderboard/:eventId`) with polling fallback (`/api/leaderboard/:eventId/:roundId`).
- **Offline-first mobile**: local queue in AsyncStorage; idempotent event IDs synced via `/api/scoring/sync`.
- **Print pack**: `/api/events/:eventId/print-pack` returns URLs for PDFs in render service.
- **AI safety boundary**: agents call `services/ai-tool-gateway` tools only; tools write `AuditLog` rows with payload hash and result.

## Local Run
1. Copy env file:
   - `cp .env.example .env`
2. Install:
   - `pnpm install`
3. Start all services + apps (includes Docker infra startup):
   - `pnpm dev`

Ports:
- Admin web: `http://localhost:3000`
- TV display: `http://localhost:3001`
- API: `http://localhost:4000`
- Render service: `http://localhost:4001`
- AI tool gateway: `http://localhost:4002`
- Postgres: `localhost:5432`
- Redis: `localhost:6379`

## Database Setup
- Generate Prisma client: `pnpm db:generate`
- Apply migration: `pnpm db:migrate`
- Seed demo data: `pnpm db:seed`

Seed creates:
- Club: `Lakeview Private Club`
- Course: 18 holes + Blue tee set
- Event: `Club Classic Invitational`
- Members grouped for immediate scoring demo
- Invite code: `PLAYNOW`

## Scoring and Deterministic Rules
- Handicap stroke allocation: `packages/shared/src/utils/handicap.ts`
- Deterministic algorithm:
  - `base = floor(courseHandicap / 18)`
  - `remainder = courseHandicap % 18`
  - hardest holes by stroke index receive one extra stroke until remainder consumed
- Net score per hole: `max(1, gross - strokesReceived)`
- Team totals:
  - `SCRAMBLE`: sum of best gross per hole across team
  - `BEST_BALL`: sum of best net per hole across team

## API Highlights
- `POST /api/events` create event + round
- `POST /api/events/:eventId/pairings/generate` basic pairings generator
- `GET /api/events/:eventId/print-pack` print pack URLs
- `POST /api/scoring/events` submit one event (validated, idempotent)
- `POST /api/scoring/sync` batch sync (offline queue)
- `GET /api/leaderboard/:eventId/:roundId` leaderboard + polling interval
- `GET /api/ws/leaderboard/:eventId` realtime stream
- `POST /api/member/login` member access via invite code
- `GET /api/member/group/:groupId` group + hole data

## AI Tool Gateway Endpoints
All requests validated with Zod and audited.
- `POST /tools/create_tournament_draft`
- `POST /tools/propose_pairings`
- `POST /tools/generate_print_pack`
- `POST /tools/schedule_message` (stub)
- `POST /tools/sync_whoosh_pairings` (stub, `approval_required=true`)

## Integration Stubs
- GHIN fake provider: `services/api/src/integrations/ghin.ts`
- Whoosh fake provider: `services/api/src/integrations/whoosh.ts`
- Demo routes:
  - `GET /api/integrations/ghin/:memberNumber`
  - `POST /api/integrations/whoosh/sync/:eventId`

## Printing Templates
- Club Classic scorecard: `services/render/src/templates/scorecard.ts`
- Cart Sign: `services/render/src/templates/cartSign.ts`
- Pairing sheet: `services/render/src/templates/pairingSheet.ts`
Render endpoints:
- `/render/scorecard/:eventId/:groupId`
- `/render/cart-sign/:eventId/:groupId`
- `/render/pairing-sheet/:eventId`

## Extend the Platform
- Add new tournament formats: `services/api/src/lib/projections.ts` and scoring route rules.
- Add new PDF templates: `services/render/src/templates/*` and expose route in `services/render/src/index.ts`.
- Add new AI tools: `services/ai-tool-gateway/src/index.ts` + shared schema in `packages/shared/src/schemas/tools.ts`.

## Tests
- Unit tests:
  - handicap allocation and projection logic in `services/api/test/projections.test.ts`
- API tests:
  - score validation + idempotency in `services/api/test/scoring-api.test.ts`

Run tests:
- `pnpm test`

## MVP Assumptions
- Invite-code auth is intentionally simple and not a production identity system.
- Grouping algorithm is basic sequential chunking.
- PDF outputs are concatenated buffers for MVP (not full PDF merge engine).
- Staff RBAC enum and schema are present; endpoint-level enforcement is minimal in this MVP.
- Redis is provisioned and ready for future queue/cache expansion; MVP realtime currently uses in-process socket hub.
