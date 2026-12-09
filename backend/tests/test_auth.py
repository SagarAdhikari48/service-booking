from tests.conftest import API


def test_register_and_login(client):
    res = client.post(f"{API}/auth/register",
                      json={"email": "New@Test.com", "full_name": "New User", "password": "Secret123"})
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "new@test.com"
    assert body["role"] == "CUSTOMER"
    assert "hashed_password" not in body

    res = client.post(f"{API}/auth/login", json={"email": "new@test.com", "password": "Secret123"})
    assert res.status_code == 200
    tokens = res.json()
    me = client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "new@test.com"


def test_register_duplicate_email(client):
    payload = {"email": "dup@test.com", "full_name": "Dup", "password": "Secret123"}
    assert client.post(f"{API}/auth/register", json=payload).status_code == 201
    res = client.post(f"{API}/auth/register", json=payload)
    assert res.status_code == 409
    assert res.json()["error"]["code"] == "CONFLICT"


def test_register_weak_password(client):
    res = client.post(f"{API}/auth/register",
                      json={"email": "w@test.com", "full_name": "Weak", "password": "password"})
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_login_wrong_password(client, customer_headers):
    res = client.post(f"{API}/auth/login", json={"email": "alice@test.com", "password": "nope12345"})
    assert res.status_code == 401


def test_protected_requires_token(client):
    assert client.get(f"{API}/auth/me").status_code == 401
    assert client.get(f"{API}/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_refresh_token_flow(client, customer_headers):
    tokens = client.post(f"{API}/auth/login", json={"email": "alice@test.com", "password": "Password1"}).json()
    res = client.post(f"{API}/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert res.status_code == 200
    # An access token must not be usable as a refresh token
    res = client.post(f"{API}/auth/refresh", json={"refresh_token": tokens["access_token"]})
    assert res.status_code == 401


def test_customer_cannot_access_admin(client, customer_headers):
    assert client.get(f"{API}/admin/bookings", headers=customer_headers).status_code == 403
    assert client.get(f"{API}/users", headers=customer_headers).status_code == 403


def test_admin_can_list_users(client, admin_headers, customer_headers):
    res = client.get(f"{API}/users", headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["total"] == 2