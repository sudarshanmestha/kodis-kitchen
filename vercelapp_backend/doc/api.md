# Backend

A Django API for the website. The menu and plans are JSON files in `dapp/menu/data`.
Customers, their balances and bills are in a database (`dapp/wallet`).

    python -m venv vbenv
    vbenv\Scripts\activate
    pip install -r requirements.txt
    rav run migrate     # creates the database tables
    python dapp/manage.py createsuperuser
    rav run server      # http://127.0.0.1:8000
    rav run test

- `GET /api/menu/` returns `{ dietJuices, groups }`
- `GET /api/plans/` returns a list of plans

The exact fields are in `nextjs-portfolio/lib/types.ts`. Keep the same shape when
you replace the files with database models, and the website needs no changes.

## Subscription wallet

1. In http://127.0.0.1:8000/admin/ add a customer with a plan. Leave the balance and
   end date empty: the balance becomes the plan price plus its coupon.
2. Send the customer their private link, shown on the same page. Anyone with the link
   can spend the balance. If it leaks, use the "Replace private link" action.
3. For each staff member add a user and tick "Staff status". They need no permissions.
4. Staff sign in at `/staff` on the website, scan the code, enter the bill and confirm.

If a customer does not have their phone, staff tap "No phone? Find by phone number" and
type the full 10-digit number. There is no code to prove who they are, so staff should ask
their name. The admin's bill list shows which bills were taken this way ("Found by").

If someone else is eating on the plan, staff tick "Someone else is using this plan" and
enter that person's name. The subscriber's page and the admin's bill list show the name.
For these bills, and for every bill found by phone number, staff get a "Tell ... on
WhatsApp" button that opens a ready message to the subscriber. It is not sent
automatically: staff must press send.

- A code changes every 30 seconds and stops working within 60 seconds.
- One scan pays one bill, so a repeated tap never charges twice.
- Wrong bill? Correct the balance on the customer in the admin. Bills cannot be edited.
- To renew, add another plan to the customer. The plan that ends first is used first,
  one bill cannot be split across two plans, and unused balance ends with its plan.

| Request under `/api/wallet/` | Body | Returns |
| --- | --- | --- |
| `GET customers/<link token>/` | | `CustomerPage` |
| `POST staff/login/` | `{ username, password }` | `{ token, maxAge }` |
| `POST staff/scan/` | `{ code }` | `ScannedCustomer` |
| `POST staff/find/` | `{ phone }` | `ScannedCustomer` |
| `POST staff/charge/` | `{ ticket, amount, usedBy? }` | `PaidBill` |

Types are in `nextjs-portfolio/lib/wallet-types.ts`. Errors are `{ error }`. Scan,
find and charge need the header `Authorization: Bearer <login token>`; the website adds it.

## Production

Set `SITE_URL` to the website address, which is used in the private links. Replace SQLite
in `config/settings.py` with a hosted database, serve the admin's static files, and limit
repeated login attempts on `/admin/` and `staff/login/`.

Also set `DJANGO_DEBUG=0`, `DJANGO_SECRET_KEY` and `DJANGO_ALLOWED_HOSTS`.
