import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert "status" in response.json()
    assert response.json()["status"] == "ok"

def test_status_endpoint():
    response = client.get("/api/v1/status")
    assert response.status_code == 200
    assert "total_chunks" in response.json()
