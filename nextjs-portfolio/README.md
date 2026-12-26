# Kodi's Kitchen website

Next.js (App Router), TypeScript and Tailwind CSS. Two pages: `/` and `/menu`.

    pnpm install
    pnpm dev        # http://localhost:3000
    pnpm build      # production build
    pnpm typecheck

## Where to change things

| What | File |
| --- | --- |
| Menu items and prices | `lib/data/menu.json` |
| Subscription plans | `lib/data/plans.json` |
| Phone, address, hours, map link | `lib/site.ts` |
| Colours, fonts, phone breakpoint | `tailwind.config.js` |
| Illustrations | `public/images` |
| Page sections | `app/components` |

To load the menu and plans from Django instead, see `doc/backend-api.md`.
