from django.test import SimpleTestCase


class ApiTests(SimpleTestCase):
    def test_menu(self):
        response = self.client.get("/api/menu/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(set(data), {"dietJuices", "groups"})
        for group in data["groups"]:
            for column in group["columns"]:
                for card in column:
                    self.assertIn(card["tone"], {"green", "blue", "white", "yellow", "orange"})
                    for item in card["items"]:
                        self.assertIn(item["kind"], {"veg", "non-veg", ""}, item["name"])
                        self.assertTrue(item["prices"] or item["priceText"], item["name"])

    def test_plans(self):
        response = self.client.get("/api/plans/")
        self.assertEqual(response.status_code, 200)
        for plan in response.json():
            self.assertEqual(
                set(plan), {"id", "name", "duration", "price", "coupon", "featured"}
            )

    def test_read_only(self):
        self.assertEqual(self.client.post("/api/menu/").status_code, 405)
