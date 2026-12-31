import json
import logging
import secrets

from django.conf import settings
from django.db import DatabaseError
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from menu.views import online_plans
from wallet.models import Customer, clean_phone, is_real_birthday
from wallet.views import error, json_post

from . import razorpay
from .models import Payment

logger = logging.getLogger(__name__)


def mobile_number(data):
    """The number as we store it, or None."""
    phone = clean_phone(str(data.get("phone", "")))
    return phone if len(phone) == 10 and phone[0] in "6789" else None


@json_post
def check_number(request, data):
    """Tells the payment page whether to ask for a name and birthday. Never returns either."""
    phone = mobile_number(data)
    if phone is None:
        return error("Enter a 10-digit WhatsApp number.")
    return JsonResponse({"known": Customer.objects.filter(phone=phone).exists()})


@json_post
def create_order(request, data):
    phone = mobile_number(data)
    if phone is None:
        return error("Enter a 10-digit WhatsApp number.")
    customer = Customer.objects.filter(phone=phone).first()
    name = customer.name if customer else str(data.get("name", "")).strip()
    if not 0 < len(name) <= 80:
        return error("Enter your name.")
    # Optional here: staff can add a missing birthday later.
    day, month = (None, None) if customer else (data.get("day"), data.get("month"))
    if (day, month) != (None, None) and not is_real_birthday(day, month):
        return error("Enter the day and month of your birthday.")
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
        name=name,
        phone=phone,
        birth_day=day,
        birth_month=month,
        plan=plan["id"],
        amount=plan["price"],
        order_id=order["id"],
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
    try:
        if payment.subscription_id is None and razorpay.is_captured(payment_id):
            payment.add_plan()
    except (razorpay.RazorpayError, DatabaseError):
        # The payment is saved, so the webhook or staff can still add the plan.
        logger.exception("Plan not added yet for order %s", order_id)
    payment.refresh_from_db()
    return JsonResponse(
        {
            "paid": True,
            "added": payment.subscription_id is not None,
            "plan": payment.get_plan_display(),
            "amount": payment.amount,
        }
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
            # If this fails, Razorpay sends the message again.
            if payment.subscription_id is None:
                payment.add_plan()
    # Razorpay repeats a message until it gets a success, so others are accepted and ignored.
    return JsonResponse({})
