# Backend starter

A small read-only Django API for the website. It serves JSON files from
`dapp/menu/data`; there is no database or admin yet.

    python -m venv vbenv
    vbenv\Scripts\activate
    pip install -r requirements.txt
    rav run server      # http://127.0.0.1:8000
    rav run test

- `GET /api/menu/` returns `{ dietJuices, groups }`
- `GET /api/plans/` returns a list of plans

The exact fields are in `nextjs-portfolio/lib/types.ts`. Keep the same shape when
you replace the files with database models, and the website needs no changes.

For production set `DJANGO_DEBUG=0`, `DJANGO_SECRET_KEY` and `DJANGO_ALLOWED_HOSTS`.
