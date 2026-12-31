import json
from datetime import timedelta
from functools import wraps

from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from . import codes
from .models import Bill, Customer, Subscription, clean_phone, is_real_birthday

RECENT_BILLS = 5
HISTORY_ROWS = 50
BIRTHDAY_DAYS = 7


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


def bearer_token(request):
    return request.headers.get("Authorization", "").removeprefix("Bearer ")


def staff_only(view):
    @wraps(view)
    def wrapper(request, data):
        request.staff = codes.read_login_token(bearer_token(request))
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
    bills = Bill.objects.filter(subscription__customer=person, cancelled_at=None).order_by(
        "-created_at", "-pk"
    )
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
def customer_login(request, data):
    person = Customer.objects.filter(phone=clean_phone(str(data.get("phone", "")))).first()
    matches = person.check_pin(str(data.get("pin", ""))) if person else False
    if matches is None:
        return error("Too many wrong PINs. Please try later, or ask our staff for your PIN.", 429)
    if not matches:
        return error("Wrong number or PIN.", 401)
    return JsonResponse(
        {"token": codes.customer_login_token(person), "maxAge": codes.CUSTOMER_LOGIN_SECONDS}
    )


def history(person):
    """Bills and plans, newest first."""
    today = timezone.localdate()
    bills = Bill.objects.filter(subscription__customer=person)
    plans = person.subscriptions.filter(starts_on__lte=today).select_related("payment")
    rows = [
        {
            "id": f"bill-{bill.pk}",
            "type": "bill",
            "on": timezone.localdate(bill.created_at).isoformat(),
            "amount": bill.amount,
            "discount": bill.discount,
            "balanceAfter": bill.balance_after,
            "cancelled": bill.cancelled_at is not None,
            "usedBy": bill.used_by,
        }
        for bill in bills.order_by("-created_at", "-pk")[:HISTORY_ROWS]
    ] + [
        {
            "id": f"plan-{plan.pk}",
            "type": "plan",
            "on": plan.starts_on.isoformat(),
            "amount": plan.credit,
            "plan": plan.get_plan_display(),
            # Only known for plans bought online.
            "paid": plan.payment.amount if hasattr(plan, "payment") else None,
        }
        for plan in plans.order_by("-starts_on", "-pk")
    ]
    # Sorting keeps the order of equal dates, so a day's bills come before its new plan.
    return sorted(rows, key=lambda row: row["on"], reverse=True)[:HISTORY_ROWS]


@never_cache
@require_GET
def account(request):
    """The signed-in customer's own page."""
    person = codes.read_customer_login_token(bearer_token(request))
    if person is None:
        return error("Please log in again.", 401)
    subscription = person.current_subscription()
    return JsonResponse(
        {
            "name": person.name,
            "phone": person.phone,
            "subscription": subscription
            and {**plan_details(subscription), "total": subscription.total},
            "history": history(person),
        }
    )


@never_cache
@require_GET
def account_code(request):
    """The signed-in customer's QR code. The page asks often, so this stays small."""
    person = codes.read_customer_login_token(bearer_token(request))
    if person is None:
        return error("Please log in again.", 401)
    subscription = person.current_subscription()
    code, _ = codes.customer_code(person)
    return JsonResponse({"code": code, "balance": subscription.balance if subscription else 0})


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
    details = {"plan": None, "endsOn": None, "useBy": None, "active": False, "balance": 0}
    if subscription:
        details = plan_details(subscription)
    return JsonResponse(
        {
            "name": person.name,
            "phone": person.phone,
            "hasPin": bool(person.pin),
            "birthdayDiscount": details["active"] and person.has_birthday_discount(),
            "foundBy": found_by,
            "ticket": subscription and codes.scan_ticket(subscription, staff, found_by),
            **details,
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
    # 10% off one bill on the birthday, rounded up to a whole rupee.
    discount = -(-amount // 10) if data.get("birthdayDiscount") is True else 0

    ticket = codes.read_scan_ticket(str(data.get("ticket", "")))
    if ticket is None or ticket["staff"] != request.staff.pk:
        return error("This took too long. Please find the customer again.")

    bill = Bill.objects.filter(scan_id=ticket["id"]).first()
    if bill is None:
        try:
            with transaction.atomic():
                subscription = Subscription.objects.get(pk=ticket["sub"])
                closes_on_before = subscription.closes_on
                if discount and not subscription.customer.use_birthday_discount():
                    return error("The birthday discount was already used. Find them again.", 409)
                if not subscription.take(amount - discount):
                    subscription.refresh_from_db()
                    transaction.set_rollback(True)  # Gives back the birthday discount.
                    if not subscription.is_active:
                        return error("This plan has ended.", 409)
                    return error(f"Not enough balance. Only ₹{subscription.balance:,} is left.", 409)
                subscription.refresh_from_db()
                bill = Bill.objects.create(
                    subscription=subscription,
                    staff=request.staff,
                    amount=amount - discount,
                    discount=discount,
                    closes_on_before=closes_on_before,
                    balance_after=subscription.balance,
                    scan_id=ticket["id"],
                    found_by=ticket.get("by", "code"),
                    used_by=used_by.strip(),
                )
        except IntegrityError:
            # The same scan was confirmed twice at once; the other request won and
            # this one's subtraction was rolled back.
            bill = Bill.objects.get(scan_id=ticket["id"])

    if bill.cancelled_at:
        return error("This bill was cancelled. Find the customer again.", 409)
    if bill.amount + bill.discount != amount:
        return error(f"A bill of ₹{bill.amount:,} was already taken. Find the customer again.", 409)
    person = bill.subscription.customer
    return JsonResponse(
        {
            "id": bill.pk,
            "name": person.name,
            "amount": bill.amount,
            "balance": bill.balance_after,
            "at": bill.created_at.isoformat(),
            "usedBy": bill.used_by,
            # Always sent: a PIN is easy to guess, so even a scan may not be the subscriber.
            "notifyPhone": person.phone,
        }
    )


@json_post
@staff_only
def cancel(request, data):
    """Staff can only take back their own recent bills."""
    bill_id = data.get("id")
    bill = type(bill_id) is int and Bill.objects.filter(pk=bill_id, staff=request.staff).first()
    if not bill:
        return error("This bill was not found.", 404)
    if not bill.cancel():
        return error("This bill can no longer be cancelled here. Please ask the owner.", 409)
    bill.subscription.refresh_from_db()
    return JsonResponse({"balance": bill.subscription.balance})


@json_post
@staff_only
def save_customer(request, data):
    """Adds a customer, or a missing birthday. It never changes what is already saved."""
    phone = clean_phone(str(data.get("phone", "")))
    if len(phone) != 10 or phone[0] not in "6789":
        return error("Enter a 10-digit mobile number.")
    day, month = data.get("day"), data.get("month")
    if not is_real_birthday(day, month):
        return error("Enter the day and month of the customer's birthday.")

    person = Customer.objects.filter(phone=phone).first()
    if person is None:
        name = str(data.get("name", "")).strip()
        if not 0 < len(name) <= 80:
            return error("Enter the customer's name.")
        try:
            with transaction.atomic():
                person = Customer.objects.create(
                    name=name, phone=phone, birth_day=day, birth_month=month
                )
        except IntegrityError:
            return error("This number was just added. Find the customer again.", 409)
    elif person.pin:
        return error("This customer already has a PIN. Find them again.", 409)
    else:
        person.birth_day, person.birth_month = day, month
        person.save(update_fields=["birth_day", "birth_month"])
    return JsonResponse({"phone": person.phone, "pin": person.pin})


@json_post
@staff_only
def pin(request, data):
    """The PIN to send again. It also unlocks an account with too many wrong tries."""
    person = Customer.objects.filter(phone=clean_phone(str(data.get("phone", "")))).first()
    if person is None or not person.pin:
        return error("This customer has no PIN yet.", 404)
    person.unlock()
    return JsonResponse({"phone": person.phone, "pin": person.pin})


@json_post
@staff_only
def birthdays(request, data):
    """Only customers with an open plan, because the birthday discount needs one."""
    today = timezone.localdate()
    people = [
        person
        for person in Customer.objects.exclude(birth_day=None).order_by("name", "pk")
        if any(person.is_birthday(today + timedelta(days=n)) for n in range(BIRTHDAY_DAYS + 1))
        and (plan := person.current_subscription())
        and plan.is_active
    ]
    return JsonResponse(
        {
            "date": today.isoformat(),
            "today": [
                {
                    "id": person.pk,
                    "name": person.name,
                    "phone": person.phone,
                    "wished": person.wished_on == today,
                }
                for person in people
                if person.is_birthday(today)
            ],
            "next": [
                {"id": person.pk, "name": person.name, "on": day.isoformat()}
                for day in (today + timedelta(days=n + 1) for n in range(BIRTHDAY_DAYS))
                for person in people
                if person.is_birthday(day)
            ],
        }
    )


@json_post
@staff_only
def wished(request, data):
    person_id = data.get("id")
    today = timezone.localdate()
    if type(person_id) is not int:
        return error("This customer was not found.", 404)
    Customer.objects.filter(pk=person_id).update(wished_on=today)
    return JsonResponse({})
