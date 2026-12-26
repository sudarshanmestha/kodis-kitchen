# Connecting the Django backend

Set the backend address in `.env.local`, then restart `pnpm dev`:

    DJANGO_API_URL=http://127.0.0.1:8000

| Request | Returns | Type in `lib/types.ts` |
| --- | --- | --- |
| `GET /api/menu/` | `{ dietJuices, groups }` | `Menu` |
| `GET /api/plans/` | a list of plans | `Plan[]` |

- With `DJANGO_API_URL` set, the JSON files in `lib/data` are not used.
- Pages refresh from the API at most once every 60 seconds (`lib/api.ts`).
- The backend must be running during `pnpm build`. If a request fails the build
  stops, rather than publishing out-of-date prices.
- Requests are made by the Next.js server, so Django needs no CORS setup.
- `.env.local` is not committed. Set the variable in the hosting settings too.
