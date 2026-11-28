"""The generated OpenAPI document must match contracts/rest-api.md (Principle V)."""

EXPECTED_OPERATIONS = {
    ("get", "/health"),
    ("get", "/api/me"),
    ("get", "/api/meetings"),
    ("post", "/api/meetings"),
    ("get", "/api/meetings/{meeting_id}"),
    ("post", "/api/meetings/{meeting_id}/tasks"),
    ("patch", "/api/tasks/{task_id}"),
    ("delete", "/api/tasks/{task_id}"),
    ("put", "/api/tasks/{task_id}/status"),
    ("get", "/api/me/tasks"),
}

EXPECTED_ERROR_CODES = {
    ("get", "/api/me"): {"400"},
    ("get", "/api/meetings"): {"400", "422"},
    ("post", "/api/meetings"): {"400", "422"},
    ("get", "/api/meetings/{meeting_id}"): {"400", "404"},
    ("post", "/api/meetings/{meeting_id}/tasks"): {"400", "403", "404", "422"},
    ("patch", "/api/tasks/{task_id}"): {"400", "403", "404", "422"},
    ("delete", "/api/tasks/{task_id}"): {"400", "403", "404"},
    ("put", "/api/tasks/{task_id}/status"): {"400", "403", "404", "422"},
    ("get", "/api/me/tasks"): {"400"},
}

SUCCESS_CODES = {
    ("post", "/api/meetings"): "201",
    ("post", "/api/meetings/{meeting_id}/tasks"): "201",
    ("delete", "/api/tasks/{task_id}"): "204",
}


def operations(spec):
    return {
        (method, path)
        for path, item in spec["paths"].items()
        for method in item
        if method in {"get", "post", "put", "patch", "delete"}
    }


def test_exactly_the_contracted_operations_exist(client):
    spec = client.get("/openapi.json").json()
    assert operations(spec) == EXPECTED_OPERATIONS


def test_every_api_operation_documents_its_error_responses(client):
    spec = client.get("/openapi.json").json()
    for (method, path), codes in EXPECTED_ERROR_CODES.items():
        documented = set(spec["paths"][path][method]["responses"])
        assert codes <= documented, (method, path, documented)
        for code in codes:
            schema = spec["paths"][path][method]["responses"][code]["content"]["application/json"]
            assert schema["schema"]["$ref"].endswith("/ErrorResponse"), (method, path, code)


def test_success_status_codes_match_contract(client):
    spec = client.get("/openapi.json").json()
    for (method, path), code in SUCCESS_CODES.items():
        assert code in spec["paths"][path][method]["responses"], (method, path)


def test_task_status_enum_is_the_three_codes(client):
    schemas = client.get("/openapi.json").json()["components"]["schemas"]
    assert schemas["TaskStatus"]["enum"] == ["todo", "in_progress", "completed"]
