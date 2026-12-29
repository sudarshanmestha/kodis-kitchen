import logging
import secrets

from django.conf import settings
from django.http import JsonResponse
from django.utils import timezone

from menu.views import online_plans
from wallet.models import clean_phone
from wallet.views import error, json_post

from . import razorpay
from .models import Payment

logger = logging.getLogger(__name__)


@json_post
def create_order(request, data):
    name = str(data.get("name", "")).strip()
    if not 0 < len(name) <= 80:
        return error("Enter your name.")
    phone = clean_phone(str(data.get("phone", "")))
    if len(phone) != 10 or phone[0] not in "6789":
        return error("Enter a 10-digit mobile number.")
    # The price always comes from our own list, never from the browser.
    plan = next((p for p in online_plans() if p["id"] == data.get("plan")), None)
    if plan is None:
        return error("Choose a plan.")

    try:
        order = razorpay.create_order(plan["price"], receipt=secrets.token_hex(8))
    except razorpay.RazorpayError as problem:
        logger.error("Razorpay order failed: %s", problem)
        return error("Online payment is not working right now. Please try again.", 502)

    Payment.objects.create(
        name=name, phone=phone, plan=plan["id"], amount=plan["price"], order_id=order["id"]
    )
    # The key id is public: Razorpay's checkout needs it in the browser. The secret is not.
    return JsonResponse(
        {
            "keyId": settings.RAZORPAY_KEY_ID,
            "orderId": order["id"],
            "amount": order["amount"],
            "currency": order["currency"],
        }
    )


@json_post
def verify(request, data):
    """Takes the three values Razorpay's checkout gives the browser after a payment."""
    order_id = str(data.get("razorpay_order_id", ""))
    payment_id = str(data.get("razorpay_payment_id", ""))
    signature = str(data.get("razorpay_signature", ""))
    if not razorpay.is_genuine(order_id, payment_id, signature):
        return error("This payment could not be confirmed.")

    payment = Payment.objects.filter(order_id=order_id).first()
    if payment is None:
        return error("This order was not found.", 404)
    # Repeating the request keeps the first record.
    Payment.objects.filter(pk=payment.pk, paid_at=None).update(
        payment_id=payment_id, paid_at=timezone.now()
    )
    return JsonResponse(
        {"paid": True, "plan": payment.get_plan_display(), "amount": payment.amount}
    )
