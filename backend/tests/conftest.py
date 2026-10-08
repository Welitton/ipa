import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.security import rate_limit


@pytest.fixture(autouse=True)
def limpar_rate_limit():
    rate_limit._janelas.clear()
    yield
    rate_limit._janelas.clear()


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
