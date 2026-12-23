# CHUPABOO physical gift cards

Implemented in the existing Next.js App Router application. Production has **not** been migrated, published, or pushed. The existing gift-card navigation entry remains commented out, as requested earlier.

## Files

- `supabase/migrations/20261224010000_gift_cards.sql`: cards, immutable monetary ledger and audit log, shared PIN throttling, order authorizations, service-only RPCs, settlement and cancellation triggers, RLS and grants.
- `lib/gift-cards/server.ts`: server-only database access, verified admin identity, bounded request bodies, origin checks, CSPRNG PIN/token generation, trusted-proxy IP hashing.
- `lib/gift-cards/price.ts`: server-side catalog repricing; ignores caller prices and exchange rates.
- `lib/gift-cards/types.ts`, `text.ts`: shared types and Armenian, English, Russian, Polish text.
- `lib/gift-cards/export.ts`, `logo.ts`: QR PNG/SVG, ZIP, safe CSV, two-sided print PDF and existing brand logo.
- `app/api/gift-cards/{admin,card,verify,checkout}/route.ts`: protected admin management, minimal public metadata, PIN verification, quote and pending-order authorization.
- `components/admin-gift-cards.tsx`: existing admin panel section, batch creation, activation/top-up, blocking/unblocking, expiry, filtering, search, statistics, complete transaction/audit histories and exports.
- `components/gift-card-balance.tsx`: QR landing page; balances only after PIN verification.
- `components/gift-card-redeem.tsx`: existing checkout redemption section.
- `app/gift-card/[token]/page.tsx`: printed QR URL, redirects to the Armenian locale.
- `app/[locale]/gift-card/[token]/page.tsx`: all four locale routes; noindex and no-referrer.
- Existing `components/CartDrawer.tsx`, `components/admin-sales.tsx`, `app/[locale]/admin/page.tsx`, `lib/finance.ts` integrate these flows.
- `scripts/gift-cards/*`: isolated SQL, concurrent-charge, API, pricing and export tests.
- ESLint dependencies and flat configuration were repaired so the requested lint command can actually run. Existing unrelated lint errors remain; new gift-card files pass focused lint.

## Environment

Set these **on the server**, never in client code or a public-prefixed variable:

```dotenv
SUPABASE_SERVICE_ROLE_KEY=<Supabase service-role secret>
GIFT_CARD_RATE_LIMIT_SECRET=<independent random secret, at least 32 characters>
```

Generate the rate-limit secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it stable between deployments; rotating it resets the IP counter identities. PINs and public tokens are separately generated with Node's cryptographic random generator.

Existing variables remain required:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=<existing project URL>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<existing publishable key>
NEXT_PUBLIC_SITE_URL=https://chupaboo.com
NEXT_PUBLIC_GIFT_CARDS_ENABLED=false
```

After the approved migration and staging verification, change `NEXT_PUBLIC_GIFT_CARDS_ENABLED=true` and rebuild to display redemption in checkout. Without the server secrets, APIs fail closed with a setup message. Do not change the commented navigation entry unless the owner approves launch.

On Vercel, the platform-provided forwarded address is used for hashing. For another trusted reverse proxy that **overwrites** `X-Forwarded-For`, set `GIFT_CARD_TRUST_PROXY=true`. Otherwise all requests share a conservative local rate-limit bucket. Never enable trust for a directly internet-facing server accepting arbitrary forwarded headers.

## Database rollout — approval required

1. Review the migration and back up the database.
2. Apply it to a staging project first. It assumes the existing `public.finance_orders`, `public.submit_website_order(uuid,jsonb)`, admin status RPC and `extensions.pgcrypto` already exist, as verified in the current project.
3. Verify that the admin account is `5d86c4c6-a328-47ae-8f8e-4fa97339de14`, matching the existing finance/catalog authorization. If the authorized owner changes, update both existing admin controls and this subsystem deliberately.
4. Test a complete staging purchase, confirmation and cancellation through the actual admin panel.
5. Obtain explicit owner approval before applying `20261224010000_gift_cards.sql` to production. No production SQL has been applied by this task.
6. Configure server secrets, enable the client feature flag, rebuild and deploy only after approval.

There are no browser policies granting access to card, PIN-hash, ledger or audit tables. RLS is enabled with default deny; all browser access goes through the verified server routes. Only the service role can call the private RPCs. Never expose the service role key.

## Staff workflow

1. Admin → **Gift Cards**. Choose 1–500 cards per request, including presets 10/50/100/500. Larger print jobs can use several batches.
2. Creation produces inactive, zero-balance cards. Card numbers are sequential; tokens are independent 256-bit random values. The 8-digit PIN is not derived from either number or token.
3. **Immediately save the one-time PIN CSV or print PDF securely.** PINs exist only in the creation response/browser memory and the intentionally downloaded print/export file. They are not stored in localStorage, order payloads or database plaintext. Closing/reloading loses them. Ordinary later CSV/PDF exports do not reveal PINs.
4. If a creation response is lost, replaying its idempotency key never creates a duplicate batch and cannot recover its PINs. Block affected unprinted cards and create a replacement batch. If a later chunk fails, the UI retains and exposes the successfully created cards and their PINs; it reports the partial count.
5. Select cards and export PNG/SVG QR files, a ZIP or CSV. Use the one-time panel to print PIN-bearing backs. Ordinary card-list PDF has an empty PIN area.
6. At sale time select the card → Activate; enter a whole AMD amount (1–10,000,000 per activation/top-up) and optional expiry. This staff action must follow receipt of payment. A new card remains zero/inactive until activation.
7. Top up active/depleted cards, block/unblock cards, or edit/clear expiry. Transactions and audit logs are immutable. No destructive delete or PIN-recovery operation is offered.

## Customer and checkout behavior

- QR URL is `https://chupaboo.com/gift-card/<public_token>`. It opens a locale-aware page. Public metadata contains only card number, status and expiry; the PIN is required to read the balance.
- The QR token does not authorize spending. Redemption requires the number/token **and PIN**. Ten attempts per card or client bucket in a 15-minute window are enforced in PostgreSQL, across API instances. Old limiter entries are boundedly cleaned up.
- The customer can use the card repeatedly, and pay the remainder with existing payment methods.
- The quote is an estimate, not a reservation. Submitting a messenger checkout records an authorization and pending order. **Opening or sending a WhatsApp/Telegram message does not debit the card.**
- The existing admin **Confirm sale** transaction takes row locks and charges the card atomically. If another confirmed order has consumed the balance, confirmation fails without overdraft; staff must resolve payment and retry/cancel.
- The existing **Cancel sale** transaction refunds a captured charge once. Repeated status requests do not create repeated charges/refunds. A pending cancellation refunds nothing because nothing was spent.
- Gift-funded sold items/prices cannot be edited until cancellation/refund. This keeps the ledger and sale totals consistent. Pending orders remain editable by the existing authorized admin.
- Card payment and cash remainder are visible in the admin order details and messenger text. PINs never appear there.
- Server repricing uses current active catalog data and existing cake/donut/layered pricing rules. Legacy non-catalog cart IDs and purchases of another gift card cannot be funded by gift cards. Refresh those cart items before redeeming.
- The eligible amount covers merchandise; delivery remains payable through the existing payment method. Staff-confirmed totals can reduce a capture, but cannot raise it beyond the original authorization.
- Accounting remains AMD. All current catalog/order prices are AMD. Non-AMD redemption requests are rejected; caller-supplied FX rates are ignored. A foreign-currency conversion system is intentionally not invented for this AMD storefront.

## Print configuration

Default design: purple/yellow bone, 90 × 50 mm document, 3 mm bleed, 4 mm safe inset. Width, height, bleed, safe area and cut contour are adjustable. Front has the actual CHUPABOO vector logo and GIFT CARD; back has QR, number, URL and PIN area. **No amount is printed.**

The PDF has a front/back pair on each A4 page at physical size, without assuming a printer's duplex arrangement. The magenta cut contour is a vector path; the printed art is a high-resolution raster. Disable the visible contour for ordinary proof prints. Ask the printer to confirm final die size, bleed, duplex imposition, color profile and whether it requires a named spot-color cutting layer; this generic PDF does not claim to be a printer-specific CMYK/spot-ink production master. Do not print with “fit to page.”

## Tests and local reproduction

No production test data was created. Local PostgreSQL uses port **55439**, socket `/tmp` and an isolated `chupaboo_gift_latest` database. `local-schema.sql` is a test-only model of existing-order dependencies; do not apply it to production.

```sh
# Only against a fresh, disposable local database:
createdb -h /tmp -p 55439 chupaboo_gift_latest
psql -h /tmp -p 55439 -d chupaboo_gift_latest -v ON_ERROR_STOP=1 \
  -f scripts/gift-cards/local-schema.sql \
  -f supabase/migrations/20261224010000_gift_cards.sql \
  -f scripts/gift-cards/database.sql
node scripts/gift-cards/concurrency.cjs
node scripts/gift-cards/unit.cjs
node scripts/gift-cards/api.cjs
node scripts/test-finance-trash.cjs
npx tsc --noEmit
npm run lint
NODE_OPTIONS=--experimental-websocket npm run build
```

Use a supported Node.js 22+ runtime in deployment. The experimental flag above enables the existing Supabase SDK's WebSocket requirement on the local Node 20 installation; it is not needed on Node 22+.

Verified locally: inactive/active/depleted states, activation and top-up idempotency, wrong PIN, shared throttling, blocked/expired denial, whole and partial redemption, cancellation/refund retries, atomic concurrent orders, admin authorization, cross-origin/body validation, server repricing, public metadata privacy, 500 QR generation, PNG/SVG ZIP, one-time PIN exports, all four language dictionaries, and print PDF generation/render inspection. Production build and TypeScript passed. Focused new-code lint passes; full-project lint currently reports pre-existing issues outside this subsystem (130 errors and 146 warnings in the final lint run). An actual staging Supabase/PostgREST + authenticated admin browser round-trip remains a rollout check after the owner approves provisioning the schema/secrets.
