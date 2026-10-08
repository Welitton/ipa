from app.config import settings


def test_saude(client):
    assert client.get("/api/saude").json() == {"status": "ok"}


def test_analisar_ok(client):
    resp = client.post(
        "/api/disco/analisar",
        json={"tipo": "sata", "medicoes": {"seq_leitura": 540}, "estado_smart": "bom"},
    )
    assert resp.status_code == 200
    assert resp.json()["acao"] == "nenhuma"
    assert resp.headers["cache-control"] == "no-store"
    assert resp.headers["x-content-type-options"] == "nosniff"


def test_rejeita_campo_extra(client):
    resp = client.post("/api/disco/analisar", json={"medicoes": {"seq_leitura": 500}, "admin": True})
    assert resp.status_code == 422


def test_rejeita_valor_negativo_ou_absurdo(client):
    for valor in (-5, 0, 10**9):
        resp = client.post("/api/disco/analisar", json={"medicoes": {"seq_leitura": valor}})
        assert resp.status_code == 422


def test_sem_medicoes_retorna_422(client):
    resp = client.post("/api/disco/analisar", json={"tipo": "sata", "medicoes": {}})
    assert resp.status_code == 422


def test_rate_limit(client, monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_max", 2)
    corpo = {"tipo": "sata", "medicoes": {"seq_leitura": 540}}
    assert client.post("/api/disco/analisar", json=corpo).status_code == 200
    assert client.post("/api/disco/analisar", json=corpo).status_code == 200
    assert client.post("/api/disco/analisar", json=corpo).status_code == 429
