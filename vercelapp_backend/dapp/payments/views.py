import json
import logging
import secrets

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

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
    payment.mark_paid(payment_id)
    return JsonResponse(
        {"paid": True, "plan": payment.get_plan_display(), "amount": payment.amount}
    )


@csrf_exempt
@require_POST
def webhook(request):
    """Razorpay calls this itself, so a payment counts even if the customer closed the page."""
    signature = request.headers.get("X-Razorpay-Signature", "")
    if not razorpay.is_genuine_webhook(request.body, signature):
        return error("Wrong signature.")

    data = json.loads(request.body)
    if data.get("event") == "payment.captured":
        details = data["payload"]["payment"]["entity"]
        payment = Payment.objects.filter(order_id=details.get("order_id") or "").first()
        if payment:
            payment.mark_paid(details["id"])
    # Razorpay repeats a message until it gets a success, so others are accepted and ignored.
    return JsonResponse({})
