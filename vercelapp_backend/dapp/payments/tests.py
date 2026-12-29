import hashlib
import hmac
from unittest.mock import patch

from django.test import TestCase, override_settings

from .models import Payment
from .razorpay import RazorpayError

BUYER = {"name": "Asha", "phone": "+91 98765 43210", "plan": "monthly"}


@override_settings(RAZORPAY_KEY_ID="rzp_test_x", RAZORPAY_KEY_SECRET="secret")
class PaymentTests(TestCase):
    def post(self, action, data):
        return self.client.post(f"/api/payments/{action}/", data, content_type="application/json")

    def order(self, **changes):
        order = {"id": "order_1", "amount": 200000, "currency": "INR"}
        with patch("payments.razorpay.create_order", return_value=order) as self.razorpay:
            return self.post("order", {**BUYER, **changes})

    def verify(self, order_id="order_1", payment_id="pay_1", signature=None):
        if signature is None:
            message = f"{order_id}|{payment_id}".encode()
            signature = hmac.new(b"secret", message, hashlib.sha256).hexdigest()
        return self.post(
            "verify",
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            },
        )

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
