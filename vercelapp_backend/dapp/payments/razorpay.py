"""Creates Razorpay orders, and checks that messages about payments are genuine."""

import hashlib
import hmac
from urllib.parse import quote

import requests
from django.conf import settings

ORDERS_URL = "https://api.razorpay.com/v1/orders"
PAYMENTS_URL = "https://api.razorpay.com/v1/payments"


class RazorpayError(Exception):
    pass


def create_order(rupees, receipt):
    """Returns Razorpay's order. Its amount is in paise."""
    if not (settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET):
        raise RazorpayError("Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.")
    try:
        response = requests.post(
            ORDERS_URL,
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            json={"amount": rupees * 100, "currency": "INR", "receipt": receipt},
            timeout=8,
        )
        response.raise_for_status()
        return response.json()
    except requests.RequestException as problem:
        raise RazorpayError(str(problem)) from problem


def is_captured(payment_id):
    """True once the money is ours. Before that, Razorpay can still return it to the customer."""
    try:
        response = requests.get(
            f"{PAYMENTS_URL}/{quote(payment_id, safe='')}",
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            timeout=5,
        )
        response.raise_for_status()
        return response.json().get("status") == "captured"
    except requests.RequestException as problem:
        raise RazorpayError(str(problem)) from problem


def _signed(secret, message, signature):
    """Only Razorpay and we know the secret, so nobody else can make this signature."""
    if not secret:
        return False
    expected = hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected.encode(), signature.encode())


def is_genuine(order_id, payment_id, signature):
    return _signed(settings.RAZORPAY_KEY_SECRET, f"{order_id}|{payment_id}".encode(), signature)


def is_genuine_webhook(body, signature):
    return _signed(settings.RAZORPAY_WEBHOOK_SECRET, body, signature)
