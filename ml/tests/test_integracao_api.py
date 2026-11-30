
"""Teste HTTP do Isolation Forest V2."""
import math
from pathlib import Path

from fastapi.testclient import TestClient

from api_limiar import app, get_modelo

MODELO = (
    Path(__file__).resolve().parents[1]
    / "modelos/LIMIAR_IsolationForest_V2.joblib"
)

FEATURES = {
    "EDA_std": 0.5,
    "EDA_mean": 2.0,
    "ACC_std": 0.1,
    "BVP_max": 20.0,
}


def test_contrato_http_isolation_forest(monkeypatch):
    assert MODELO.is_file(), "Modelo Isolation Forest V2 ausente."

    monkeypatch.setenv("LIMIAR_MODEL_PATH", str(MODELO))
    get_modelo.cache_clear()

    try:
        with TestClient(app) as client:
            health = client.get("/health")
            assert health.status_code == 200
            assert health.json()["algoritmo"] == "IF_V2"
            assert set(health.json()["features"]) == set(FEATURES)

            resposta = client.post(
                "/v1/predicao/features",
                json={"caracteristicas": FEATURES},
            )
            assert resposta.status_code == 200, resposta.text

            dados = resposta.json()
            assert math.isfinite(dados["score_modelo"])
            assert math.isclose(
                dados["limiar"],
                -0.06258349050782852,
                abs_tol=1e-10,
            )
            assert dados["indicador_experimental"] == int(
                dados["score_modelo"] > dados["limiar"]
            )

            incompleta = client.post(
                "/v1/predicao/features",
                json={"caracteristicas": {"EDA_std": 0.5}},
            )
            assert incompleta.status_code == 422

            # Endpoint antigo só recebe EDA e ACC.
            # O IF V2 exige também BVP_max.
            sensores = client.post(
                "/v1/predicao/sensores",
                json={
                    "eda": [1.1] * 120,
                    "acc": [[64.0, 0.0, 0.0]] * 960,
                    "unidades_eda": "WESAD_ORIGINAL",
                    "unidades_acc": "WESAD_ORIGINAL",
                },
            )
            assert sensores.status_code == 422
    finally:
        get_modelo.cache_clear()
