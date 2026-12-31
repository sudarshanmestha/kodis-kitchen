from django.urls import path

from . import views

urlpatterns = [
    path("customers/<str:token>/", views.customer),
    path("account/", views.account),
    path("account/code/", views.account_code),
    path("account/login/", views.customer_login),
    path("staff/login/", views.login),
    path("staff/scan/", views.scan),
    path("staff/find/", views.find),
    path("staff/charge/", views.charge),
    path("staff/cancel/", views.cancel),
    path("staff/customer/", views.save_customer),
    path("staff/pin/", views.pin),
    path("staff/birthdays/", views.birthdays),
    path("staff/wished/", views.wished),
]
