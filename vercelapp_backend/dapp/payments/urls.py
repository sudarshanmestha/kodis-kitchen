from django.urls import path

from . import views

urlpatterns = [
    path("check/", views.check_number),
    path("order/", views.create_order),
    path("verify/", views.verify),
    path("webhook/", views.webhook),
]
