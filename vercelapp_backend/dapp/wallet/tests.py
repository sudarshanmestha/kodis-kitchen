from datetime import date, timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from . import codes
from .models import Bill, Customer, Subscription


class WalletTests(TestCase):
    def setUp(self):
        self.asha = Customer.objects.create(name="Asha", phone="9876543210")
        self.plan = Subscription.objects.create(customer=self.asha, plan="monthly")
        self.staff = get_user_model().objects.create_user("ravi", password="pw", is_staff=True)
        self.token = codes.login_token(self.staff)

    def post(self, action, data, token=None):
        return self.client.post(
            f"/api/wallet/staff/{action}/",
            data,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.token if token is None else token}"},
        )

    def page(self):
        return self.client.get(f"/api/wallet/customers/{self.asha.link_token}/")

    def scan(self):
        return self.post("scan", {"code": self.page().json()["code"]})

    def test_plan_defaults(self):
        plan = Subscription.objects.create(
            customer=self.asha, plan="monthly", starts_on=date(2026, 12, 28)
        )
        self.assertEqual((plan.balance, plan.ends_on), (2200, date(2027, 3, 28)))

    def test_scan_and_charge(self):
        found = self.scan().json()
        self.assertEqual((found["name"], found["balance"]), ("Asha", 2200))
        paid = self.post("charge", {"ticket": found["ticket"], "amount": 160})
        paid = paid.json()
        self.assertEqual((paid["name"], paid["amount"], paid["balance"]), ("Asha", 160, 2040))
        self.assertEqual(paid["notifyPhone"], "9876543210")
        page = self.page().json()
        self.assertEqual(page["subscription"]["balance"], 2040)
        self.assertEqual(page["recentBills"][0]["amount"], 160)
        self.assertTrue(page["recentBills"][0]["today"])

    def test_same_scan_charges_once(self):
        ticket = self.scan().json()["ticket"]
        for _ in range(2):
            response = self.post("charge", {"ticket": ticket, "amount": 160})
            self.assertEqual(response.json()["balance"], 2040)
        self.assertEqual(self.post("charge", {"ticket": ticket, "amount": 50}).status_code, 409)
        self.assertEqual(Bill.objects.count(), 1)

    def test_cannot_overspend(self):
        ticket = self.scan().json()["ticket"]
        self.assertEqual(self.post("charge", {"ticket": ticket, "amount": 2201}).status_code, 409)
        self.plan.refresh_from_db()
        self.assertEqual(self.plan.balance, 2200)
        self.assertEqual(Bill.objects.count(), 0)

    def test_bad_amounts(self):
        ticket = self.scan().json()["ticket"]
        for amount in (0, -5, 1.5, "160", True, None):
            response = self.post("charge", {"ticket": ticket, "amount": amount})
            self.assertEqual(response.status_code, 400, amount)

    def test_ended_plan(self):
        today = timezone.localdate()
        Subscription.objects.update(
            starts_on=today - timedelta(days=9), ends_on=today - timedelta(days=1)
        )
        found = self.scan().json()
        self.assertFalse(found["active"])
        response = self.post("charge", {"ticket": found["ticket"], "amount": 10})
        self.assertEqual(response.status_code, 409)

    def test_closes_after_30_days_without_a_bill(self):
        today = timezone.localdate()
        self.assertEqual(self.plan.closes_on, today + timedelta(days=30))
        # Still open on the last day, and a bill gives 30 more days.
        Subscription.objects.update(closes_on=today)
        found = self.scan().json()
        self.assertEqual((found["active"], found["useBy"]), (True, today.isoformat()))
        self.post("charge", {"ticket": found["ticket"], "amount": 10})
        self.plan.refresh_from_db()
        self.assertEqual(self.plan.closes_on, today + timedelta(days=30))

        yesterday = today - timedelta(days=1)
        Subscription.objects.update(closes_on=yesterday)
        found = self.scan().json()
        self.assertEqual((found["active"], found["endsOn"]), (False, yesterday.isoformat()))
        response = self.post("charge", {"ticket": found["ticket"], "amount": 10})
        self.assertEqual(response.status_code, 409)

    def test_older_plans_never_close_early(self):
        Subscription.objects.update(closes_on=None)
        found = self.scan().json()
        self.assertEqual((found["active"], found["useBy"]), (True, None))
        self.post("charge", {"ticket": found["ticket"], "amount": 10})
        self.plan.refresh_from_db()
        self.assertEqual((self.plan.balance, self.plan.closes_on), (2190, None))

    def test_admin_renewal_moves_balance(self):
        self.client.force_login(get_user_model().objects.create_superuser("owner"))
        today = timezone.localdate().isoformat()
        prefix = "subscriptions"
        self.client.post(
            f"/admin/wallet/customer/{self.asha.pk}/change/",
            {
                "name": "Asha",
                "phone": "9876543210",
                f"{prefix}-TOTAL_FORMS": 2,
                f"{prefix}-INITIAL_FORMS": 1,
                f"{prefix}-0-id": self.plan.pk,
                f"{prefix}-0-customer": self.asha.pk,
                f"{prefix}-0-plan": "monthly",
                f"{prefix}-0-starts_on": self.plan.starts_on.isoformat(),
                f"{prefix}-0-ends_on": self.plan.ends_on.isoformat(),
                f"{prefix}-0-closes_on": self.plan.closes_on.isoformat(),
                f"{prefix}-0-balance": 700,
                f"{prefix}-1-customer": self.asha.pk,
                f"{prefix}-1-plan": "quarterly",
                f"{prefix}-1-starts_on": today,
            },
        )
        balances = Subscription.objects.order_by("pk").values_list("balance", flat=True)
        self.assertEqual(list(balances), [0, 6200])

    def test_code_expires(self):
        with patch("wallet.codes.time.time", return_value=3000):
            code, seconds = codes.customer_code(self.asha)
        self.assertEqual(seconds, 30)
        for now, expected in ((3029, self.asha.pk), (3059, self.asha.pk), (3060, None)):
            with patch("wallet.codes.time.time", return_value=now):
                self.assertEqual(codes.read_customer_code(code), expected, now)
        self.assertEqual(self.post("scan", {"code": "1.100:forged"}).status_code, 400)

    def test_login(self):
        good = {"username": "ravi", "password": "pw"}
        self.assertEqual(self.post("login", good, "").status_code, 200)
        self.assertEqual(self.post("login", {**good, "password": "no"}, "").status_code, 401)
        get_user_model().objects.update(is_staff=False)
        self.assertEqual(self.post("login", good, "").status_code, 401)

    def test_staff_only(self):
        self.assertEqual(self.post("scan", {}, "bad").status_code, 401)
        self.assertEqual(self.post("charge", {}, "bad").status_code, 401)
        self.staff.set_password("new")
        self.staff.save()
        self.assertEqual(self.post("scan", {}).status_code, 401)

    def test_unknown_link(self):
        self.assertEqual(self.client.get("/api/wallet/customers/nope/").status_code, 404)

    def test_admin_adds_customer(self):
        self.client.force_login(get_user_model().objects.create_superuser("owner"))
        prefix = "subscriptions"
        response = self.client.post(
            "/admin/wallet/customer/add/",
            {
                "name": "Ravi",
                "phone": "+91 91234 56789",
                f"{prefix}-TOTAL_FORMS": 1,
                f"{prefix}-INITIAL_FORMS": 0,
                f"{prefix}-0-plan": "weekly",
                f"{prefix}-0-starts_on": "2026-12-28",
            },
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Subscription.objects.get(customer__name="Ravi").balance, 1100)
        self.assertEqual(Customer.objects.get(name="Ravi").phone, "9123456789")
        self.assertContains(self.client.get("/admin/wallet/customer/"), "/my/")

    def test_admin_requires_a_plan(self):
        self.client.force_login(get_user_model().objects.create_superuser("owner"))
        response = self.client.post(
            "/admin/wallet/customer/add/",
            {
                "name": "Ravi",
                "phone": "+91 91234 56789",
                "subscriptions-TOTAL_FORMS": 1,
                "subscriptions-INITIAL_FORMS": 0,
                "subscriptions-0-plan": "",
                "subscriptions-0-starts_on": "2026-12-28",
            },
        )
        self.assertContains(response, "This field is required.")
        self.assertFalse(Customer.objects.filter(name="Ravi").exists())

    def test_find_by_phone_and_charge(self):
        for phone in ("9876543210", "+91 98765 43210", "098765-43210"):
            found = self.post("find", {"phone": phone}).json()
            self.assertEqual((found["name"], found["foundBy"]), ("Asha", "phone"), phone)
        paid = self.post("charge", {"ticket": found["ticket"], "amount": 160}).json()
        self.assertEqual(paid["balance"], 2040)
        self.assertEqual(paid["notifyPhone"], "9876543210")
        self.assertEqual(Bill.objects.get().found_by, "phone")

    def test_used_by_someone_else(self):
        ticket = self.scan().json()["ticket"]
        bill = {"ticket": ticket, "amount": 160}
        for bad in (5, None, "x" * 81):
            self.assertEqual(self.post("charge", {**bill, "usedBy": bad}).status_code, 400)
        paid = self.post("charge", {**bill, "usedBy": " Trishul "}).json()
        self.assertEqual((paid["usedBy"], paid["notifyPhone"]), ("Trishul", "9876543210"))
        self.assertEqual(self.page().json()["recentBills"][0]["usedBy"], "Trishul")

    def test_find_needs_staff_and_full_number(self):
        self.assertEqual(self.post("find", {"phone": "9876543210"}, "bad").status_code, 401)
        self.assertEqual(self.post("find", {"phone": "98765"}).status_code, 400)
        self.assertEqual(self.post("find", {"phone": "9000000000"}).status_code, 404)


class AccountTests(TestCase):
    def setUp(self):
        self.today = timezone.localdate()
        self.asha = Customer.objects.create(
            name="Asha", phone="9876543210", birth_day=self.today.day, birth_month=self.today.month
        )
        self.plan = Subscription.objects.create(customer=self.asha, plan="monthly")
        staff = get_user_model().objects.create_user("ravi", password="pw", is_staff=True)
        self.token = codes.login_token(staff)

    def post(self, path, data, token=None):
        return self.client.post(
            f"/api/wallet/{path}/",
            data,
            content_type="application/json",
            headers={"Authorization": f"Bearer {token or self.token}"},
        )

    def login(self, pin=None, phone="98765 43210"):
        return self.post("account/login", {"phone": phone, "pin": pin or self.asha.pin})

    def account(self, token):
        return self.client.get(
            "/api/wallet/account/", headers={"Authorization": f"Bearer {token}"}
        )

    def charge(self, amount, **extra):
        found = self.post("staff/find", {"phone": self.asha.phone}).json()
        return self.post("staff/charge", {"ticket": found["ticket"], "amount": amount, **extra})

    def test_pin_and_leap_birthday(self):
        self.assertEqual(Customer(birth_day=5, birth_month=6).pin, "0506")
        leap = Customer(birth_day=29, birth_month=2)
        self.assertTrue(leap.is_birthday(date(2027, 2, 28)))
        self.assertFalse(leap.is_birthday(date(2028, 2, 28)))
        self.assertTrue(leap.is_birthday(date(2028, 2, 29)))

    def test_login_and_account(self):
        self.charge(420)
        token = self.login().json()["token"]
        page = self.account(token).json()
        plan = page["subscription"]
        self.assertEqual((page["name"], plan["balance"], plan["total"]), ("Asha", 1780, 2200))
        self.assertEqual([row["amount"] for row in page["history"]], [420, 2200])
        self.assertEqual(self.account("bad").status_code, 401)
        # A staff token is not a customer token, and the other way round.
        self.assertEqual(self.account(self.token).status_code, 401)
        self.assertEqual(self.post("staff/find", {}, token).status_code, 401)
        Customer.objects.update(birth_day=1, birth_month=self.today.month % 12 + 1)
        self.assertEqual(self.account(token).status_code, 401)

    def test_pay_with_the_account_code(self):
        def code(token):
            return self.client.get(
                "/api/wallet/account/code/", headers={"Authorization": f"Bearer {token}"}
            )

        self.assertEqual(code("bad").status_code, 401)
        self.assertEqual(code(self.token).status_code, 401)
        token = self.login().json()["token"]
        found = self.post("staff/scan", {"code": code(token).json()["code"]}).json()
        self.assertEqual((found["name"], found["foundBy"]), ("Asha", "code"))
        self.post("staff/charge", {"ticket": found["ticket"], "amount": 160})
        self.assertEqual(code(token).json()["balance"], 2040)

    def test_customer_login_does_not_expire(self):
        with patch("django.core.signing.time.time", return_value=1_000_000):
            token = codes.customer_login_token(self.asha)
        self.assertEqual(self.account(token).status_code, 200)

    def test_wrong_pins_lock_the_account(self):
        self.assertEqual(self.login(phone="9000000000").status_code, 401)
        for _ in range(5):
            self.assertEqual(self.login("9999").status_code, 401)
        self.assertEqual(self.login().status_code, 429)

        soon = timezone.now() + timedelta(minutes=16)
        with patch("wallet.models.timezone.now", return_value=soon):
            for _ in range(5):
                self.assertEqual(self.login("9999").status_code, 401)
        later = soon + timedelta(hours=23)
        with patch("wallet.models.timezone.now", return_value=later):
            self.assertEqual(self.login().status_code, 429)
        # Staff can unlock it by sending the PIN again.
        pin = self.post("staff/pin", {"phone": self.asha.phone}).json()["pin"]
        self.assertEqual(self.login(pin).status_code, 200)

    def test_no_birthday_means_no_login(self):
        Customer.objects.update(birth_day=None, birth_month=None)
        for pin in ("", "0000", "None"):
            response = self.post("account/login", {"phone": self.asha.phone, "pin": pin})
            self.assertEqual(response.status_code, 401)

    def test_staff_add_customer(self):
        ravi = {"phone": "90000 12345", "name": " Ravi ", "day": 5, "month": 6}
        for bad in ({"phone": "123"}, {"name": ""}, {"day": 31}, {"day": "5"}, {"month": None}):
            self.assertEqual(self.post("staff/customer", {**ravi, **bad}).status_code, 400, bad)
        saved = self.post("staff/customer", ravi).json()
        self.assertEqual(saved, {"phone": "9000012345", "pin": "0506"})
        found = self.post("staff/find", {"phone": "9000012345"}).json()
        self.assertEqual((found["name"], found["plan"], found["ticket"]), ("Ravi", None, None))
        self.assertIsNone(self.account(self.login("0506", "9000012345").json()["token"]).json()["subscription"])
        # Saved details never change here.
        self.assertEqual(self.post("staff/customer", {**ravi, "day": 6}).status_code, 409)
        self.assertEqual(self.post("staff/customer", ravi, "bad").status_code, 401)

    def test_staff_add_missing_birthday(self):
        Customer.objects.update(birth_day=None, birth_month=None)
        self.assertEqual(self.post("staff/pin", {"phone": self.asha.phone}).status_code, 404)
        data = {"phone": self.asha.phone, "name": "Someone", "day": 3, "month": 1}
        self.assertEqual(self.post("staff/customer", data).json()["pin"], "0301")
        self.assertEqual(Customer.objects.get().name, "Asha")

    def test_cancel_returns_the_money(self):
        old_date = self.today + timedelta(days=4)
        Subscription.objects.update(closes_on=old_date)
        bill = self.charge(90).json()
        other = get_user_model().objects.create_user("mina", password="pw", is_staff=True)
        response = self.post("staff/cancel", {"id": bill["id"]}, codes.login_token(other))
        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.post("staff/cancel", {"id": bill["id"]}).json(), {"balance": 2200})
        self.plan.refresh_from_db()
        self.assertEqual((self.plan.balance, self.plan.closes_on), (2200, old_date))
        self.assertEqual(self.post("staff/cancel", {"id": bill["id"]}).status_code, 409)
        self.plan.refresh_from_db()
        self.assertEqual((self.plan.balance, self.plan.total), (2200, 2200))

    def test_cancel_is_only_for_ten_minutes(self):
        bill = self.charge(90).json()
        Bill.objects.update(created_at=timezone.now() - timedelta(minutes=11))
        self.assertEqual(self.post("staff/cancel", {"id": bill["id"]}).status_code, 409)
        self.plan.refresh_from_db()
        self.assertEqual(self.plan.balance, 2110)

    def test_birthday_discount_once(self):
        found = self.post("staff/find", {"phone": self.asha.phone}).json()
        self.assertTrue(found["birthdayDiscount"])
        # Too big a bill must not use up the discount.
        self.assertEqual(self.charge(9000, birthdayDiscount=True).status_code, 409)
        bill = self.charge(505, birthdayDiscount=True).json()
        self.assertEqual((bill["amount"], bill["balance"]), (454, 1746))
        self.assertEqual(self.charge(100, birthdayDiscount=True).status_code, 409)
        self.assertEqual(self.charge(100).json()["amount"], 100)
        # Cancelling gives the discount back.
        self.post("staff/cancel", {"id": bill["id"]})
        self.assertEqual(self.charge(500, birthdayDiscount=True).json()["amount"], 450)

    def test_no_discount_on_other_days(self):
        tomorrow = self.today + timedelta(days=1)
        Customer.objects.update(birth_day=tomorrow.day, birth_month=tomorrow.month)
        self.assertEqual(self.charge(500, birthdayDiscount=True).status_code, 409)

    def test_birthdays(self):
        for name, days in (("Manoj", 7), ("Later", 8)):
            day = self.today + timedelta(days=days)
            person = Customer.objects.create(
                name=name, phone=f"900000000{days}", birth_day=day.day, birth_month=day.month
            )
            Subscription.objects.create(customer=person, plan="monthly")
        Customer.objects.create(
            name="No plan", phone="9111111111", birth_day=self.today.day, birth_month=self.today.month
        )
        page = self.post("staff/birthdays", {}).json()
        self.assertEqual([(p["name"], p["wished"]) for p in page["today"]], [("Asha", False)])
        self.assertEqual([p["name"] for p in page["next"]], ["Manoj"])
        self.post("staff/wished", {"id": self.asha.pk})
        self.assertTrue(self.post("staff/birthdays", {}).json()["today"][0]["wished"])
