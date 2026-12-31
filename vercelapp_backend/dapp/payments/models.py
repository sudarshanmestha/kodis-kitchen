from django.db import models, transaction
from django.utils import timezone

from wallet.models import PLAN_CHOICES, Customer, Subscription


class Payment(models.Model):
    """An online order for a plan. It is paid only when `paid_at` is set."""

    name = models.CharField(max_length=80)
    phone = models.CharField(max_length=10)
    # Given by new customers, to make their login PIN.
    birth_day = models.PositiveSmallIntegerField(null=True, blank=True)
    birth_month = models.PositiveSmallIntegerField(null=True, blank=True)
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES)
    amount = models.PositiveIntegerField(help_text="Rupees")
    order_id = models.CharField(max_length=40, unique=True)
    payment_id = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    paid_at = models.DateTimeField(null=True, blank=True)
    subscription = models.OneToOneField(
        Subscription, models.PROTECT, null=True, blank=True, help_text="Set once the plan is added."
    )

    def __str__(self):
        return f"₹{self.amount} from {self.name}"

    def mark_paid(self, payment_id):
        """Repeating this keeps the first record."""
        Payment.objects.filter(pk=self.pk, paid_at=None).update(
            payment_id=payment_id, paid_at=timezone.now()
        )

    def add_plan(self):
        """Gives the customer the plan they paid for. Returns None if it cannot be added."""
        with transaction.atomic():
            customer, _ = Customer.objects.get_or_create(
                phone=self.phone,
                defaults={
                    "name": self.name,
                    "birth_day": self.birth_day,
                    "birth_month": self.birth_month,
                },
            )
            subscription = Subscription.objects.create(customer=customer, plan=self.plan)
            # One statement decides, so two clicks at once can never add the plan twice.
            added = Payment.objects.filter(
                pk=self.pk, paid_at__isnull=False, subscription=None
            ).update(subscription=subscription)
            if not added:
                transaction.set_rollback(True)
                return None
            # Renewing in time is decided by when they paid, not when staff add the plan.
            self.refresh_from_db()
            subscription.move_balances_here(timezone.localdate(self.paid_at))
        return subscription
