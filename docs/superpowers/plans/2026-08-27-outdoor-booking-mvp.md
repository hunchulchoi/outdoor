# FEELD Outdoor Booking MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a production-deployable responsive camping discovery and booking MVP with Kakao login, inventory-safe reservations, card payment/refund, SMS notifications, an operator admin, and a verifiable automated test suite.

**Architecture:** Replace the static prototype with one Next.js modular monolith containing the customer UI, admin UI, and server-only application services. Store transactional data in PostgreSQL, media in MinIO, and isolate Kakao, Toss Payments, and SMS behind adapters so official sandboxes or deterministic mocks can be selected by environment variables. Deploy the app and stateful services on the existing Traefik host with Docker Compose and keep SQL portable to a later Supabase PostgreSQL migration.

**Tech Stack:** Node.js 22, Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, Drizzle ORM, PostgreSQL 17, MinIO, Zod, Vitest, Playwright, Docker Compose, Traefik, Kakao REST login, Toss Payments widget/API, pluggable SMS HTTP API

**Spec:** `docs/superpowers/specs/2026-08-27-outdoor-booking-mvp-design.md`

## Global Constraints

- Target release is the third week of September 2026; work is constrained to ten business days.
- Customer discovery pages are public; Kakao login is required before checkout and reservation history.
- A successful payment creates `PENDING_CONFIRMATION`; the operator manually confirms or rejects it.
- A rejected paid reservation is `REFUNDED` only after the PG confirms a full refund.
- Inventory is managed by site and stay date; a checkout hold expires after exactly ten minutes.
- PostgreSQL stores money as integer KRW and timestamps as timezone-aware values.
- PostgreSQL usage must remain portable to Supabase: standard SQL first, explicit migrations, and one `DATABASE_URL` boundary.
- MinIO object keys, never deployment-specific public URLs, are stored in PostgreSQL.
- Every uploaded image is resized locally with `sharp`; public pages serve optimized variants, never raw uploads.
- PG and SMS use official test environments or mocks when live approval is unavailable.
- Every required feature has an automated test or a documented external-service verification scenario.
- Browser-native `alert()`, `confirm()`, and `prompt()` are forbidden; use accessible in-app dialogs, toasts, and inline errors.
- `/admin/verification` is admin-only and must never expose secrets, full personal data, database reset, or bulk-delete controls.
- All runtime services run in Docker behind the existing Traefik network.
- Source, migrations, tests, runbooks, and deliverables remain in the client-owned repository.

---

## Planned File Structure

```text
app/
  (public)/page.tsx
  (public)/search/page.tsx
  (public)/campsites/[slug]/page.tsx
  (customer)/checkout/page.tsx
  (customer)/my/reservations/page.tsx
  (customer)/my/reservations/[number]/page.tsx
  admin/(protected)/page.tsx
  admin/(protected)/campsites/page.tsx
  admin/(protected)/content/page.tsx
  admin/(protected)/addons/page.tsx
  admin/(protected)/inventory/page.tsx
  admin/(protected)/reservations/page.tsx
  admin/(protected)/verification/page.tsx
  api/auth/kakao/start/route.ts
  api/auth/kakao/callback/route.ts
  api/payments/confirm/route.ts
  api/payments/webhook/route.ts
  api/admin/reservations/[id]/confirm/route.ts
  api/admin/reservations/[id]/reject/route.ts
  api/verification/[check]/route.ts
src/
  db/schema/*.ts
  db/client.ts
  db/migrate.ts
  modules/auth/*
  modules/catalog/*
  modules/curation/*
  modules/inventory/*
  modules/reservations/*
  modules/payments/*
  modules/notifications/*
  modules/verification/*
  shared/env.ts
  shared/errors.ts
  shared/time.ts
drizzle/*.sql
tests/unit/*
tests/integration/*
tests/e2e/*
docs/requirements.md
docs/screens.md
docs/database.md
docs/operations.md
docs/acceptance-test-report.md
scripts/backup-postgres.sh
scripts/backup-minio.sh
compose.yaml
compose.test.yaml
Dockerfile
```

The `app` directory owns routing and thin request/UI composition. Each `src/modules/<feature>` directory owns domain types, application services, adapters, and repositories for one feature. Database schema files are grouped by the feature that owns the table while foreign-key assembly remains explicit in Drizzle.

---

### Task 1: Replace the Static Prototype with a Tested Next.js Runtime

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `app/layout.tsx`
- Create: `app/globals.css`
- Create: `app/(public)/page.tsx`
- Create: `app/api/health/route.ts`
- Create: `src/shared/env.ts`
- Create: `vitest.config.ts`
- Create: `tests/unit/health.test.ts`
- Modify: `Dockerfile`
- Modify: `compose.yaml`
- Remove after replacement is verified: `index.html`, `app.js`, `styles.css`, `server.js`

**Interfaces:**
- Consumes: existing `assets/feeld-mark.png` and `assets/lake-camp.png`
- Produces: `GET /api/health -> { status: "ok", version: string }`; validated `env` object used by every later task

- [ ] **Step 1: Initialize the pinned application and test dependencies**

Create `package.json` with scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:integration`, and `test:e2e`. Pin Node to `22.x`; install Next 16, React 19, TypeScript 5, Tailwind 4, Zod, Vitest, Testing Library, and Playwright. Commit the generated lockfile.

- [ ] **Step 2: Write the failing health route test**

```ts
import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("returns a non-secret service status", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      version: "test",
    });
  });
});
```

- [ ] **Step 3: Run the unit test and verify the route is missing**

Run: `npm test -- tests/unit/health.test.ts`

Expected: FAIL because `app/api/health/route.ts` does not exist.

- [ ] **Step 4: Implement validated environment loading and health route**

Use a Zod schema that distinguishes build/test defaults from required production values. Do not expose keys without a `NEXT_PUBLIC_` prefix. Implement `GET()` as:

```ts
export async function GET() {
  return Response.json({
    status: "ok" as const,
    version: process.env.APP_VERSION ?? "test",
  });
}
```

Port the FEELD header, hero, search shell, curated cards, and field-note section into accessible React components while preserving the existing assets and responsive visual direction.

- [ ] **Step 5: Update container runtime**

Build the Next standalone output in a multi-stage Node 22 Alpine image. Replace the old Node static server command with `node server.js` from `.next/standalone`, expose port 3000, retain existing Traefik labels, and add an HTTP healthcheck against `/api/health`.

- [ ] **Step 6: Verify baseline**

Run: `npm test -- tests/unit/health.test.ts && npm run typecheck && npm run build`

Expected: all commands exit 0 and the build lists `/api/health` plus `/`.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs app src tests vitest.config.ts Dockerfile compose.yaml assets
git rm index.html app.js styles.css server.js
git commit -m "feat: establish Next.js MVP runtime"
```

---

### Task 2: Add PostgreSQL, Drizzle Migrations, and Domain Schema

**Files:**
- Create: `src/db/client.ts`
- Create: `src/db/migrate.ts`
- Create: `src/db/schema/auth.ts`
- Create: `src/db/schema/catalog.ts`
- Create: `src/db/schema/inventory.ts`
- Create: `src/db/schema/reservations.ts`
- Create: `src/db/schema/operations.ts`
- Create: `src/db/schema/index.ts`
- Create: `drizzle.config.ts`
- Create: `drizzle/0000_initial.sql`
- Create: `compose.test.yaml`
- Create: `tests/integration/schema.test.ts`
- Modify: `compose.yaml`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `env.DATABASE_URL`
- Produces: exported Drizzle tables and `Db` type; `npm run db:migrate`; PostgreSQL constraints used by all later repositories

- [ ] **Step 1: Write the failing schema contract test**

```ts
it("rejects duplicate Kakao identities and duplicate reservation numbers", async () => {
  const user = { id: crypto.randomUUID(), kakaoId: "kakao-1" };
  await db.insert(users).values(user);
  await expect(db.insert(users).values({ ...user, id: crypto.randomUUID() }))
    .rejects.toThrow();

  await db.insert(reservations).values(reservationFixture({ number: "FD-26-ABC123" }));
  await expect(db.insert(reservations).values(reservationFixture({ number: "FD-26-ABC123" })))
    .rejects.toThrow();
});
```

- [ ] **Step 2: Start the isolated test database and verify failure**

Run: `docker compose -f compose.test.yaml up -d postgres-test && npm run test:integration -- tests/integration/schema.test.ts`

Expected: FAIL because schema and migration do not exist.

- [ ] **Step 3: Define enums and tables**

Create the exact reservation states `PENDING_PAYMENT`, `PENDING_CONFIRMATION`, `CONFIRMED`, `CANCELLATION_REQUESTED`, `CANCELLED`, `REFUNDED`, `REFUND_FAILED` and payment states `READY`, `PAID`, `CANCELLED`, `FAILED`. Add every table specified in the design, including unique constraints on `users.kakao_id`, `reservations.number`, `payments.order_id`, and nullable unique `payments.payment_key`.

For `site_inventory`, use a unique `(site_id, stay_date)` key and checks equivalent to:

```sql
CHECK (price_krw >= 0),
CHECK (capacity >= 0),
CHECK (sold_count >= 0),
CHECK (held_count >= 0),
CHECK (sold_count + held_count <= capacity)
```

Use `timestamptz` for instants and `date` for stay nights. Add indexes for public campsite slug/status, inventory date searches, reservation user/status, hold expiry, and unsent notifications.

- [ ] **Step 4: Add portable migrations and Compose services**

Add PostgreSQL 17 with a named volume and a healthcheck. Make migrations plain SQL compatible with Supabase PostgreSQL. Add `postgres-test` on a separate port and volume in `compose.test.yaml`.

- [ ] **Step 5: Verify schema and clean migration**

Run: `npm run db:migrate:test && npm run test:integration -- tests/integration/schema.test.ts`

Expected: PASS, including constraints and indexes.

- [ ] **Step 6: Commit**

```bash
git add src/db drizzle drizzle.config.ts compose.yaml compose.test.yaml .env.example package.json package-lock.json tests/integration/schema.test.ts
git commit -m "feat: define portable booking database schema"
```

---

### Task 3: Implement Secure Admin and Kakao Customer Sessions

**Files:**
- Create: `src/modules/auth/types.ts`
- Create: `src/modules/auth/session.ts`
- Create: `src/modules/auth/kakao-client.ts`
- Create: `src/modules/auth/admin-service.ts`
- Create: `src/modules/auth/guards.ts`
- Create: `app/api/auth/kakao/start/route.ts`
- Create: `app/api/auth/kakao/callback/route.ts`
- Create: `app/api/auth/logout/route.ts`
- Create: `app/admin/login/page.tsx`
- Create: `app/admin/login/actions.ts`
- Create: `scripts/create-admin.ts`
- Create: `tests/unit/auth-session.test.ts`
- Create: `tests/integration/kakao-auth.test.ts`
- Create: `tests/integration/admin-auth.test.ts`

**Interfaces:**
- Produces: `requireUser(): Promise<AuthUser>`; `requireAdmin(): Promise<AuthAdmin>`; `KakaoClient.exchangeCode(code): Promise<KakaoIdentity>`
- `KakaoIdentity = { kakaoId: string; nickname: string | null; email: string | null }`

- [ ] **Step 1: Write failing session and OAuth state tests**

```ts
it("rejects a callback whose state differs from the signed state cookie", async () => {
  const result = await completeKakaoLogin({ code: "code", state: "attacker" }, {
    expectedState: "original",
    kakao: fakeKakaoClient(),
  });
  expect(result).toEqual({ ok: false, reason: "INVALID_STATE" });
});

it("stores only a hash of the opaque session token", async () => {
  const issued = await issueUserSession(userId);
  const row = await findSessionByUserId(userId);
  expect(row?.tokenHash).not.toContain(issued.token);
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- tests/unit/auth-session.test.ts && npm run test:integration -- tests/integration/kakao-auth.test.ts tests/integration/admin-auth.test.ts`

Expected: FAIL because auth services are absent.

- [ ] **Step 3: Implement opaque sessions and guards**

Generate 32 random bytes, store a SHA-256 token hash, and send the raw value only in `HttpOnly; Secure; SameSite=Lax` cookies. Use separate cookie names and tables for customer and admin sessions. Expire customer sessions after 30 days and admin sessions after 12 hours. Hash admin passwords with `scrypt` using Node's standard crypto module.

- [ ] **Step 4: Implement Kakao REST adapter and callback**

Generate a unique OAuth state, store its signed value in a short-lived cookie, request authorization, exchange the returned code server-side, fetch the Kakao member number, upsert `users`, and issue the local session. Do not persist Kakao access or refresh tokens. Redirect only to validated same-origin paths.

- [ ] **Step 5: Verify auth behavior**

Run: `npm test -- tests/unit/auth-session.test.ts && npm run test:integration -- tests/integration/kakao-auth.test.ts tests/integration/admin-auth.test.ts`

Expected: PASS for state rejection, session hashing, expiry, logout, wrong admin password, and role separation.

- [ ] **Step 6: Commit**

```bash
git add src/modules/auth app/api/auth app/admin/login scripts/create-admin.ts tests package.json package-lock.json .env.example
git commit -m "feat: add Kakao and admin authentication"
```

---

### Task 4: Add MinIO Media and Catalog Administration

**Files:**
- Create: `src/modules/catalog/types.ts`
- Create: `src/modules/catalog/repository.ts`
- Create: `src/modules/catalog/service.ts`
- Create: `src/modules/catalog/media-store.ts`
- Create: `src/modules/catalog/minio-media-store.ts`
- Create: `src/modules/catalog/image-processor.ts`
- Create: `app/admin/(protected)/layout.tsx`
- Create: `app/admin/(protected)/campsites/page.tsx`
- Create: `app/admin/(protected)/campsites/actions.ts`
- Create: `app/api/media/[...key]/route.ts`
- Create: `tests/unit/catalog-service.test.ts`
- Create: `tests/integration/minio-media.test.ts`
- Modify: `compose.yaml`

**Interfaces:**
- Produces: `CatalogService.createCampsite(input): Promise<Campsite>`; `ImageProcessor.process(input): Promise<ImageVariant[]>`; `MediaStore.put(input): Promise<{ key: string }>`; `MediaStore.get(key): Promise<ReadableStream>`
- `ImageVariant = { kind: "thumbnail" | "card" | "detail"; width: number; height: number; contentType: "image/webp"; bytes: Uint8Array }`
- `CreateCampsiteInput` contains `name`, `slug`, `summary`, `description`, `address`, `latitude`, `longitude`, `checkInTime`, `checkOutTime`, and `status`

- [ ] **Step 1: Write failing catalog validation tests**

```ts
it("rejects duplicate slugs and non-image uploads", async () => {
  await service.createCampsite(campsiteInput({ slug: "lake-camp" }));
  await expect(service.createCampsite(campsiteInput({ slug: "lake-camp" })))
    .rejects.toMatchObject({ code: "DUPLICATE_SLUG" });
  await expect(media.put({ name: "note.txt", type: "text/plain", bytes }))
    .rejects.toMatchObject({ code: "UNSUPPORTED_MEDIA_TYPE" });
});

it("rotates and resizes a large upload without enlarging small images", async () => {
  const large = await processor.process(largeExifRotatedJpeg);
  expect(large.map((item) => [item.kind, item.width])).toEqual([
    ["thumbnail", 480], ["card", 960], ["detail", 1600],
  ]);
  const small = await processor.process(small640PixelPng);
  expect(Math.max(...small.map((item) => item.width))).toBe(640);
});
```

- [ ] **Step 2: Verify tests fail**

Run: `npm test -- tests/unit/catalog-service.test.ts && npm run test:integration -- tests/integration/minio-media.test.ts`

Expected: FAIL because catalog and media adapters are absent.

- [ ] **Step 3: Implement catalog service and MinIO boundary**

Accept JPEG, PNG, and WebP up to 10 MB and enforce a decoded-pixel ceiling. Use local `sharp` processing to apply EXIF rotation, strip metadata, and emit WebP variants at maximum widths 480, 960, and 1600 without upscaling. Generate keys in `campsites/<campsite-id>/<uuid>/<variant>.webp` form. Store each key, variant, alt text, actual dimensions, and display order in PostgreSQL. Serve only optimized variants through a same-origin read route or short-lived signed URL; never expose raw uploads or MinIO admin credentials.

- [ ] **Step 4: Build the consolidated admin editor**

Require admin auth for every page and action. Support campsite details, sites, images, tags, activation, base price, capacity, and usage rules. Use Zod on server actions and display field-level Korean validation errors.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/unit/catalog-service.test.ts && npm run test:integration -- tests/integration/minio-media.test.ts && npm run typecheck`

Expected: PASS; an uploaded image can be read by key after container restart.

- [ ] **Step 6: Commit**

```bash
git add src/modules/catalog app/admin app/api/media compose.yaml tests .env.example
git commit -m "feat: manage campsite catalog and MinIO media"
```

---

### Task 5: Build Curation, Public Detail, Search, and Filters

**Files:**
- Create: `src/modules/curation/repository.ts`
- Create: `src/modules/curation/service.ts`
- Create: `src/modules/catalog/search.ts`
- Create: `app/(public)/search/page.tsx`
- Create: `app/(public)/campsites/[slug]/page.tsx`
- Create: `app/admin/(protected)/content/page.tsx`
- Create: `app/admin/(protected)/content/actions.ts`
- Create: `tests/unit/search-query.test.ts`
- Create: `tests/integration/public-search.test.ts`
- Create: `tests/e2e/discovery.spec.ts`

**Interfaces:**
- Consumes: catalog tables and active inventory
- Produces: `searchCampsites(query: SearchQuery): Promise<SearchResult[]>`; `getPublishedCuration(): Promise<CurationFeedItem[]>`
- `SearchQuery = { region?: string; checkIn: string; checkOut: string; guests: number; minPrice?: number; maxPrice?: number; tags: string[] }`

- [ ] **Step 1: Write failing date-range search tests**

```ts
it("returns only campsites with inventory for every requested night", async () => {
  await seedInventory({ slug: "complete", dates: ["2026-09-18", "2026-09-19"] });
  await seedInventory({ slug: "missing-night", dates: ["2026-09-18"] });
  const result = await searchCampsites({
    checkIn: "2026-09-18", checkOut: "2026-09-20", guests: 2, tags: [],
  });
  expect(result.map((item) => item.slug)).toEqual(["complete"]);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:integration -- tests/integration/public-search.test.ts`

Expected: FAIL because inventory-aware search is missing.

- [ ] **Step 3: Implement search and curation queries**

Expand `[checkIn, checkOut)` into stay dates and require positive available inventory for every night. Validate check-out after check-in, one to fourteen nights, and guests within site capacity. Return the minimum total stay price, representative image, matched tags, and site availability count.

- [ ] **Step 4: Build public pages**

Use server-rendered pages for indexability and fast first paint. Preserve the magazine visual language, add real filter controls, accessible empty/error states, and mobile horizontal curation cards. The detail page shows facilities, policies, site cards, selected date prices, and a checkout CTA.

- [ ] **Step 5: Verify browser behavior**

Run: `npm test -- tests/unit/search-query.test.ts && npm run test:integration -- tests/integration/public-search.test.ts && npm run test:e2e -- tests/e2e/discovery.spec.ts`

Expected: PASS on 390×844 and 1440×900 projects; filters survive URL reload and unavailable campsites do not appear.

- [ ] **Step 6: Commit**

```bash
git add src/modules/curation src/modules/catalog/search.ts app tests
git commit -m "feat: add curated campsite discovery"
```

---

### Task 6: Implement Inventory Holds and Reservation Pricing

**Files:**
- Create: `src/modules/inventory/types.ts`
- Create: `src/modules/inventory/repository.ts`
- Create: `src/modules/inventory/service.ts`
- Create: `src/modules/inventory/release-expired.ts`
- Create: `src/modules/reservations/types.ts`
- Create: `src/modules/reservations/pricing.ts`
- Create: `src/modules/reservations/service.ts`
- Create: `app/api/reservations/route.ts`
- Create: `tests/unit/reservation-pricing.test.ts`
- Create: `tests/integration/inventory-hold.test.ts`
- Create: `tests/integration/concurrent-booking.test.ts`

**Interfaces:**
- Produces: `InventoryService.hold(input): Promise<InventoryHold>`; `InventoryService.commit(holdId, reservationId): Promise<void>`; `InventoryService.releaseExpired(now): Promise<number>`
- `InventoryHold = { id: string; userId: string; siteId: string; stayDates: string[]; expiresAt: Date }`
- `ReservationQuote = { nights: Array<{ date: string; priceKrw: number }>; addons: Array<{ addonId: string; quantity: number; unitPriceKrw: number }>; totalKrw: number }`

- [ ] **Step 1: Write failing pricing and concurrency tests**

```ts
it("uses server prices and sums nights plus addons in integer KRW", () => {
  expect(calculateQuote({
    nights: [{ date: "2026-09-18", priceKrw: 78000 }],
    addons: [{ addonId: "pizza", quantity: 2, unitPriceKrw: 28000 }],
  }).totalKrw).toBe(134000);
});

it("allows only one hold when one unit remains", async () => {
  const attempts = await Promise.allSettled([
    inventory.hold(input), inventory.hold(input),
  ]);
  expect(attempts.filter((item) => item.status === "fulfilled")).toHaveLength(1);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- tests/unit/reservation-pricing.test.ts && npm run test:integration -- tests/integration/inventory-hold.test.ts tests/integration/concurrent-booking.test.ts`

Expected: FAIL because hold and pricing services do not exist.

- [ ] **Step 3: Implement transaction-safe holds**

Lock all requested `site_inventory` rows in stable date order using `SELECT ... FOR UPDATE`. Reject the full request if any night lacks capacity. Increment `held_count`, insert one hold with an exact ten-minute expiry, and snapshot server prices. Release or commit every night in one transaction. Use a scheduled internal command to release expired holds and also opportunistically release an expired hold before a new attempt.

- [ ] **Step 4: Implement reservation draft API**

Require a customer session. Accept identifiers and quantities only; fetch all prices and ownership on the server. Store customer contact, policy versions, night snapshots, option snapshots, and a cryptographically random public number matching `FD-26-[A-Z0-9]{8}`.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/unit/reservation-pricing.test.ts && npm run test:integration -- tests/integration/inventory-hold.test.ts tests/integration/concurrent-booking.test.ts`

Expected: PASS for multi-night rollback, concurrent final unit, expiry, repeated release, and manipulated browser prices.

- [ ] **Step 6: Commit**

```bash
git add src/modules/inventory src/modules/reservations app/api/reservations tests
git commit -m "feat: reserve inventory with expiring holds"
```

---

### Task 7: Integrate Toss Payment Confirmation and Full Refunds

**Files:**
- Create: `src/modules/payments/types.ts`
- Create: `src/modules/payments/provider.ts`
- Create: `src/modules/payments/toss-provider.ts`
- Create: `src/modules/payments/mock-provider.ts`
- Create: `src/modules/payments/service.ts`
- Create: `src/modules/payments/repository.ts`
- Create: `app/api/payments/confirm/route.ts`
- Create: `app/api/payments/webhook/route.ts`
- Create: `app/(customer)/payments/success/page.tsx`
- Create: `app/(customer)/payments/fail/page.tsx`
- Create: `tests/unit/payment-service.test.ts`
- Create: `tests/integration/payment-confirm.test.ts`
- Create: `tests/integration/refund.test.ts`

**Interfaces:**
- Produces: `PaymentProvider.confirm(input): Promise<ConfirmedPayment>`; `PaymentProvider.refund(input): Promise<RefundedPayment>`; `PaymentService.confirmReservationPayment(input): Promise<Reservation>`; `PaymentService.refundReservation(input): Promise<Reservation>`
- `ConfirmPaymentInput = { paymentKey: string; orderId: string; amountKrw: number; idempotencyKey: string }`
- `RefundPaymentInput = { paymentKey: string; reason: string; idempotencyKey: string }`

- [ ] **Step 1: Write failing tamper and idempotency tests**

```ts
it("rejects a confirmation amount that differs from the stored quote", async () => {
  await expect(service.confirmReservationPayment({
    reservationId, paymentKey: "pk", orderId, amountKrw: 1,
  })).rejects.toMatchObject({ code: "PAYMENT_AMOUNT_MISMATCH" });
  expect(provider.confirm).not.toHaveBeenCalled();
});

it("returns the existing paid result for a repeated confirmation", async () => {
  const first = await confirmValidPayment();
  const second = await confirmValidPayment();
  expect(second.id).toBe(first.id);
  expect(provider.confirm).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- tests/unit/payment-service.test.ts && npm run test:integration -- tests/integration/payment-confirm.test.ts tests/integration/refund.test.ts`

Expected: FAIL because the payment boundary is absent.

- [ ] **Step 3: Implement provider adapters**

The Toss adapter sends Basic-authenticated server requests, the exact stored amount, and a stable idempotency key. Redact authorization headers and payment keys from errors. The mock adapter supports deterministic success, rejection, timeout, and refund failure selected by test input, not a production query parameter.

- [ ] **Step 4: Implement atomic local state changes**

After external confirmation succeeds, lock payment, reservation, hold, and inventory records; persist the PG identifiers; commit inventory; set payment `PAID`; set reservation `PENDING_CONFIRMATION`; append audit and notification outbox rows. Repeated callbacks return the stored outcome. On ambiguous external timeout, query PG before retrying confirmation.

For refunds, call the provider first with an idempotency key. Only a confirmed provider cancellation changes payment to `CANCELLED` and reservation to `REFUNDED`; failures set `REFUND_FAILED` and enqueue an operator alert.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/unit/payment-service.test.ts && npm run test:integration -- tests/integration/payment-confirm.test.ts tests/integration/refund.test.ts`

Expected: PASS for amount tampering, duplicate callback, expired hold, provider timeout reconciliation, successful full refund, and failed refund.

- [ ] **Step 6: Commit**

```bash
git add src/modules/payments app/api/payments app/\(customer\)/payments tests .env.example
git commit -m "feat: confirm and refund card payments"
```

---

### Task 8: Add SMS Outbox, Provider Mock, Retry, and Templates

**Files:**
- Create: `src/modules/notifications/types.ts`
- Create: `src/modules/notifications/provider.ts`
- Create: `src/modules/notifications/http-sms-provider.ts`
- Create: `src/modules/notifications/mock-sms-provider.ts`
- Create: `src/modules/notifications/templates.ts`
- Create: `src/modules/notifications/service.ts`
- Create: `src/modules/notifications/worker.ts`
- Create: `app/api/internal/notifications/process/route.ts`
- Create: `tests/unit/sms-templates.test.ts`
- Create: `tests/integration/notification-outbox.test.ts`

**Interfaces:**
- Produces: `SmsProvider.send(input): Promise<SmsResult>`; `NotificationService.enqueue(event): Promise<void>`; `processNotificationBatch(limit): Promise<BatchResult>`
- `SmsResult = { providerMessageId: string | null; status: "SENT" | "FAILED"; errorCode: string | null }`
- `BatchResult = { claimed: number; sent: number; failed: number }`

- [ ] **Step 1: Write failing template and retry tests**

```ts
it("does not include full customer details in operator SMS", () => {
  const text = renderSms({ type: "NEW_RESERVATION", reservationNumber: "FD-26-ABC12345" });
  expect(text).toContain("FD-26-ABC12345");
  expect(text).not.toContain("010-1234-5678");
});

it("retries a transient failure without duplicating sent messages", async () => {
  provider.results = [failed("TIMEOUT"), sent("sms-1")];
  await processNotificationBatch(10);
  await processNotificationBatch(10);
  await processNotificationBatch(10);
  expect(provider.send).toHaveBeenCalledTimes(2);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- tests/unit/sms-templates.test.ts && npm run test:integration -- tests/integration/notification-outbox.test.ts`

Expected: FAIL because templates and outbox worker do not exist.

- [ ] **Step 3: Implement transactional outbox and providers**

Create Korean templates for new reservation, cancellation request, confirmation, refund completion, and refund failure. Insert outbox rows in the same DB transaction as the triggering state change. Claim pending rows with `FOR UPDATE SKIP LOCKED`, retry transient errors with bounded backoff, and never retry an already sent provider message.

- [ ] **Step 4: Add protected batch processing**

Run the worker from a container cron or authenticated internal endpoint. Authenticate with a dedicated secret, limit batch size, redact phone numbers in logs, and let admins manually retry a failed row.

- [ ] **Step 5: Verify**

Run: `npm test -- tests/unit/sms-templates.test.ts && npm run test:integration -- tests/integration/notification-outbox.test.ts`

Expected: PASS for all five event templates, mock success/failure, retry, duplicate prevention, and log masking.

- [ ] **Step 6: Commit**

```bash
git add src/modules/notifications app/api/internal tests .env.example compose.yaml
git commit -m "feat: deliver reservation SMS notifications"
```

---

### Task 9: Complete Customer Checkout and Reservation Management UI

**Files:**
- Create: `app/(customer)/layout.tsx`
- Create: `app/(customer)/checkout/page.tsx`
- Create: `app/(customer)/checkout/checkout-form.tsx`
- Create: `app/(customer)/my/reservations/page.tsx`
- Create: `app/(customer)/my/reservations/[number]/page.tsx`
- Create: `app/(customer)/my/reservations/[number]/actions.ts`
- Create: `app/(customer)/my/profile/page.tsx`
- Create: `app/(public)/policies/terms/page.tsx`
- Create: `app/(public)/policies/privacy/page.tsx`
- Create: `app/(public)/policies/cancellation/page.tsx`
- Create: `src/modules/reservations/presentation.ts`
- Create: `src/modules/analytics/events.ts`
- Create: `tests/e2e/checkout.spec.ts`
- Create: `tests/e2e/my-reservations.spec.ts`

**Interfaces:**
- Consumes: customer session, quote/hold API, payment client key, reservation state
- Produces: accessible checkout and owned-reservation cancellation request flow

- [ ] **Step 1: Write failing E2E scenarios**

```ts
test("logged-in customer pays and sees pending confirmation", async ({ page }) => {
  await loginAsCustomer(page);
  await openAvailableCampsite(page);
  await page.getByRole("button", { name: "예약하기" }).click();
  await page.getByLabel("휴대전화").fill("01012345678");
  await page.getByRole("checkbox", { name: /취소 및 환불 정책/ }).check();
  await page.getByRole("button", { name: "결제하기" }).click();
  await completeMockPayment(page);
  await expect(page.getByText("업체 확인 대기")).toBeVisible();
});
```

- [ ] **Step 2: Verify browser tests fail**

Run: `npm run test:e2e -- tests/e2e/checkout.spec.ts tests/e2e/my-reservations.spec.ts`

Expected: FAIL because customer pages are absent.

- [ ] **Step 3: Implement checkout UX**

Redirect unauthenticated customers through Kakao with a validated return path. Present immutable stay/site summary, server quote, options, contact fields, and versioned policy consent. Clearly show the ten-minute hold deadline. Disable repeated submit while preserving retry after a recoverable error. Label mock or test payment in non-live mode.

- [ ] **Step 4: Implement owned reservation pages**

Query by both reservation ID/number and authenticated `user_id`. Display Korean labels for every state, payment/refund detail, campsite contact/policy, and timestamps. Permit cancellation request only from `PENDING_CONFIRMATION` or `CONFIRMED`; record reason and enqueue operator SMS.

Add public, versioned terms, privacy, and cancellation/refund pages. Store the exact accepted policy version and acceptance timestamp on each reservation. Define typed analytics events `SEARCH_SUBMITTED`, `CAMPSITE_VIEWED`, `CHECKOUT_STARTED`, `PAYMENT_COMPLETED`, `RESERVATION_CONFIRMED`, and `CANCELLATION_REQUESTED`; emit no name, phone, Kakao ID, reservation number, or payment key.

- [ ] **Step 5: Verify mobile and desktop**

Run: `npm run test:e2e -- tests/e2e/checkout.spec.ts tests/e2e/my-reservations.spec.ts`

Expected: PASS for login return, price display, versioned policy consent, privacy-safe analytics, test payment, failed payment retry, ownership denial, cancellation request, 390×844, and 1440×900 layouts.

- [ ] **Step 6: Commit**

```bash
git add app/\(customer\) src/modules/reservations/presentation.ts tests/e2e
git commit -m "feat: complete customer booking journey"
```

---

### Task 10: Complete Inventory, Add-on, and Reservation Operations

**Files:**
- Create: `app/admin/(protected)/inventory/page.tsx`
- Create: `app/admin/(protected)/inventory/actions.ts`
- Create: `app/admin/(protected)/addons/page.tsx`
- Create: `app/admin/(protected)/addons/actions.ts`
- Create: `app/admin/(protected)/reservations/page.tsx`
- Create: `app/admin/(protected)/reservations/[id]/page.tsx`
- Create: `app/admin/(protected)/settings/page.tsx`
- Create: `app/admin/(protected)/settings/actions.ts`
- Create: `app/api/admin/reservations/[id]/confirm/route.ts`
- Create: `app/api/admin/reservations/[id]/reject/route.ts`
- Create: `app/api/admin/notifications/[id]/retry/route.ts`
- Create: `src/modules/reservations/admin-service.ts`
- Create: `tests/integration/admin-reservation-actions.test.ts`
- Create: `tests/e2e/admin-operations.spec.ts`

**Interfaces:**
- Produces: `AdminReservationService.confirm(id, adminId): Promise<Reservation>`; `AdminReservationService.rejectAndRefund(id, adminId, reason): Promise<Reservation>`; bulk inventory upsert action

- [ ] **Step 1: Write failing state-transition tests**

```ts
it("cannot confirm an unpaid reservation", async () => {
  await expect(service.confirm(unpaidReservationId, adminId))
    .rejects.toMatchObject({ code: "INVALID_RESERVATION_TRANSITION" });
});

it("refund failure remains visible and retryable", async () => {
  provider.refund.mockRejectedValue(new Error("gateway timeout"));
  const result = await service.rejectAndRefund(paidReservationId, adminId, "업체 마감");
  expect(result.status).toBe("REFUND_FAILED");
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:integration -- tests/integration/admin-reservation-actions.test.ts`

Expected: FAIL because admin reservation service does not exist.

- [ ] **Step 3: Implement safe operator actions**

Confirm only `PENDING_CONFIRMATION`. Reject only paid, non-refunded reservations and require a reason. Show a confirmation dialog containing reservation number and refund amount before calling the refund endpoint. Lock records during transitions, write audit rows, and return the stored result for repeated requests.

- [ ] **Step 4: Implement operational pages**

Provide filters for status, stay date, campsite, reservation number, and masked phone. The dashboard prioritizes pending confirmation, cancellation requests, refund failures, and failed SMS. Inventory supports a date-range grid with explicit save confirmation; add-ons belong to one campsite and can be deactivated without changing historical snapshots.

The settings page updates the operator SMS recipient, display-only integration modes, and active policy versions. It never displays secret values and requires current admin-password confirmation before changing the notification recipient.

- [ ] **Step 5: Verify**

Run: `npm run test:integration -- tests/integration/admin-reservation-actions.test.ts && npm run test:e2e -- tests/e2e/admin-operations.spec.ts`

Expected: PASS for authorization, valid/invalid transitions, duplicate clicks, refund failure recovery, inventory edits, protected settings changes, and audit evidence.

- [ ] **Step 6: Commit**

```bash
git add app/admin src/modules/reservations/admin-service.ts tests
git commit -m "feat: operate inventory and reservations"
```

---

### Task 11: Build Admin Verification and Full Acceptance Suite

**Files:**
- Create: `src/modules/verification/types.ts`
- Create: `src/modules/verification/checks.ts`
- Create: `src/modules/verification/service.ts`
- Create: `app/admin/(protected)/verification/page.tsx`
- Create: `app/api/verification/[check]/route.ts`
- Create: `tests/unit/verification-redaction.test.ts`
- Create: `tests/integration/verification-checks.test.ts`
- Create: `tests/e2e/acceptance.spec.ts`
- Create: `tests/e2e/refund-acceptance.spec.ts`
- Create: `tests/e2e/verification-access.spec.ts`

**Interfaces:**
- Produces: `VerificationService.run(check, actor): Promise<VerificationResult>`
- `VerificationResult = { check: string; status: "PASS" | "FAIL" | "NOT_RUN"; ranAt: string; summary: string; evidenceId: string | null }`

- [ ] **Step 1: Write failing redaction and access tests**

```ts
it("redacts secrets and full phone numbers from evidence", () => {
  const safe = redactVerificationEvidence({
    authorization: "Basic secret", phone: "01012345678", paymentKey: "pk_live_secret",
  });
  expect(JSON.stringify(safe)).not.toContain("secret");
  expect(JSON.stringify(safe)).not.toContain("01012345678");
});

test("customer cannot open verification", async ({ page }) => {
  await loginAsCustomer(page);
  await page.goto("/admin/verification");
  await expect(page).toHaveURL(/\/admin\/login/);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm test -- tests/unit/verification-redaction.test.ts && npm run test:e2e -- tests/e2e/verification-access.spec.ts`

Expected: FAIL because verification module is absent.

- [ ] **Step 3: Implement safe checks**

Add read-only connectivity checks for PostgreSQL, MinIO, Kakao configuration, PG mode, and SMS mode. Add explicit-action checks for test reservation, hold/release, mock payment/refund, and mock SMS. Persist check name, actor, mode, timestamp, status, sanitized summary, and evidence reference. Production-live actions require a second confirmation and show the exact maximum amount or recipient before execution.

- [ ] **Step 4: Implement the acceptance journeys**

Automate discovery through Kakao mock login, checkout, mock card confirmation, operator confirmation, SMS evidence, customer history, cancellation request, operator full refund, and refund failure/retry. Add accessibility assertions for names, keyboard focus, Escape/cancel dialog behavior, and status announcements. Add a static source guard that fails if application code calls browser-native `alert`, `confirm`, or `prompt`.

- [ ] **Step 5: Run the entire test matrix**

Run: `npm test && npm run test:integration && npm run test:e2e && npm run typecheck && npm run build`

Expected: all commands exit 0. `/admin/verification` reports PASS for database, MinIO, mock PG, mock SMS, hold/release, and end-to-end reservation checks.

- [ ] **Step 6: Commit**

```bash
git add src/modules/verification app/admin/\(protected\)/verification app/api/verification tests
git commit -m "feat: verify every MVP workflow"
```

---

### Task 12: Harden Production Containers, Backup, and Observability

**Files:**
- Create: `scripts/backup-postgres.sh`
- Create: `scripts/backup-minio.sh`
- Create: `scripts/restore-postgres.sh`
- Create: `scripts/restore-minio.sh`
- Create: `src/shared/logger.ts`
- Create: `app/api/internal/maintenance/release-holds/route.ts`
- Create: `tests/integration/maintenance-auth.test.ts`
- Modify: `compose.yaml`
- Modify: `Dockerfile`
- Modify: `.dockerignore`
- Modify: `.env.example`

**Interfaces:**
- Consumes: application health, maintenance secret, PostgreSQL and MinIO credentials, external backup target
- Produces: restart-safe services, daily backups, restore scripts, structured redacted logs, authenticated hold cleanup

- [ ] **Step 1: Write failing maintenance authorization tests**

```ts
it("rejects hold cleanup without the maintenance secret", async () => {
  const response = await POST(new Request("http://local/api/internal/maintenance/release-holds"));
  expect(response.status).toBe(401);
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:integration -- tests/integration/maintenance-auth.test.ts`

Expected: FAIL because the maintenance endpoint is absent.

- [ ] **Step 3: Harden services and logging**

Run containers as non-root where supported, set restart policies, healthchecks, resource limits, named persistent volumes, and private database/MinIO networks. Expose only the web router through Traefik. Log JSON with request ID, route, status, reservation number, and sanitized error code; omit credentials, raw Kakao tokens, payment keys, and full phone numbers.

- [ ] **Step 4: Implement backup and restore scripts**

Use `pg_dump --format=custom` and verify output with `pg_restore --list`. Mirror MinIO objects to an external target with checksums. Name backups with UTC timestamps, retain at least seven daily versions, and make restore scripts require explicit source paths and empty target confirmation. Do not build destructive cleanup into the admin UI.

- [ ] **Step 5: Verify restart and restore in staging**

Run: `docker compose config && docker compose up -d --build`

Then create one campsite/image/reservation fixture, restart all services, confirm persistence, restore the latest backup into isolated test volumes, and run `npm run test:e2e -- tests/e2e/acceptance.spec.ts`.

Expected: Compose config is valid, all healthchecks pass, data survives restart, restored test volumes contain the fixture, and acceptance passes.

- [ ] **Step 6: Commit**

```bash
git add scripts src/shared/logger.ts app/api/internal/maintenance compose.yaml Dockerfile .dockerignore .env.example tests/integration/maintenance-auth.test.ts
git commit -m "ops: harden and back up MVP services"
```

---

### Task 13: Deliver Requirements, Screens, Database, Operations, and Test Evidence

**Files:**
- Create: `docs/requirements.md`
- Create: `docs/screens.md`
- Create: `docs/database.md`
- Create: `docs/operations.md`
- Create: `docs/acceptance-test-report.md`
- Create: `docs/account-handover-checklist.md`
- Create: `README.md`

**Interfaces:**
- Consumes: implemented routes, migrations, Compose, environment schema, test commands and actual final test output
- Produces: all contract deliverables and a non-developer operator handoff

- [ ] **Step 1: Write the requirements definition**

Copy the approved scope and state rules from the spec. Give every requirement a stable ID such as `CUS-SEARCH-001`, `CUS-PAY-001`, `ADM-REFUND-001`, or `OPS-BACKUP-001`, and map it to its route, automated test, and acceptance evidence. State excluded features explicitly.

- [ ] **Step 2: Write the screen specification**

For every customer and admin route, document purpose, actor, entry condition, fields, actions, empty/loading/error states, mobile behavior, and destination. Include the test/live PG and SMS indicators plus `/admin/verification` confirmations.

- [ ] **Step 3: Write database and migration documentation**

Generate an ERD from the implemented schema, describe table ownership and state enums, list unique/check constraints and indexes, and provide the exact `pg_dump`, Supabase restore, `DATABASE_URL` switch, migration, smoke-test, and rollback commands.

- [ ] **Step 4: Write the non-developer operations runbook**

Document login, campsite/content/image setup, date inventory entry, reservation confirmation, rejection/refund, failed SMS retry, refund failure escalation, deploy, rollback, backup, restore, key rotation, log lookup, test/live mode, and support contact procedure. Use screenshots from the final UI and mask customer data.

- [ ] **Step 5: Generate the final acceptance report from fresh runs**

Run: `npm test && npm run test:integration && npm run test:e2e && npm run typecheck && npm run build && docker compose config`

Record command, timestamp, commit SHA, environment mode, test counts, result, unresolved external approvals, and links to verification evidence. Do not claim live PG or SMS success when only mocks passed.

- [ ] **Step 6: Perform client handoff rehearsal**

From a clean checkout plus the handed-over environment file, deploy to staging, create an admin, upload an image, set inventory, complete a mock reservation/refund, and restore a backup using only `README.md` and `docs/operations.md`.

Expected: a person without repository history can complete the rehearsal without undocumented commands.

- [ ] **Step 7: Commit**

```bash
git add README.md docs
git commit -m "docs: hand over FEELD MVP operations"
```

---

### Task 14: Production Launch and Stabilization Handoff

**Files:**
- Modify: `docs/acceptance-test-report.md`
- Modify: `docs/account-handover-checklist.md`
- Modify: `docs/operations.md`

**Interfaces:**
- Consumes: approved production credentials, DNS, policy copy, campsite content, inventory, and release candidate
- Produces: tagged release, verified live or explicitly mocked external integrations, rollback point, and 30-day stabilization queue

- [ ] **Step 1: Verify launch prerequisites without exposing values**

Confirm client ownership and configured status for domain/DNS, Kakao app and redirect URI, Toss merchant keys or documented pending approval, SMS key or documented pending approval, operator phone, policies, campsite content, inventory, external backup destination, and GitHub access.

- [ ] **Step 2: Run production migrations and smoke checks**

Back up PostgreSQL and MinIO, deploy the immutable image for the release commit, run migrations once, and check public home/search/detail, admin login, PostgreSQL, MinIO, Kakao callback, PG mode, SMS mode, and maintenance jobs from `/admin/verification`.

- [ ] **Step 3: Execute live or approved fallback acceptance**

When live credentials exist, perform one small card payment, operator confirmation, cancellation/refund, and actual SMS delivery. When approval is pending, execute the identical workflow in official test/mock mode and mark each external item `PENDING_LIVE_APPROVAL` in the report.

- [ ] **Step 4: Test rollback**

Roll back the application image to the previous tag without reversing a compatible additive migration, verify `/api/health`, then redeploy the release candidate. Restore data only in the isolated restore rehearsal, not over production.

- [ ] **Step 5: Tag and hand over after explicit client authorization**

```bash
git tag -a v1.0.0-mvp -m "FEELD booking MVP"
git push origin main --follow-tags
```

The tag is local and recoverable; `git push` is an external repository write and must run only after the client explicitly authorizes the production handoff. Provide the client with repository access, release SHA/tag, current backup evidence, account checklist, acceptance report, known external approval status, and the GitHub Issues location for the 30-day stabilization period.

- [ ] **Step 6: Commit final evidence**

```bash
git add docs/acceptance-test-report.md docs/account-handover-checklist.md docs/operations.md
git commit -m "chore: record MVP launch evidence"
```
