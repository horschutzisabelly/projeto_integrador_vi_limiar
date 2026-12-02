import numpy as np
import pytest

from fastapi.testclient import TestClient

from api_limiar import app
from limiar_inferencia import (
    extrair_features_bvp,
    estimar_bpm_bvp,
    consolidar_vetor_inferencia,
)


FEATURES_MODELO = [
    "EDA_std",
    "EDA_mean",
    "ACC_std",
    "BVP_max",
]


def gerar_sinais():
    tempo_eda = np.arange(120) / 4
    tempo_bvp = np.arange(1920) / 64

    eda = 1.2 + 0.1 * np.sin(
        2 * np.pi * 0.2 * tempo_eda
    )

    acc = np.zeros((960, 3))
    acc[:, 0] = 1.0
    acc[:, 1] = 0.1

    bvp = np.sin(
        2 * np.pi * 1.2 * tempo_bvp
    )

    return eda, acc, bvp


def test_rf09_extracao_bvp():
    bvp = np.ones(1920)

    resultado = extrair_features_bvp(bvp)

    assert resultado["BVP_mean"] == 1.0
    assert resultado["BVP_std"] == 0.0
    assert resultado["BVP_min"] == 1.0
    assert resultado["BVP_max"] == 1.0


def test_rf09_estimativa_bpm():
    _, _, bvp = gerar_sinais()

    bpm = estimar_bpm_bvp(bvp)

    assert bpm is not None
    assert abs(bpm - 72) < 2


def test_rf09_sinal_constante():
    bpm = estimar_bpm_bvp(np.ones(1920))

    assert bpm is None


def test_rf09_rejeita_bvp_invalido():
    with pytest.raises(ValueError):
        extrair_features_bvp([1.0, 2.0, 3.0])

    bvp = np.ones(1920)
    bvp[10] = np.nan

    with pytest.raises(ValueError):
        extrair_features_bvp(bvp)


def test_rf10_consolidacao():
    eda, acc, bvp = gerar_sinais()

    resultado = consolidar_vetor_inferencia(
        eda, acc, bvp, FEATURES_MODELO
    )

    vetor = resultado["vetor_inferencia"]

    assert list(vetor) == FEATURES_MODELO
    assert len(vetor) == 4
    assert all(np.isfinite(v) for v in vetor.values())
    assert abs(resultado["bpm_estimado"] - 72) < 2


def test_rf10_rejeita_feature_ausente():
    eda, acc, bvp = gerar_sinais()

    with pytest.raises(ValueError):
        consolidar_vetor_inferencia(
            eda,
            acc,
            bvp,
            ["EDA_std", "FEATURE_INEXISTENTE"],
        )


def test_rf09_rf10_endpoint_completo():
    eda, acc, bvp = gerar_sinais()

    cliente = TestClient(app)

    resposta = cliente.post(
        "/v1/predicao/sensores-completos",
        json={
            "eda": eda.tolist(),
            "acc": acc.tolist(),
            "bvp": bvp.tolist(),
            "unidades_eda": "WESAD_ORIGINAL",
            "unidades_acc": "WESAD_ORIGINAL",
            "unidades_bvp": "WESAD_ORIGINAL",
        },
    )

    assert resposta.status_code == 200

    dados = resposta.json()

    assert dados["algoritmo"] == "IF_V2"
    assert list(dados["features_utilizadas"]) == FEATURES_MODELO
    assert dados["indicador_experimental"] in [0, 1]
    assert abs(dados["bpm_estimado"] - 72) < 2


def test_endpoint_rejeita_bvp_incompleto():
    eda, acc, _ = gerar_sinais()

    cliente = TestClient(app)

    resposta = cliente.post(
        "/v1/predicao/sensores-completos",
        json={
            "eda": eda.tolist(),
            "acc": acc.tolist(),
            "bvp": [1.0, 2.0],
            "unidades_eda": "WESAD_ORIGINAL",
            "unidades_acc": "WESAD_ORIGINAL",
            "unidades_bvp": "WESAD_ORIGINAL",
        },
    )

    assert resposta.status_code == 422