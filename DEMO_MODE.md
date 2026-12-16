# LOKAL demo mode

This presentation build runs without Supabase. Authentication, business records, badge designs,
collections, check-ins, and QR sessions are powered by `src/services/demoData.js` and saved in
the browser's local storage (`lokal-demo-state-v1`).

## Run

```bash
npm install
npm run dev
```

## Demo sign-in

The demo accepts any non-empty email and password; no real account is created.

- Customer: choose the customer portal and enter any email/password.
- Seller: choose the seller portal and enter any email/password.

The seeded seller account owns **Kopi Ruang** and **Roti Rumah**. The map still uses Mapbox
if `VITE_MAPBOX_TOKEN` is configured; Supabase is not required.

## Reset demo data

Clear the browser local storage keys `lokal-demo-state-v1`, `lokal-demo-user`, and
`lokal-demo-user-id`, then reload. This restores the original seeded businesses, badges,
and customer collection.

## Important

This is mock/demo behavior, not secure authentication or production persistence. Data is local
to the browser/device. Demo QR tokens are simulated and must not be used as real check-in or
payment verification. The original Supabase migrations and Edge Function files are retained
in the project for reference, but the app does not call them in this build.
