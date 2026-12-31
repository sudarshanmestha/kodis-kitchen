from django.contrib import admin, messages
from django.core.exceptions import PermissionDenied
from django.http import HttpResponseNotAllowed
from django.shortcuts import get_object_or_404, redirect
from django.urls import path, reverse
from django.utils.html import format_html

from wallet.models import Customer

from .models import Payment


def can_add_plan(user):
    return user.has_perms(["wallet.add_customer", "wallet.add_subscription"])


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    """Online orders. They cannot be edited, but a paid one has an "Add plan" button."""

    list_display = ["created_at", "name", "phone", "plan", "amount", "paid_at", "plan_status"]
    list_filter = ["paid_at", "plan", ("subscription", admin.EmptyFieldListFilter)]
    list_select_related = ["subscription"]
    search_fields = ["name", "phone", "order_id", "payment_id"]
    fields = [
        "name", "phone", "customer", "birth_day", "birth_month", "plan", "amount",
        "order_id", "payment_id", "created_at", "paid_at", "plan_status",
    ]  # fmt: skip

    @admin.display(description="Plan added?")
    def plan_status(self, payment):
        if payment.subscription:
            url = reverse("admin:wallet_customer_change", args=[payment.subscription.customer_id])
            return format_html('<a href="{}">Added, open customer</a>', url)
        if payment.paid_at:
            url = reverse("admin:payments_payment_change", args=[payment.pk])
            return format_html('<a href="{}"><strong>Add plan</strong></a>', url)
        return "Not paid"

    @admin.display(description="Customer with this number")
    def customer(self, payment):
        """Lets staff notice a mistyped number before the plan goes to someone else."""
        person = Customer.objects.filter(phone=payment.phone).first()
        return person.name if person else "None yet. Adding the plan creates one."

    def get_urls(self):
        add_plan = self.admin_site.admin_view(self.add_plan)
        return [
            path("<int:pk>/add-plan/", add_plan, name="payments_payment_add_plan"),
            *super().get_urls(),
        ]

    def add_plan(self, request, pk):
        if request.method != "POST":
            return HttpResponseNotAllowed(["POST"])
        if not can_add_plan(request.user):
            raise PermissionDenied
        payment = get_object_or_404(Payment, pk=pk)
        subscription = payment.add_plan()
        if subscription is None:
            messages.error(request, "Not added: this is unpaid, or its plan was already added.")
            return redirect("admin:payments_payment_change", pk)
        self.log_change(request, payment, "Added the plan.")
        messages.success(
            request,
            f"Plan added. The balance is ₹{subscription.balance:,}, including anything left on their "
            "old plan. Send the customer their private link, shown below.",
        )
        return redirect("admin:wallet_customer_change", subscription.customer_id)

    def change_view(self, request, object_id, form_url="", extra_context=None):
        payment = self.get_object(request, object_id)
        ready = payment and payment.paid_at and not payment.subscription_id
        context = {"show_add_plan": ready and can_add_plan(request.user)}
        return super().change_view(
            request, object_id, form_url, {**(extra_context or {}), **context}
        )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
