from tests.conftest import TEST_ORIGIN


def test_health_returns_ok_without_person_header(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_cors_preflight_from_allowed_origin_is_accepted(client):
    response = client.options(
        "/api/meetings",
        headers={
            "Origin": TEST_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-person-name",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == TEST_ORIGIN
    allowed_headers = response.headers["access-control-allow-headers"].lower()
    assert "x-person-name" in allowed_headers


def test_cors_preflight_from_unknown_origin_is_not_allowed(client):
    response = client.options(
        "/api/meetings",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"},
    )
    assert "access-control-allow-origin" not in response.headers


def test_unknown_route_uses_error_shape(client):
    response = client.get("/nope")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"
