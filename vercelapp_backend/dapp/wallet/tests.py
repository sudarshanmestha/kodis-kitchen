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
        self.assertIsNone(paid["notifyPhone"])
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
