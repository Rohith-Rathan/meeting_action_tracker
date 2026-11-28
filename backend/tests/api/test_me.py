from tests.conftest import as_person, assert_error


def test_me_returns_cleaned_name_and_key(client):
    response = client.get("/api/me", headers=as_person("  Rahul  "))
    assert response.status_code == 200
    assert response.json() == {"name": "Rahul", "key": "rahul"}


def test_me_collapses_inner_spaces(client):
    response = client.get("/api/me", headers=as_person("Mary   Ann"))
    assert response.json() == {"name": "Mary Ann", "key": "mary ann"}


def test_missing_header_is_rejected(client):
    assert_error(client.get("/api/me"), 400, "INVALID_PERSON_NAME")


def test_blank_name_is_rejected(client):
    assert_error(client.get("/api/me", headers=as_person("   ")), 400, "INVALID_PERSON_NAME")


def test_name_longer_than_50_characters_is_rejected(client):
    error = assert_error(
        client.get("/api/me", headers=as_person("x" * 51)), 400, "INVALID_PERSON_NAME"
    )
    assert "50" in error["message"]


def test_non_ascii_name_round_trips_through_uri_encoding(client):
    response = client.get("/api/me", headers=as_person("Zoë राहुल"))
    assert response.status_code == 200
    assert response.json()["name"] == "Zoë राहुल"
