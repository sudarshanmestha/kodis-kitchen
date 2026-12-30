import secrets
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

from menu.views import read_data

# Plan ids match menu/data/plans.json, which holds the lengths and prices.
PLAN_CHOICES = [("weekly", "Weekly"), ("monthly", "Monthly"), ("quarterly", "3 months")]

# A plan closes after this many days in a row without a bill.
IDLE_DAYS = 30


def open_on(day):
    """A filter for the plans that could be used on `day`."""
    not_closed = Q(closes_on=None) | Q(closes_on__gte=day)
    return Q(starts_on__lte=day, ends_on__gte=day) & not_closed


def new_link_token():
    return secrets.token_urlsafe(24)


def clean_phone(text):
    """The 10-digit mobile number, without spaces, +91 or a leading 0."""
    digits = "".join(c for c in text if c in "0123456789")
    if len(digits) == 12 and digits.startswith("91"):
        return digits[2:]
    if len(digits) == 11 and digits.startswith("0"):
        return digits[1:]
    return digits


class Customer(models.Model):
    name = models.CharField(max_length=80)
    phone = models.CharField(max_length=20, unique=True)
    # Whoever has this can open the customer's page, so treat it like a password.
    link_token = models.CharField(
        max_length=64, unique=True, default=new_link_token, editable=False
    )

    def __str__(self):
        return f"{self.name} ({self.phone})"

    def clean(self):
        # Staff search by this number, so it is always stored the same way.
        self.phone = clean_phone(self.phone)
        if len(self.phone) != 10:
            raise ValidationError({"phone": "Enter a 10-digit mobile number."})

    def current_subscription(self):
        """The active plan to charge, or the most recent one if none is active."""
        today = timezone.localdate()
        active = self.subscriptions.filter(open_on(today))
        return (
            active.filter(balance__gt=0).order_by("ends_on", "pk").first()
            or active.order_by("-ends_on", "-pk").first()
            or self.subscriptions.filter(starts_on__lte=today).order_by("-ends_on", "-pk").first()
        )


class Subscription(models.Model):
    customer = models.ForeignKey(Customer, models.PROTECT, related_name="subscriptions")
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES)
    starts_on = models.DateField(default=timezone.localdate)
    ends_on = models.DateField(blank=True, help_text="Leave empty to use the plan's length.")
    balance = models.PositiveIntegerField(
        blank=True, help_text="Rupees left. Leave empty to use the plan price plus its coupon."
    )

    closes_on = models.DateField(
        null=True,
        blank=True,
        verbose_name="closes if unused after",
        help_text=f"Moves to {IDLE_DAYS} days ahead with every bill. To reopen a closed plan, "
        "choose a later date. Empty on plans sold before this rule: they only end.",
    )

    def __str__(self):
        return f"{self.customer.name}, {self.get_plan_display()}, ends {self.ends_on}"

    def save(self, *args, **kwargs):
        plan = next(p for p in read_data("plans.json") if p["id"] == self.plan)
        if self.ends_on is None:
            self.ends_on = self.starts_on + timedelta(days=plan["days"])
        if self.balance is None:
            self.balance = plan["price"] + plan["coupon"]
        if self._state.adding and self.closes_on is None:
            first_day = max(self.starts_on, timezone.localdate())
            self.closes_on = first_day + timedelta(days=IDLE_DAYS)
        super().save(*args, **kwargs)

    @property
    def is_active(self):
        return self.starts_on <= timezone.localdate() <= self.last_day

    @property
    def last_day(self):
        return min(self.ends_on, self.closes_on or self.ends_on)

    def move_balances_here(self, renewed_on):
        """Adds what was left on the customer's plans still open on `renewed_on`.

        Call this inside a transaction, after saving this plan. Returns the rupees moved.
        """
        if self.starts_on > timezone.localdate():
            return 0
        others = self.customer.subscriptions.exclude(pk=self.pk)
        old_plans = others.select_for_update().filter(open_on(renewed_on), balance__gt=0)
        moved = 0
        for old in old_plans:
            moved += old.balance
            Subscription.objects.filter(pk=old.pk).update(balance=0)
        if moved:
            Subscription.objects.filter(pk=self.pk).update(balance=F("balance") + moved)
            self.refresh_from_db()
        return moved

    def take(self, amount):
        """Subtract `amount` unless the plan has ended or closed or the balance is too low.

        The check and the subtraction are one SQL statement, so two staff phones
        charging at the same moment can never overspend the balance.
        """
        today = timezone.localdate()
        changes = {"balance": F("balance") - amount}
        if self.closes_on is not None:
            changes["closes_on"] = today + timedelta(days=IDLE_DAYS)
        plan = Subscription.objects.filter(open_on(today), pk=self.pk, balance__gte=amount)
        return bool(plan.update(**changes))


class Bill(models.Model):
    subscription = models.ForeignKey(Subscription, models.PROTECT, related_name="bills")
    staff = models.ForeignKey(settings.AUTH_USER_MODEL, models.PROTECT, related_name="+")
    amount = models.PositiveIntegerField()
    balance_after = models.PositiveIntegerField()
    created_at = models.DateTimeField(default=timezone.now)
    found_by = models.CharField(
        max_length=10, choices=[("code", "QR code"), ("phone", "Phone number")], default="code"
    )
    used_by = models.CharField(
        max_length=80, blank=True, help_text="Set when someone other than the subscriber ate."
    )
    # One scan can pay one bill: a repeated request finds this row instead of charging again.
    scan_id = models.CharField(max_length=32, unique=True)

    def __str__(self):
        return f"₹{self.amount} from {self.subscription.customer.name}"
