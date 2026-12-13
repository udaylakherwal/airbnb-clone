from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app


def test_health_and_seeded_listings(client: TestClient) -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.headers.get("X-Content-Type-Options") == "nosniff"
    assert health.headers.get("X-Frame-Options") == "DENY"

    listings_res = client.get("/api/listings?limit=12")
    assert listings_res.status_code == 200
    payload = listings_res.json()
    assert payload["total"] == 18
    assert len(payload["items"]) == 12
    assert payload["total_pages"] == 2


def test_search_and_multi_criteria_filters_and_edge_cases(client: TestClient) -> None:
    # Filter by location + guests
    res = client.get("/api/listings?location=Kyoto&guests=2")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 1
    assert data["items"][0]["city"] == "Kyoto"

    # Filter by category & price range
    res_cat = client.get("/api/listings?category=Beachfront&min_price=500&max_price=700")
    assert res_cat.status_code == 200
    assert res_cat.json()["total"] == 1
    assert res_cat.json()["items"][0]["city"] == "Malibu"

    # Filter by amenities (hot_tub AND fireplace)
    res_amenities = client.get("/api/listings?amenities=hot_tub,fireplace")
    assert res_amenities.status_code == 200
    assert res_amenities.json()["total"] >= 2

    # Sort by price ascending & rating descending
    res_sorted = client.get("/api/listings?sort=price_asc&limit=5")
    prices = [item["price_per_night"] for item in res_sorted.json()["items"]]
    assert prices == sorted(prices)

    res_rated = client.get("/api/listings?sort=rating_desc&limit=5")
    ratings = [item["rating_avg"] for item in res_rated.json()["items"]]
    assert ratings == sorted(ratings, reverse=True)

    # SQL injection attempt safely parameterized
    sqli = client.get("/api/listings?location=' OR 1=1; --")
    assert sqli.status_code == 200
    assert sqli.json()["total"] == 0

    # Nonexistent listing ID returns 404
    assert client.get("/api/listings/999999").status_code == 404


def test_auth_validation_security_and_session_persistence(client: TestClient) -> None:
    # Unauthenticated /me returns 401 while /session returns 200 authenticated=False
    assert client.get("/api/auth/me").status_code == 401
    sess = client.get("/api/auth/session")
    assert sess.status_code == 200
    assert sess.json() == {"authenticated": False, "user": None}

    # Invalid email, weak/whitespace password, missing fields rejected
    assert (
        client.post(
            "/api/auth/register",
            json={"name": "Ab", "email": "not-an-email", "password": "password123"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register",
            json={"name": "Abc", "email": "weak@example.com", "password": "      "},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register",
            json={"name": "Abc", "email": "short@example.com", "password": "123"},
        ).status_code
        == 422
    )

    # Valid registration
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Jordan Taylor",
            "email": "jordan@example.com",
            "password": "securepassword123",
            "is_host": False,
        },
    )
    assert reg.status_code == 201
    assert "password_hash" not in reg.json()["user"]
    assert "password" not in reg.json()["user"]
    assert client.get("/api/auth/me").status_code == 200

    # Duplicate email returns 409
    dup = client.post(
        "/api/auth/register",
        json={
            "name": "Jordan Two",
            "email": "jordan@example.com",
            "password": "securepassword123",
        },
    )
    assert dup.status_code == 409

    # Wrong password & nonexistent account
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "jordan@example.com", "password": "wrongpassword"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "nobody@example.com", "password": "securepassword123"},
        ).status_code
        == 401
    )

    # Expired JWT rejected
    expired_token = jwt.encode(
        {
            "sub": "1",
            "email": "host@airbnb.demo",
            "exp": int((datetime.now(timezone.utc) - timedelta(minutes=5)).timestamp()),
        },
        settings.SECRET_KEY,
        algorithm="HS256",
    )
    assert (
        client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        ).status_code
        == 401
    )


def test_booking_validation_overlap_cancellation_and_idor(client: TestClient) -> None:
    # Unauthenticated booking rejected
    check_in = (date.today() + timedelta(days=40)).isoformat()
    check_out = (date.today() + timedelta(days=44)).isoformat()
    unauth = client.post(
        "/api/bookings",
        json={
            "listing_id": 4,
            "check_in": check_in,
            "check_out": check_out,
            "adults": 2,
            "children": 0,
            "infants": 0,
        },
    )
    assert unauth.status_code == 401

    # Login as guest
    client.post("/api/auth/demo-login", json={"role": "guest"})

    # Past date rejected
    past = client.post(
        "/api/bookings",
        json={
            "listing_id": 4,
            "check_in": (date.today() - timedelta(days=5)).isoformat(),
            "check_out": (date.today() - timedelta(days=2)).isoformat(),
            "adults": 2,
        },
    )
    assert past.status_code == 400

    # Check-out before check-in rejected
    bad_order = client.post(
        "/api/bookings",
        json={
            "listing_id": 4,
            "check_in": check_out,
            "check_out": check_in,
            "adults": 2,
        },
    )
    assert bad_order.status_code == 422

    # Zero guests rejected & above capacity rejected
    zero_guests = client.post(
        "/api/bookings",
        json={"listing_id": 4, "check_in": check_in, "check_out": check_out, "adults": 0},
    )
    assert zero_guests.status_code == 422

    over_cap = client.post(
        "/api/bookings",
        json={"listing_id": 4, "check_in": check_in, "check_out": check_out, "adults": 12},
    )
    assert over_cap.status_code == 400

    # Valid booking
    booking_res = client.post(
        "/api/bookings",
        json={
            "listing_id": 4,
            "check_in": check_in,
            "check_out": check_out,
            "adults": 2,
            "children": 0,
            "infants": 0,
            "payment_method_last4": "4242",
        },
    )
    assert booking_res.status_code == 201
    booking = booking_res.json()
    assert booking["status"] == "confirmed"
    assert booking["nights"] == 4

    # Overlapping booking attempt returns 409 Conflict
    overlap_res = client.post(
        "/api/bookings",
        json={
            "listing_id": 4,
            "check_in": (date.today() + timedelta(days=41)).isoformat(),
            "check_out": (date.today() + timedelta(days=45)).isoformat(),
            "adults": 2,
        },
    )
    assert overlap_res.status_code == 409

    # IDOR check: another user cannot cancel Alex's booking
    client.post(
        "/api/auth/register",
        json={"name": "Other User", "email": "other@example.com", "password": "password123"},
    )
    idor_cancel = client.patch(f"/api/bookings/{booking['id']}/cancel")
    assert idor_cancel.status_code == 403

    # Log back in as Alex and cancel booking
    client.post("/api/auth/demo-login", json={"role": "guest"})
    cancel_res = client.patch(f"/api/bookings/{booking['id']}/cancel")
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    # Host cannot re-confirm an already cancelled booking
    client.post("/api/auth/login", json={"email": "elena@airbnb.demo", "password": "password123"})
    reconfirm = client.patch(
        f"/api/host/bookings/{booking['id']}/status",
        json={"status": "confirmed"},
    )
    assert reconfirm.status_code == 400


def test_concurrent_bookings_prevent_double_booking(client: TestClient) -> None:
    check_in = (date.today() + timedelta(days=60)).isoformat()
    check_out = (date.today() + timedelta(days=63)).isoformat()

    g1_token = client.post("/api/auth/demo-login", json={"role": "guest"}).json()["access_token"]
    g2_token = client.post(
        "/api/auth/login",
        json={"email": "sarah@airbnb.demo", "password": "password123"},
    ).json()["access_token"]

    def attempt_book(token: str) -> int:
        with TestClient(app) as c:
            r = c.post(
                "/api/bookings",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "listing_id": 4,
                    "check_in": check_in,
                    "check_out": check_out,
                    "adults": 2,
                },
            )
            return r.status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(pool.map(attempt_book, [g1_token, g2_token]))

    assert sorted(statuses) == [201, 409]


def test_host_crud_pause_visibility_and_xss_url_guard(client: TestClient) -> None:
    client.post("/api/auth/demo-login", json={"role": "host"})

    # Reject javascript: XSS image URL
    xss_res = client.post(
        "/api/host/listings",
        json={
            "title": "XSS Attempt Listing",
            "description": "Testing URL validation rules against javascript pseudo-protocols.",
            "property_type": "Cabin",
            "category": "Cabins",
            "address": "1 Safe Way",
            "city": "Portland",
            "country": "United States",
            "latitude": 45.5,
            "longitude": -122.6,
            "price_per_night": 200,
            "max_guests": 2,
            "bedrooms": 1,
            "beds": 1,
            "bathrooms": 1.0,
            "images": [{"url": "javascript:alert(1)"}],
        },
    )
    assert xss_res.status_code == 422

    # Valid listing creation
    create_res = client.post(
        "/api/host/listings",
        json={
            "title": "Modern Glass Treehouse Retreat",
            "description": "A serene designer treehouse tucked deep inside redwood groves with panoramic forest views.",
            "property_type": "Cabin",
            "category": "Cabins",
            "address": "77 Cedar Ridge Way",
            "city": "Portland",
            "state": "Oregon",
            "country": "United States",
            "latitude": 45.5152,
            "longitude": -122.6784,
            "price_per_night": 275,
            "cleaning_fee": 45,
            "max_guests": 4,
            "bedrooms": 2,
            "beds": 2,
            "bathrooms": 1.5,
            "amenity_slugs": ["wifi", "kitchen", "hot_tub"],
            "images": [{"url": "/images/listings/aspen-cabin.jpg", "caption": "Main view"}],
        },
    )
    assert create_res.status_code == 201
    listing_id = create_res.json()["id"]

    # Pause listing and confirm guests get 404 while owner still sees it
    pause_res = client.patch(f"/api/host/listings/{listing_id}", json={"is_active": False})
    assert pause_res.status_code == 200
    assert client.get(f"/api/listings/{listing_id}").status_code == 200

    client.post("/api/auth/demo-login", json={"role": "guest"})
    assert client.get(f"/api/listings/{listing_id}").status_code == 404
    assert client.patch(f"/api/host/listings/{listing_id}", json={"price_per_night": 100}).status_code == 403
    assert client.delete(f"/api/host/listings/{listing_id}").status_code == 403

    # Host deletes listing
    client.post("/api/auth/demo-login", json={"role": "host"})
    assert client.delete(f"/api/host/listings/{listing_id}").status_code == 204
    assert client.get(f"/api/listings/{listing_id}").status_code == 404


def test_wishlist_reviews_and_upload_magic_bytes(client: TestClient) -> None:
    # Unauthenticated wishlist returns 401
    assert client.get("/api/wishlists").status_code == 401

    client.post("/api/auth/demo-login", json={"role": "guest"})

    # Toggle wishlist on listing 2
    t1 = client.post("/api/wishlists/2/toggle")
    assert t1.status_code == 200
    assert t1.json()["is_wishlisted"] is True

    # Invalid rating & empty comment rejected
    assert (
        client.post(
            "/api/reviews/listing/4",
            json={"rating": 6, "comment": "Great place overall!"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/reviews/listing/4",
            json={"rating": 5, "comment": ""},
        ).status_code
        == 422
    )

    # Valid review & duplicate rejection
    rev = client.post(
        "/api/reviews/listing/4",
        json={
            "rating": 5,
            "cleanliness": 5,
            "accuracy": 5,
            "communication": 5,
            "location": 5,
            "checkin": 5,
            "value": 5,
            "comment": "Stunning cliffside sunsets and spotless cycladic interiors!",
        },
    )
    assert rev.status_code == 201
    assert client.get("/api/reviews/listing/4").json()["review_count"] == 3
    assert (
        client.post(
            "/api/reviews/listing/4",
            json={"rating": 5, "comment": "Trying to post a second review for the same stay."},
        ).status_code
        == 400
    )

    # Spoofed extension / content-type without PNG magic bytes rejected
    spoof = client.post(
        "/api/uploads",
        files={"file": ("evil.png", b"<script>alert(1)</script>", "image/png")},
    )
    assert spoof.status_code == 400

    # Valid PNG magic bytes accepted
    good = client.post(
        "/api/uploads",
        files={"file": ("photo.png", b"\x89PNG\r\n\x1a\nfakeimagedata", "image/png")},
    )
    assert good.status_code == 201
    assert good.json()["url"].startswith("/uploads/")


def test_auth_rate_limiting_triggers_429(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)
    monkeypatch.setattr(settings, "RATE_LIMIT_PER_MINUTE", 3)

    statuses = [
        client.post(
            "/api/auth/login",
            json={"email": "nobody@example.com", "password": "wrong"},
        ).status_code
        for _ in range(4)
    ]
    assert statuses[:3] == [401, 401, 401]
    assert statuses[3] == 429
