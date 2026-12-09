import pytest

from app.models import BookingStatus
from app.services.booking_rules import can_transition
from tests.conftest import API, future


def book(client, headers, service_id, when=None):
    return client.post(f"{API}/bookings", headers=headers, json={
        "service_id": service_id, "scheduled_at": when or future(),
        "contact_phone": "+977 9800000000", "notes": "Gate code 1234",
    })


# ---- State machine unit tests -------------------------------------------------

@pytest.mark.parametrize("current,new,ok", [
    (BookingStatus.PENDING, BookingStatus.CONFIRMED, True),
    (BookingStatus.PENDING, BookingStatus.CANCELLED, True),
    (BookingStatus.PENDING, BookingStatus.COMPLETED, False),
    (BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS, True),
    (BookingStatus.CONFIRMED, BookingStatus.CANCELLED, True),
    (BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED, True),
    (BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED, False),
    (BookingStatus.COMPLETED, BookingStatus.PENDING, False),
    (BookingStatus.CANCELLED, BookingStatus.CONFIRMED, False),
])
def test_transition_rules(current, new, ok):
    assert can_transition(current, new) is ok


# ---- API tests ----------------------------------------------------------------

def test_create_and_list_booking(client, customer_headers, service):
    res = book(client, customer_headers, service.id)
    assert res.status_code == 201, res.text
    b = res.json()
    assert b["status"] == "PENDING"
    assert b["price_at_booking"] == "2500.00"
    assert b["service"]["name"] == "AC Servicing"
    assert b["allowed_next_statuses"] == ["CONFIRMED", "CANCELLED"]

    res = client.get(f"{API}/bookings", headers=customer_headers).json()
    assert res["total"] == 1


def test_cannot_book_in_past(client, customer_headers, service):
    res = book(client, customer_headers, service.id, when=future(-2))
    assert res.status_code == 400


def test_requires_timezone(client, customer_headers, service):
    res = book(client, customer_headers, service.id, when="2030-01-01T10:00:00")
    assert res.status_code == 422


def test_double_booking_prevented(client, customer_headers, other_customer_headers, service):
    assert book(client, customer_headers, service.id, when=future(48)).status_code == 201
    # Same slot -> conflict
    assert book(client, other_customer_headers, service.id, when=future(48)).status_code == 409
    # Overlapping (service is 60 min, existing starts at +48h; +48h30m overlaps)
    from datetime import datetime, timedelta
    overlap = (datetime.fromisoformat(future(48)) + timedelta(minutes=30)).isoformat()
    assert book(client, other_customer_headers, service.id, when=overlap).status_code == 409
    # Adjacent slot is fine
    assert book(client, other_customer_headers, service.id, when=future(49)).status_code == 201


def test_cancelled_slot_can_be_rebooked(client, customer_headers, other_customer_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    client.post(f"{API}/bookings/{bid}/cancel", headers=customer_headers)
    assert book(client, other_customer_headers, service.id).status_code == 201


def test_admin_cannot_create_booking(client, admin_headers, service):
    assert book(client, admin_headers, service.id).status_code == 403


def test_customer_cannot_see_others_booking(client, customer_headers, other_customer_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    assert client.get(f"{API}/bookings/{bid}", headers=other_customer_headers).status_code == 404
    assert client.post(f"{API}/bookings/{bid}/cancel", headers=other_customer_headers).status_code == 404
    assert client.get(f"{API}/bookings", headers=other_customer_headers).json()["total"] == 0


def test_cancel_rules(client, customer_headers, admin_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    res = client.post(f"{API}/bookings/{bid}/cancel", headers=customer_headers)
    assert res.status_code == 200 and res.json()["status"] == "CANCELLED"
    assert res.json()["cancelled_at"] is not None
    # Cancelling twice is invalid
    res = client.post(f"{API}/bookings/{bid}/cancel", headers=customer_headers)
    assert res.status_code == 422


def test_customer_cannot_cancel_in_progress(client, customer_headers, admin_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    for s in ("CONFIRMED", "IN_PROGRESS"):
        client.patch(f"{API}/admin/bookings/{bid}/status", json={"status": s}, headers=admin_headers)
    assert client.post(f"{API}/bookings/{bid}/cancel", headers=customer_headers).status_code == 422


def test_admin_status_lifecycle(client, customer_headers, admin_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    url = f"{API}/admin/bookings/{bid}/status"

    res = client.patch(url, json={"status": "COMPLETED"}, headers=admin_headers)
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"

    for s in ("CONFIRMED", "IN_PROGRESS", "COMPLETED"):
        res = client.patch(url, json={"status": s}, headers=admin_headers)
        assert res.status_code == 200 and res.json()["status"] == s

    # Terminal: cannot reopen
    assert client.patch(url, json={"status": "PENDING"}, headers=admin_headers).status_code == 422


def test_customer_cannot_update_status(client, customer_headers, service):
    bid = book(client, customer_headers, service.id).json()["id"]
    res = client.patch(f"{API}/admin/bookings/{bid}/status", json={"status": "CONFIRMED"}, headers=customer_headers)
    assert res.status_code == 403


def test_admin_filters(client, customer_headers, admin_headers, service):
    b1 = book(client, customer_headers, service.id, when=future(24)).json()["id"]
    book(client, customer_headers, service.id, when=future(24 * 5))
    client.patch(f"{API}/admin/bookings/{b1}/status", json={"status": "CONFIRMED"}, headers=admin_headers)

    res = client.get(f"{API}/admin/bookings", params={"status_filter": "CONFIRMED"}, headers=admin_headers).json()
    assert res["total"] == 1 and res["items"][0]["id"] == b1

    from datetime import datetime, timedelta, timezone
    day = (datetime.now(timezone.utc) + timedelta(days=5)).date().isoformat()
    res = client.get(f"{API}/admin/bookings", params={"date_from": day, "date_to": day}, headers=admin_headers).json()
    assert res["total"] == 1

    stats = client.get(f"{API}/admin/stats", headers=admin_headers).json()
    assert stats["total_bookings"] == 2
    assert stats["bookings_by_status"]["CONFIRMED"] == 1