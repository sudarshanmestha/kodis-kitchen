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
- `GET /api/plans/` returns the plans sold on the website. A plan with `"online": false` in
  `plans.json` is left out, but staff can still add it in the admin

The exact fields are in `nextjs-portfolio/lib/types.ts`. Keep the same shape when
you replace the files with database models, and the website needs no changes.

## Subscription wallet

1. In http://127.0.0.1:8000/admin/ add a customer with a plan. Leave the balance and
   end date empty: the balance becomes the plan price plus its coupon.
2. Send the customer their private link, shown on the same page. Anyone with the link
   can spend the balance. If it leaks, use the "Replace private link" action.
3. For each staff member add a user and tick "Staff status". They need no permissions.
4. Staff sign in at `/staff` on the website, scan the customer's QR code (or type their full
   WhatsApp number), enter the bill, check it and take it.

A number does not prove who someone is, so staff should ask their name. The admin's bill
list shows which bills were taken this way ("Found by").

### Accounts, PINs and birthdays

- Customers log in at `/login` with their number and PIN to see their balance, their purchases
  and the QR code they pay with. Anyone who can log in can spend, so staff should ask the name.
- A phone asks for the PIN only once. After "Log out" the login page offers "Log in as ..."
  without a PIN; "Use another number" there makes the phone forget the customer. To sign a
  customer out on every phone, change their number or birthday in the admin.
- The PIN is the birthday: day, then month. 5 June is 0506. Without a birthday there is no login.
  It is easy to guess, so 5 wrong tries lock the account for 15 minutes and 10 lock it for a
  day. "Send PIN again" on the staff page unlocks it.
- An unknown number on the staff page opens "New customer". This adds an account without a
  plan; add the plan in the admin. Staff cannot change a saved birthday there, only in the admin.
- On the birthday, one bill gets 10% off (29 February counts as the 28th in other years).
- "Birthdays" lists customers with an open plan. SMS and WhatsApp open with the message ready;
  staff press send.

If someone else is eating on the plan, staff tick "Someone else is using this plan" and
enter that person's name. The subscriber's page and the admin's bill list show the name.
After every bill staff get a "Tell ... on WhatsApp" button that opens a ready message to the
subscriber. It is not sent automatically: staff must press send.

- A code changes every 30 seconds and stops working within 60 seconds.
- One scan pays one bill, so a repeated tap never charges twice.
- Wrong bill? The same staff member can cancel it for 10 minutes. Later, correct the balance on
  the customer in the admin. Bills cannot be edited.
- To renew, add another plan to the customer, starting today. What is left on a plan that
  is still open moves to the new one. For online payments the day they paid counts, so a
  customer who paid in time keeps their balance even if staff add the plan later.
- A plan closes after 30 days in a row without a bill. The balance stays on record, so to
  reopen it set a later "Closes if unused after" date. Plans added before this rule existed
  have no such date and only end on their end date.

| Request under `/api/wallet/` | Body | Returns |
| --- | --- | --- |
| `GET customers/<link token>/` | | `CustomerPage` |
| `POST account/login/` | `{ phone, pin }` | `{ token, maxAge }` |
| `GET account/` | | `AccountPage` |
| `GET account/code/` | | `AccountCode` |
| `POST staff/login/` | `{ username, password }` | `{ token, maxAge }` |
| `POST staff/scan/` | `{ code }` | `FoundCustomer` |
| `POST staff/find/` | `{ phone }` | `FoundCustomer` |
| `POST staff/charge/` | `{ ticket, amount, usedBy?, birthdayDiscount? }` | `PaidBill` |
| `POST staff/cancel/` | `{ id }` | `{ balance }` |
| `POST staff/customer/` | `{ phone, name, day, month }` | `SavedPin` |
| `POST staff/pin/` | `{ phone }` | `SavedPin` |
| `POST staff/birthdays/` | `{}` | `Birthdays` |
| `POST staff/wished/` | `{ id }` | `{}` |

Types are in `nextjs-portfolio/lib/wallet-types.ts`. Errors are `{ error }`.
`account/`, `account/code/` and every staff request except the logins need the header
`Authorization: Bearer <login token>`; the website adds it. In `charge/`, `amount` is the full
bill before the birthday discount.

## Online payments (Razorpay)

Copy `.env.example` to `.env` and fill in the keys. Never commit `.env` or share the secret.

| Request under `/api/payments/` | Body | Returns |
| --- | --- | --- |
| `POST check/` | `{ phone }` | `{ known }` |
| `POST order/` | `{ phone, plan, name?, day?, month? }` | `{ keyId, orderId, amount, currency }` |
| `POST webhook/` | sent by Razorpay | `{}` |
| `POST verify/` | `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` | `{ paid, added, plan, amount }` |

1. The website's `/pay/<plan>` page asks for an order and opens Razorpay's checkout with the values returned.
   `plan` is an id from `/api/plans/`, and `amount` is in paise.
2. After paying, Razorpay sends the browser to the website's `/api/pay/callback` with the
   three `razorpay_...` values, which go to `verify/`. Only trust a payment after this succeeds.
3. The plan is added at once when Razorpay says the money is captured. If that could not be
   done ("Plan added?" shows "Add plan" in the admin's Payments), open the payment, check the
   name and number, and click "Add plan". It creates the customer, with the birthday they gave, if needed and cannot add the same plan twice. The
   button needs permission to add customers and subscriptions.

The webhook records payments when the customer closes the page before step 2. In Razorpay,
under Account & Settings > Webhooks, add `https://<this API>/api/payments/webhook/` with the
event `payment.captured`, and the same secret as `RAZORPAY_WEBHOOK_SECRET` in `.env`. Test
mode and live mode each need their own webhook. Turn on automatic capture too, because the
event is only sent for captured payments.

## Production

Put the server values listed in `.env.example` in `.env` on the server, then run
`python dapp/manage.py migrate` and `python dapp/manage.py collectstatic`. Serve
`dapp/staticfiles` at `/static/`, and reload the app after every change.

- `SITE_URL` is the website address used in the private links.
- SQLite needs a host that keeps files, such as PythonAnywhere, and regular backups of
  `dapp/db.sqlite3`. A serverless host such as Vercel deletes it; use a hosted database there.
- Limit repeated login attempts on `/admin/` and `staff/login/`.
