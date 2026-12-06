import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("WEBSITEPILOT_DB_PATH", str(tmp_path / "test.sqlite3"))
    monkeypatch.setenv("WEBSITEPILOT_ADMIN_TOKEN", "test-token-only")
    monkeypatch.setenv("WEBSITEPILOT_PRIVACY_NOTICE_VERSION", "test-notice-v1")
    monkeypatch.setenv("WEBSITEPILOT_MARKETING_TEXT_VERSION", "test-marketing-v1")
    from backend import app as module
    module.DB_PATH = Path(os.environ["WEBSITEPILOT_DB_PATH"])
    module.ADMIN_TOKEN = os.environ["WEBSITEPILOT_ADMIN_TOKEN"]
    module.PRIVACY_NOTICE_VERSION = os.environ["WEBSITEPILOT_PRIVACY_NOTICE_VERSION"]
    module.MARKETING_TEXT_VERSION = os.environ["WEBSITEPILOT_MARKETING_TEXT_VERSION"]
    module._requests.clear()
    with TestClient(module.app) as c:
        yield c


def payload(**updates):
    data = {
        "full_name": "Max Beispiel", "company": "Muster GmbH",
        "email": "max@example.de", "industry": "Handwerk",
        "message": "Bitte um Rückruf.", "privacy_notice_ack": True,
        "privacy_notice_version": "test-notice-v1", "marketing_opt_in": False,
        "website": "",
    }
    data.update(updates)
    return data


def auth():
    return {"Authorization": "Bearer test-token-only"}


def test_accepts_inquiry_and_records_separate_optional_marketing_flag(client):
    response = client.post("/api/inquiries", json=payload(marketing_opt_in=True, marketing_text_version="test-marketing-v1"))
    assert response.status_code == 201
    records = client.get("/api/admin/inquiries", headers=auth()).json()["items"]
    assert len(records) == 1
    assert records[0]["marketing_opt_in"] == 1
    assert records[0]["marketing_text_version"] == "test-marketing-v1"
    assert records[0]["privacy_notice_ack_at"]


def test_rejects_missing_notice_acknowledgement(client):
    response = client.post("/api/inquiries", json=payload(privacy_notice_ack=False))
    assert response.status_code == 422


def test_rejects_stale_notice_version(client):
    response = client.post("/api/inquiries", json=payload(privacy_notice_version="old"))
    assert response.status_code == 400


def test_admin_routes_require_bearer_token(client):
    assert client.get("/api/admin/inquiries").status_code == 401
    assert client.get("/api/admin/inquiries", headers=auth()).status_code == 200


def test_honeypot_does_not_store_record(client):
    response = client.post("/api/inquiries", json=payload(website="bot-filled"))
    assert response.status_code == 201
    assert client.get("/api/admin/inquiries", headers=auth()).json()["items"] == []


def test_can_update_and_delete_inquiry(client):
    created = client.post("/api/inquiries", json=payload()).json()
    inquiry_id = created["id"]
    updated = client.patch(f"/api/admin/inquiries/{inquiry_id}", json={"status": "In Bearbeitung"}, headers=auth())
    assert updated.status_code == 200
    assert client.get("/api/admin/inquiries", headers=auth()).json()["items"][0]["status"] == "In Bearbeitung"
    deleted = client.delete(f"/api/admin/inquiries/{inquiry_id}", headers=auth())
    assert deleted.status_code == 200
    assert client.get("/api/admin/inquiries", headers=auth()).json()["items"] == []


def test_rejects_invalid_email(client):
    response = client.post("/api/inquiries", json=payload(email="not-an-email"))
    assert response.status_code == 422


def test_rejects_marketing_opt_in_without_version(client):
    response = client.post("/api/inquiries", json=payload(marketing_opt_in=True))
    assert response.status_code == 400


def test_rejects_stale_marketing_text_version(client):
    response = client.post(
        "/api/inquiries",
        json=payload(marketing_opt_in=True, marketing_text_version="old"),
    )
    assert response.status_code == 400


def test_rejects_invalid_admin_status(client):
    created = client.post("/api/inquiries", json=payload()).json()
    response = client.patch(
        f"/api/admin/inquiries/{created['id']}",
        json={"status": "Maybe"},
        headers=auth(),
    )
    assert response.status_code == 422


def test_rejects_invalid_pagination(client):
    assert client.get("/api/admin/inquiries?limit=101", headers=auth()).status_code == 400
    assert client.get("/api/admin/inquiries?offset=-1", headers=auth()).status_code == 400


def test_security_headers_are_present(client):
    response = client.get("/health")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["X-Frame-Options"] == "DENY"
