from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("menu.urls")),
    path("api/wallet/", include("wallet.urls")),
    path("api/payments/", include("payments.urls")),
]
