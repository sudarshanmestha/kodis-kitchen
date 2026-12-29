from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    """A read-only record of online orders. Unpaid ones have no "paid at" time."""

    list_display = ["created_at", "name", "phone", "plan", "amount", "paid_at", "payment_id"]
    list_filter = ["paid_at", "plan"]
    search_fields = ["name", "phone", "order_id", "payment_id"]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
