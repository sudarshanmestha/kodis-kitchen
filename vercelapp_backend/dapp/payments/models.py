from django.db import models
from django.utils import timezone

from wallet.models import PLAN_CHOICES


class Payment(models.Model):
    """An online order for a plan. It is paid only when `paid_at` is set."""

    name = models.CharField(max_length=80)
    phone = models.CharField(max_length=10)
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES)
    amount = models.PositiveIntegerField(help_text="Rupees")
    order_id = models.CharField(max_length=40, unique=True)
    payment_id = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    paid_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"₹{self.amount} from {self.name}"
