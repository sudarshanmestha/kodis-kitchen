import json
from functools import wraps

from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from . import codes
from .models import Bill, Customer, Subscription, clean_phone

RECENT_BILLS = 5


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def json_post(view):
    """POST with a JSON object body. No cookies are used, so CSRF does not apply."""

    @csrf_exempt
    @never_cache
    @require_POST
    @wraps(view)
    def wrapper(request):
        try:
            data = json.loads(request.body)
        except ValueError:
            data = None
        if not isinstance(data, dict):
            return error("Send a JSON object.")
        return view(request, data)

    return wrapper


def staff_only(view):
    @wraps(view)
    def wrapper(request, data):
        token = request.headers.get("Authorization", "").removeprefix("Bearer ")
        request.staff = codes.read_login_token(token)
        if request.staff is None:
            return error("Please sign in again.", 401)
        return view(request, data)

    return wrapper


def plan_details(subscription):
    active = subscription.is_active
    closes_first = subscription.last_day < subscription.ends_on
    return {
        "plan": subscription.get_plan_display(),
        "endsOn": (subscription.ends_on if active else subscription.last_day).isoformat(),
        "useBy": subscription.last_day.isoformat() if active and closes_first else None,
        "active": active,
        "balance": subscription.balance,
    }


@never_cache
@require_GET
def customer(request, token):
    person = Customer.objects.filter(link_token=token).first()
    if person is None:
        return error("This link does not work. Please ask our staff for a new one.", 404)

    subscription = person.current_subscription()
    bills = Bill.objects.filter(subscription__customer=person).order_by("-created_at", "-pk")
    code, seconds_left = codes.customer_code(person)
    return JsonResponse(
        {
            "name": person.name,
            "subscription": plan_details(subscription) if subscription else None,
            "code": code,
            "codeSecondsLeft": seconds_left,
            "recentBills": [
                {
                    "id": bill.pk,
                    "amount": bill.amount,
                    "at": bill.created_at.isoformat(),
                    "today": timezone.localdate(bill.created_at) == timezone.localdate(),
                    "usedBy": bill.used_by,
                }
                for bill in bills[:RECENT_BILLS]
            ],
        }
    )


@json_post
def login(request, data):
    user = authenticate(
        request,
        username=str(data.get("username", "")),
        password=str(data.get("password", "")),
    )
    if user is None or not user.is_staff:
        return error("Wrong username or password.", 401)
    return JsonResponse({"token": codes.login_token(user), "maxAge": codes.LOGIN_SECONDS})


def found_customer(person, staff, found_by):
    subscription = person.current_subscription()
    if subscription is None:
        return error(f"{person.name} has no plan yet.")
    return JsonResponse(
        {
            "name": person.name,
            "foundBy": found_by,
            "ticket": codes.scan_ticket(subscription, staff, found_by),
            **plan_details(subscription),
        }
    )


@json_post
@staff_only
def scan(request, data):
    customer_id = codes.read_customer_code(str(data.get("code", "")))
    person = customer_id and Customer.objects.filter(pk=customer_id).first()
    if not person:
        return error("This code is old or not ours. Scan the code on the customer's phone again.")
    return found_customer(person, request.staff, "code")


@json_post
@staff_only
def find(request, data):
    """For customers without their phone. Needs the full number, so names cannot be browsed."""
    phone = clean_phone(str(data.get("phone", "")))
    if len(phone) != 10:
        return error("Enter the 10-digit phone number.")
    person = Customer.objects.filter(phone=phone).first()
    if person is None:
        return error("No customer has this phone number.", 404)
    return found_customer(person, request.staff, "phone")


@json_post
@staff_only
def charge(request, data):
    amount = data.get("amount")
    if type(amount) is not int or not 0 < amount <= 100_000:
        return error("Enter the bill amount in whole rupees.")
    used_by = data.get("usedBy", "")
    if not isinstance(used_by, str) or len(used_by.strip()) > 80:
        return error("Enter a shorter name.")

    ticket = codes.read_scan_ticket(str(data.get("ticket", "")))
    if ticket is None or ticket["staff"] != request.staff.pk:
        return error("This took too long. Please find the customer again.")

    bill = Bill.objects.filter(scan_id=ticket["id"]).first()
    if bill is None:
        try:
            with transaction.atomic():
                subscription = Subscription.objects.get(pk=ticket["sub"])
                if not subscription.take(amount):
                    subscription.refresh_from_db()
                    if not subscription.is_active:
                        return error("This plan has ended.", 409)
                    return error(f"Not enough balance. Only ₹{subscription.balance:,} is left.", 409)
                subscription.refresh_from_db()
                bill = Bill.objects.create(
                    subscription=subscription,
                    staff=request.staff,
                    amount=amount,
                    balance_after=subscription.balance,
                    scan_id=ticket["id"],
                    found_by=ticket.get("by", "code"),
                    used_by=used_by.strip(),
                )
        except IntegrityError:
            # The same scan was confirmed twice at once; the other request won and
            # this one's subtraction was rolled back.
            bill = Bill.objects.get(scan_id=ticket["id"])

    if bill.amount != amount:
        return error(f"A bill of ₹{bill.amount:,} was already taken. Find the customer again.", 409)
    person = bill.subscription.customer
    # Without a scan by the subscriber, they may not know about this bill.
    should_notify = bill.used_by or bill.found_by == "phone"
    return JsonResponse(
        {
            "name": person.name,
            "amount": bill.amount,
            "balance": bill.balance_after,
            "at": bill.created_at.isoformat(),
            "usedBy": bill.used_by,
            "notifyPhone": person.phone if should_notify else None,
        }
    )
