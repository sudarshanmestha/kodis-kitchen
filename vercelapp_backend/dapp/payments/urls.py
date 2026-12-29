from django.urls import path

from . import views

urlpatterns = [
    path("order/", views.create_order),
    path("verify/", views.verify),
    path("webhook/", views.webhook),
]
