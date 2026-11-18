import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.security import orcamento, rate_limit


@pytest.fixture(autouse=True)
def limpar_estado():
    rate_limit._janelas.clear()
    orcamento.zerar()
    yield
    rate_limit._janelas.clear()
    orcamento.zerar()
    app.dependency_overrides.clear()


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
