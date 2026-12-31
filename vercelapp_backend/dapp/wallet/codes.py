"""Signed, expiring strings: the customer's QR code, a staff scan and a staff login."""

import secrets
import time

from django.contrib.auth import get_user_model
from django.core import signing
from django.utils.crypto import constant_time_compare, salted_hmac

from .models import Customer

CODE_SECONDS = 30
SCAN_SECONDS = 5 * 60
LOGIN_SECONDS = 12 * 60 * 60
# The longest a browser keeps a cookie. The website renews it at every visit.
CUSTOMER_LOGIN_SECONDS = 400 * 24 * 60 * 60

_code_signer = signing.Signer(salt="wallet.code")


def customer_code(customer):
    """The current QR text and how many seconds until the next one."""
    now = int(time.time())
    code = _code_signer.sign(f"{customer.pk}.{now // CODE_SECONDS}")
    return code, CODE_SECONDS - now % CODE_SECONDS


def read_customer_code(code):
    """The customer id, or None. The previous code also works, to allow for slow scans."""
    try:
        customer_id, window = _code_signer.unsign(code).split(".")
    except (signing.BadSignature, ValueError):
        return None
    if int(time.time()) // CODE_SECONDS - int(window) not in (0, 1):
        return None
    return int(customer_id)


def scan_ticket(subscription, staff, found_by):
    data = {
        "sub": subscription.pk,
        "staff": staff.pk,
        "by": found_by,
        "id": secrets.token_hex(16),
    }
    return signing.dumps(data, salt="wallet.scan")


def read_scan_ticket(ticket):
    try:
        return signing.loads(ticket, salt="wallet.scan", max_age=SCAN_SECONDS)
    except signing.BadSignature:
        return None


def login_token(user):
    # The hash changes with the password, so a password change signs the person out.
    data = {"user": user.pk, "hash": user.get_session_auth_hash()}
    return signing.dumps(data, salt="wallet.login")


def read_login_token(token):
    try:
        data = signing.loads(token, salt="wallet.login", max_age=LOGIN_SECONDS)
    except signing.BadSignature:
        return None
    user = get_user_model().objects.filter(
        pk=data["user"], is_active=True, is_staff=True
    ).first()
    if user and constant_time_compare(data["hash"], user.get_session_auth_hash()):
        return user
    return None


def _pin_hash(customer):
    return salted_hmac("wallet.pin", f"{customer.phone}.{customer.pin}").hexdigest()


def customer_login_token(customer):
    # It has no end date, so a phone asks for the PIN only once. The hash changes with the
    # number or PIN, so changing either signs the customer out everywhere.
    data = {"customer": customer.pk, "hash": _pin_hash(customer)}
    return signing.dumps(data, salt="wallet.customer")


def read_customer_login_token(token):
    try:
        data = signing.loads(token, salt="wallet.customer")
    except signing.BadSignature:
        return None
    customer = Customer.objects.filter(pk=data["customer"]).first()
    if customer and customer.pin and constant_time_compare(data["hash"], _pin_hash(customer)):
        return customer
    return None
