import json
from pathlib import Path

from django.http import JsonResponse
from django.views.decorators.http import require_GET

DATA_DIR = Path(__file__).resolve().parent / "data"


def read_data(name):
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


def online_plans():
    """The plans sold on the website. Staff can still add the others in the admin."""
    return [
        {key: value for key, value in plan.items() if key != "online"}
        for plan in read_data("plans.json")
        if plan["online"]
    ]


# These read JSON files for now. When models are added, keep the response shape
# the same (see doc/api.md) and the website needs no changes.


@require_GET
def menu(request):
    return JsonResponse(read_data("menu.json"))


@require_GET
def plans(request):
    return JsonResponse(online_plans(), safe=False)
