import pytest

from app.modules.disco.regras import analisar, inferir_tipo


def test_nvme_lento_com_smart_bom_manda_investigar():
    r = analisar("nvme3", {"seq_leitura": 1800, "seq_escrita": 1500, "rnd4k_q1t1": 40}, estado_smart="bom")
    assert r["status"] == "critico"
    assert r["acao"] == "investigar"
    assert r["causas_provaveis"]
    assert r["perguntas_agente"]


def test_smart_ruim_manda_trocar():
    r = analisar("sata", {"seq_leitura": 540}, estado_smart="ruim")
    assert r["acao"] == "trocar"


def test_tudo_ok_sem_acao():
    r = analisar("nvme3", {"seq_leitura": 3400, "seq_escrita": 2300}, estado_smart="bom")
    assert r["status"] == "ok"
    assert r["acao"] == "nenhuma"
    assert r["perguntas_agente"] == []


def test_tipo_desconhecido_infere_sata_e_explica_teto():
    r = analisar("desconhecido", {"seq_leitura": 540})
    assert r["tipo"] == "sata"
    assert r["tipo_inferido"] is True
    assert any("limite da interface SATA" in n for n in r["notas"])


def test_inferencia_por_faixas():
    assert inferir_tipo(150) == "hdd"
    assert inferir_tipo(300) is None
    assert inferir_tipo(550) == "sata"
    assert inferir_tipo(3400) == "nvme3"
    assert inferir_tipo(6800) == "nvme4"
    assert inferir_tipo(None) is None


def test_faixa_ambigua_sem_tipo_levanta_erro():
    with pytest.raises(ValueError):
        analisar("desconhecido", {"seq_leitura": 300})


def test_sem_medicoes_levanta_erro():
    with pytest.raises(ValueError):
        analisar("sata", {})


def test_velocidade_anunciada_substitui_meta_de_leitura():
    r = analisar("nvme3", {"seq_leitura": 3400}, velocidade_anunciada=3500)
    assert r["achados"][0]["meta"] == 3500
