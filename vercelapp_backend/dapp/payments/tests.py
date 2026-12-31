import hashlib
import hmac
import json
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.utils import timezone

from wallet.models import Customer, Subscription

from .models import Payment
from .razorpay import RazorpayError

BUYER = {"name": "Asha", "phone": "+91 98765 43210", "plan": "monthly"}


@override_settings(
    RAZORPAY_KEY_ID="rzp_test_x", RAZORPAY_KEY_SECRET="secret", RAZORPAY_WEBHOOK_SECRET="hook"
)
class PaymentTests(TestCase):
    def post(self, action, data):
        return self.client.post(f"/api/payments/{action}/", data, content_type="application/json")

    def order(self, **changes):
        order = {"id": "order_1", "amount": 200000, "currency": "INR"}
        with patch("payments.razorpay.create_order", return_value=order) as self.razorpay:
            return self.post("order", {**BUYER, **changes})

    def verify(self, order_id="order_1", payment_id="pay_1", signature=None, captured=True):
        if signature is None:
            message = f"{order_id}|{payment_id}".encode()
            signature = hmac.new(b"secret", message, hashlib.sha256).hexdigest()
        data = {
            "razorpay_order_id": order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature": signature,
        }
        with patch("payments.razorpay.is_captured", side_effect=[captured]):
            return self.post("verify", data)

    def test_payment_adds_the_plan_once(self):
        self.order(day=5, month=6)
        self.assertTrue(self.verify().json()["added"])
        self.assertTrue(self.verify().json()["added"])
        self.webhook()
        self.assertEqual(Subscription.objects.get().balance, 2200)
        login = {"phone": "9876543210", "pin": "0506"}
        response = self.client.post(
            "/api/wallet/account/login/", login, content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)

    def test_plan_waits_until_money_is_captured(self):
        self.order()
        self.assertFalse(self.verify(captured=False).json()["added"])
        self.assertEqual(Subscription.objects.count(), 0)
        self.webhook()
        self.assertEqual(Subscription.objects.count(), 1)

    def test_payment_is_saved_when_razorpay_cannot_be_asked(self):
        self.order()
        with self.assertLogs("payments.views", "ERROR"):
            response = self.verify(captured=RazorpayError("down"))
        self.assertEqual((response.json()["paid"], response.json()["added"]), (True, False))
        self.assertIsNotNone(Payment.objects.get().paid_at)

    def test_order_uses_our_price(self):
        response = self.order(amount=1)
        self.assertEqual(self.razorpay.call_args.args, (2000,))
        self.assertEqual(response.json()["orderId"], "order_1")
        self.assertNotIn("secret", response.content.decode())
        payment = Payment.objects.get()
        self.assertEqual((payment.phone, payment.amount), ("9876543210", 2000))
        self.assertIsNone(payment.paid_at)

    def test_bad_orders(self):
        for changes in ({"name": " "}, {"phone": "123"}, {"phone": "1234567890"}, {"plan": "weekly"}, {"plan": "free"}, {"plan": None}):
            self.assertEqual(self.order(**changes).status_code, 400, changes)
        self.assertEqual(Payment.objects.count(), 0)

    def test_new_customer_gives_birthday(self):
        self.assertEqual(self.post("check", {"phone": "98765 43210"}).json(), {"known": False})
        self.assertEqual(self.post("check", {"phone": "123"}).status_code, 400)
        self.assertEqual(self.order(day=31, month=6).status_code, 400)
        self.assertEqual(self.order(day=5, month=6).status_code, 200)
        # The account is only made with a paid plan.
        self.assertEqual(Customer.objects.count(), 0)
        payment = Payment.objects.get()
        payment.mark_paid("pay_1")
        payment.add_plan()
        self.assertEqual(Customer.objects.get().pin, "0506")

    def test_known_customer_only_needs_the_number(self):
        Customer.objects.create(name="Asha Rao", phone="9876543210", birth_day=1, birth_month=2)
        self.assertEqual(self.post("check", {"phone": "9876543210"}).json(), {"known": True})
        self.assertEqual(self.order(name="", day=5, month=6).status_code, 200)
        payment = Payment.objects.get()
        self.assertEqual((payment.name, payment.birth_day), ("Asha Rao", None))
        payment.mark_paid("pay_1")
        payment.add_plan()
        self.assertEqual(Customer.objects.get().pin, "0102")

    def test_razorpay_down(self):
        with (
            patch("payments.razorpay.create_order", side_effect=RazorpayError("down")),
            self.assertLogs("payments.views", "ERROR"),
        ):
            self.assertEqual(self.post("order", BUYER).status_code, 502)

    def test_genuine_payment_is_recorded_once(self):
        self.order()
        self.assertTrue(self.verify().json()["paid"])
        first = Payment.objects.get()
        self.assertEqual(first.payment_id, "pay_1")
        self.assertEqual(self.verify().status_code, 200)
        self.assertEqual(Payment.objects.get().paid_at, first.paid_at)

    def test_fake_payment_is_refused(self):
        self.order()
        for signature in ("", "fake", "₹"):
            self.assertEqual(self.verify(signature=signature).status_code, 400)
        self.assertIsNone(Payment.objects.get().paid_at)

    def test_unknown_order(self):
        self.assertEqual(self.verify(order_id="order_other").status_code, 404)

    @override_settings(RAZORPAY_KEY_SECRET="")
    def test_nothing_is_genuine_without_a_secret(self):
        self.order()
        signature = hmac.new(b"", b"order_1|pay_1", hashlib.sha256).hexdigest()
        self.assertEqual(self.verify(signature=signature).status_code, 400)

    def webhook(self, event="payment.captured", order_id="order_1", secret=b"hook"):
        entity = {"id": "pay_9", "order_id": order_id}
        body = json.dumps({"event": event, "payload": {"payment": {"entity": entity}}})
        signature = hmac.new(secret, body.encode(), hashlib.sha256).hexdigest()
        return self.client.post(
            "/api/payments/webhook/",
            body,
            content_type="application/json",
            headers={"X-Razorpay-Signature": signature},
        )

    def test_webhook_records_payment(self):
        self.order()
        self.assertEqual(self.webhook(event="payment.failed").status_code, 200)
        self.assertIsNone(Payment.objects.get().paid_at)
        self.assertEqual(self.webhook().status_code, 200)
        self.assertEqual(Payment.objects.get().payment_id, "pay_9")
        for order_id in ("order_other", None):
            self.assertEqual(self.webhook(order_id=order_id).status_code, 200)

    def test_fake_webhook_is_refused(self):
        self.order()
        self.assertEqual(self.webhook(secret=b"wrong").status_code, 400)
        with override_settings(RAZORPAY_WEBHOOK_SECRET=""):
            self.assertEqual(self.webhook(secret=b"").status_code, 400)
        self.assertIsNone(Payment.objects.get().paid_at)


class AddPlanTests(TestCase):
    def setUp(self):
        self.payment = Payment.objects.create(
            name="Asha", phone="9876543210", plan="monthly", amount=2000,
            order_id="order_1", paid_at=timezone.now(),
        )  # fmt: skip
        self.page = f"/admin/payments/payment/{self.payment.pk}/change/"
        self.url = f"/admin/payments/payment/{self.payment.pk}/add-plan/"
        self.client.force_login(get_user_model().objects.create_superuser("owner", password="pw"))

    def test_adds_plan_once(self):
        self.assertContains(self.client.get(self.page), 'form="add-plan"')
        response = self.client.post(self.url)
        customer = Customer.objects.get()
        self.assertRedirects(response, f"/admin/wallet/customer/{customer.pk}/change/")
        self.assertEqual((customer.name, customer.phone), ("Asha", "9876543210"))
        self.assertEqual(Subscription.objects.get().balance, 2200)

        self.assertNotContains(self.client.get(self.page), 'form="add-plan"')
        self.assertRedirects(self.client.post(self.url), self.page)
        self.assertEqual(Subscription.objects.count(), 1)

    def test_existing_customer_is_shown_and_kept(self):
        customer = Customer.objects.create(name="Asha Rao", phone="9876543210")
        self.assertContains(self.client.get(self.page), "Asha Rao")
        self.client.post(self.url)
        self.assertEqual(Subscription.objects.get().customer, customer)
        self.assertEqual(Customer.objects.get().name, "Asha Rao")

    def test_unpaid_is_refused(self):
        Payment.objects.update(paid_at=None)
        self.assertNotContains(self.client.get(self.page), 'form="add-plan"')
        self.client.post(self.url)
        self.assertEqual(Customer.objects.count(), 0)

    def test_needs_permission_and_post(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)
        staff = get_user_model().objects.create_user("ravi", password="pw", is_staff=True)
        self.client.force_login(staff)
        self.assertEqual(self.client.post(self.url).status_code, 403)
        self.assertEqual(Subscription.objects.count(), 0)

    def test_list_page(self):
        self.assertContains(self.client.get("/admin/payments/payment/"), "Add plan")

    def renew(self, paid_days_ago, ended_days_ago):
        """A plan with ₹700 left ended, and staff add the renewal today."""
        today = timezone.localdate()
        customer = Customer.objects.create(name="Asha", phone="9876543210")
        Subscription.objects.create(
            customer=customer, plan="monthly", balance=700,
            starts_on=today - timedelta(days=60), ends_on=today - timedelta(days=ended_days_ago),
        )  # fmt: skip
        Payment.objects.update(paid_at=timezone.now() - timedelta(days=paid_days_ago))
        self.client.post(self.url)
        return list(Subscription.objects.order_by("pk").values_list("balance", flat=True))

    def test_renewal_paid_in_time_moves_balance(self):
        self.assertEqual(self.renew(paid_days_ago=3, ended_days_ago=1), [0, 2900])

    def test_late_renewal_leaves_old_balance(self):
        self.assertEqual(self.renew(paid_days_ago=0, ended_days_ago=1), [700, 2200])
