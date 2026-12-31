# Kodi's Kitchen website

Next.js (App Router), TypeScript and Tailwind CSS. Pages: `/`, `/menu`,
`/pay/<plan>` (sign up and pay online with Razorpay), `/login` and `/account` (a customer's
balance and purchases), `/my/<token>` (private link with a QR code) and `/staff` (customers,
bills, PINs and birthdays).

    pnpm install
    pnpm dev        # http://localhost:3000
    pnpm build      # production build
    pnpm typecheck

## Where to change things

| What | File |
| --- | --- |
| Menu items, prices and veg marks | `lib/data/menu.json` |
| Dishes under "Start with the coast" | `app/components/CoastDishes.tsx` |
| Subscription plans | `lib/data/plans.json` and the backend's `dapp/menu/data/plans.json` |
| Address, hours, map link | `lib/site.ts` |
| Colours, fonts, phone breakpoint | `tailwind.config.js` |
| Illustrations | `public/images` |
| Page sections | `app/components` |

## Subscription pages

`/pay/<plan>`, `/login`, `/account`, `/my/<token>` and `/staff` need the Django backend; see `../vercelapp_backend/doc/api.md`.
`pnpm dev` looks for it at http://127.0.0.1:8000 unless `DJANGO_API_URL` is set. Hosting
must set `DJANGO_API_URL`.

Phones only allow the live camera on HTTPS. To test on phones on the same Wi-Fi, run
`pnpm dev --experimental-https` and open `https://<this computer's IP>:3000/staff`.
Without HTTPS the page offers "Take a photo" instead.

To load the menu and plans from Django instead, see `doc/backend-api.md`.
