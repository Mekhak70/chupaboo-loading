# Single-use promo codes

Admin → Պրոմո կոդեր: create an uppercase 3–40 character code (letters, digits, `_`, `-`), a 1–100 percentage and either `all` merchandise or `party` only. The list loads on entry and on explicit refresh; no polling. Unused codes can be disabled/reactivated. Used codes remain in the audit list and cannot be reactivated through the UI/API.

Customers enter a code in the checkout details. Prices are recalculated against active catalog products on the server, including configured cake recipes. Existing automatic catalog discounts apply first; the promo percentage applies to that resulting eligible merchandise price. Gift card purchases and delivery are excluded. Changing the cart invalidates its promo quote. Totals are in AMD, rounded per unit to two decimals, consistently with stored order lines.

A code is consumed globally once, when a pending website order is successfully recorded (not when previewing its discount). Cancellation does not release a code. The row lock and order insertion are one database transaction. A retry with the same order UUID and payload is idempotent. Admin order details and messenger text include the promo code and discount. Gift card payment can cover the discounted merchandise balance using the existing settlement flow.

## Provisioning

Apply `supabase/migrations/20261225010000_promo_codes.sql` after the existing finance order migrations. Gift payment combination uses the existing gift-card migration. Do not apply the local test fixture to a real project. Production migration requires the owner's approval; it has not been applied by this task.

The server uses existing `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. No new environment variables are needed. Never expose the service role key as a public variable. Gift payment retains its existing rate-limit secret requirement.

## Verification

- `npx tsc --noEmit`
- `node scripts/promo-codes/check.cjs`
- `node scripts/promo-codes/api.cjs`
- `npx eslint app/api/promo-codes components/admin-promo-codes.tsx components/promo-code-redeem.tsx lib/promo-codes scripts/promo-codes`

For the transaction test, create a fresh **local disposable** `chupaboo_promo_test` PostgreSQL database on `/tmp:55439`, apply `scripts/gift-cards/local-schema.sql`, the gift-card migration, then the promo migration, and run `node scripts/promo-codes/check.cjs --database`. It tests concurrent consumption and retry behavior. API tests use an isolated mock catalog/auth endpoint; an authenticated real Supabase checkout round-trip remains a rollout check after provisioning approval.

## Reusable campaigns

`20261227104205_reusable_expiring_armenian_promos.sql` adds Armenian code names, `reusable` and `expires_at`. Admins can select repeated usage and an expiry date. Existing codes remain single use. Expiry and availability are enforced by both checkout and the order transaction. Reusable orders retain their promo in delivery_info; retries do not consume another code. Gift cards and delivery remain excluded.

Campaign ՄՈԾԻ: 10% across merchandise, reusable, expires 2027-01-27. Database support and campaign have been applied; application changes require deployment to reach the live website.
