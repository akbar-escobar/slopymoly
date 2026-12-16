# LOKAL — implementation and Supabase setup

## What changed
- Customer and seller portals now have separate login/register screens. Both use the same Supabase Auth project; choosing the customer portal opens the collection, while choosing the seller portal opens business management.
- Seller business records remain tied to `public.umkm.owner_id = auth.uid()`. Existing UMKM RLS policies are preserved; seller data access is still constrained by those policies.
- Seller QR is now a shared, rotating one-hour check-in QR. Keep the seller QR page open on a counter tablet; it automatically creates the next session near expiry.
- Customers can use the camera scanner on the collection page or paste a token. Camera access requires HTTPS (localhost is also allowed by browsers).
- A customer can redeem one QR session once. Visit EXP is granted only for the first check-in to a given business, and badge EXP is granted only when the badge is first collected. Existing unique `(consumer_id, badge_id)` collection constraint remains the duplicate-badge guard.
- Badge Studio now loads the seller's existing badge and saves new design versions to `lokal_badge_versions.design` JSONB instead of creating a new badge row on every save. Draft saves do not deactivate a currently published badge.

## Important product limitation
The shared hourly QR proves that a signed-in customer scanned a current code displayed by the business. It does **not** prove payment, purchase amount, or which item was bought. In the UI this is deliberately described as a store check-in, not proof of payment.

## Supabase Free setup
1. Open the existing Supabase project used by LOKAL.
2. Open **SQL Editor → New query**.
3. Run the existing migration `supabase/migrations/202612160001_lokal_gamification.sql` if you have not already run it.
4. Run the new additive migration `supabase/migrations/202612160002_shared_hourly_qr.sql`.
5. From the project root, install dependencies with `npm install`.
6. Install the Supabase CLI if you do not already have it, then log in and link the project:
   - `npx supabase login`
   - `npx supabase link --project-ref YOUR_PROJECT_REF`
7. Deploy the Edge Functions:
   - `npx supabase functions deploy create-business-session`
   - `npx supabase functions deploy redeem-business-session`
   - `npx supabase functions deploy create-purchase-qr`
   - `npx supabase functions deploy redeem-purchase-qr`
8. Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions in the normal hosted setup. If you use custom local secrets, set them with `npx supabase secrets set ...`. **Never put the service-role key in the Vite `.env` or frontend code.**
9. Set frontend `.env` values: `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY` (publishable/anon key), and `VITE_MAPBOX_TOKEN`.
10. Run `npm run build`, then test with two separate accounts: one seller account that owns a row in `public.umkm`, and one customer account.

## Existing `public.umkm` SQL
The supplied UMKM schema is compatible with these changes: `id` is UUID and `owner_id` references `auth.users(id)`. Do not recreate or replace that table. The new migration references its existing `id` column.

## Security notes
- A frontend portal switch is a navigation choice, not a security boundary. The database's `owner_id` checks and RLS policies remain the authority for seller operations.
- Customer QR redemption is performed by an Edge Function after it validates the Supabase Auth JWT. The service-role key is server-side only.
- For production, consider restricting CORS to your deployed LOKAL domain and adding abuse monitoring/rate limits to the QR redemption Edge Function.
