from django.conf import settings
from django.contrib import admin, messages
from django.utils import timezone
from django.utils.html import format_html

from .models import Bill, Customer, Subscription, new_link_token


class SubscriptionInline(admin.TabularInline):
    model = Subscription
    extra = 0
    # Always show a plan row and require it: without a plan the customer has no QR code.
    min_num = 1


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ["name", "phone", "private_link"]
    search_fields = ["name", "phone"]
    readonly_fields = ["private_link"]
    inlines = [SubscriptionInline]
    actions = ["replace_link"]

    def save_formset(self, request, form, formset, change):
        super().save_formset(request, form, formset, change)
        for subscription in formset.new_objects:
            moved = subscription.move_balances_here(timezone.localdate())
            if moved:
                messages.info(request, f"₹{moved:,} left on the old plan was moved to the new one.")

    @admin.display(description="Private link to send to the customer")
    def private_link(self, customer):
        if not customer.pk:
            return "Shown after saving"
        return format_html('<a href="{0}">{0}</a>', f"{settings.SITE_URL}/my/{customer.link_token}")

    @admin.action(description="Replace private link (the old link stops working)")
    def replace_link(self, request, queryset):
        for customer in queryset:
            customer.link_token = new_link_token()
            customer.save(update_fields=["link_token"])


@admin.register(Bill)
class BillAdmin(admin.ModelAdmin):
    """A read-only record. To correct a mistake, change the plan's balance on the customer."""

    list_display = [
        "created_at", "customer", "amount", "discount", "balance_after", "cancelled_at",
        "used_by", "found_by", "staff",
    ]  # fmt: skip
    list_select_related = ["subscription__customer", "staff"]
    list_filter = ["created_at", "found_by", ("cancelled_at", admin.EmptyFieldListFilter), "staff"]
    search_fields = ["subscription__customer__name", "subscription__customer__phone"]

    @admin.display
    def customer(self, bill):
        return bill.subscription.customer

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
