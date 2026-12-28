from django.urls import path

from . import views

urlpatterns = [
    path("customers/<str:token>/", views.customer),
    path("staff/login/", views.login),
    path("staff/scan/", views.scan),
    path("staff/find/", views.find),
    path("staff/charge/", views.charge),
]
