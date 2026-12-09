from tests.conftest import API, future

NEW = {"name": "Plumbing", "description": "Fix leaks", "category": "Home",
       "price": "999.50", "duration_minutes": 45}


def test_admin_crud_service(client, admin_headers):
    res = client.post(f"{API}/services", json=NEW, headers=admin_headers)
    assert res.status_code == 201
    sid = res.json()["id"]

    res = client.patch(f"{API}/services/{sid}", json={"price": "1200"}, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["price"] == "1200.00"
    assert res.json()["name"] == "Plumbing"  # untouched field kept

    res = client.delete(f"{API}/services/{sid}", headers=admin_headers)
    assert res.json()["message"] == "Service deleted"
    assert client.get(f"{API}/services/{sid}").status_code == 404


def test_customer_cannot_create_service(client, customer_headers):
    assert client.post(f"{API}/services", json=NEW, headers=customer_headers).status_code == 403


def test_invalid_service_payload(client, admin_headers):
    res = client.post(f"{API}/services", json={**NEW, "price": "-5"}, headers=admin_headers)
    assert res.status_code == 422


def test_list_search_filter_sort_paginate(client, admin_headers):
    for name, cat, price in [("Deep Clean", "Cleaning", 50), ("Sofa Clean", "Cleaning", 20),
                             ("AC Repair", "Appliance", 80)]:
        client.post(f"{API}/services", json={**NEW, "name": name, "category": cat, "price": price},
                    headers=admin_headers)

    res = client.get(f"{API}/services", params={"q": "clean", "sort_by": "price", "order": "asc"}).json()
    assert [s["name"] for s in res["items"]] == ["Sofa Clean", "Deep Clean"]

    res = client.get(f"{API}/services", params={"category": "appliance"}).json()
    assert res["total"] == 1

    res = client.get(f"{API}/services", params={"min_price": 30, "max_price": 60}).json()
    assert [s["name"] for s in res["items"]] == ["Deep Clean"]

    res = client.get(f"{API}/services", params={"page": 2, "size": 2}).json()
    assert res["total"] == 3 and res["pages"] == 2 and len(res["items"]) == 1


def test_inactive_hidden_from_public(client, admin_headers, service):
    client.patch(f"{API}/services/{service.id}", json={"is_active": False}, headers=admin_headers)
    assert client.get(f"{API}/services").json()["total"] == 0
    assert client.get(f"{API}/services/{service.id}").status_code == 404
    # Admin can still see it
    res = client.get(f"{API}/services", params={"include_inactive": True}, headers=admin_headers)
    assert res.json()["total"] == 1


def test_delete_booked_service_deactivates(client, admin_headers, customer_headers, service):
    client.post(f"{API}/bookings", headers=customer_headers,
                json={"service_id": service.id, "scheduled_at": future(), "contact_phone": "9800000000"})
    res = client.delete(f"{API}/services/{service.id}", headers=admin_headers)
    assert res.json()["message"] == "Service deactivated"