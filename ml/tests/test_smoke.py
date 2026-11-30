
"""Testes locais do Isolation Forest V2."""
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from limiar_inferencia import (
    carregar_bundle,
    inferir_features,
    inferir_sensores,
    marcar_sequencias,
)

BASE = Path(__file__).resolve().parents[1]
MODELO = BASE / "modelos/LIMIAR_IsolationForest_V2.joblib"

FEATURES = {
    "EDA_std": 0.5,
    "EDA_mean": 2.0,
    "ACC_std": 0.1,
    "BVP_max": 20.0,
}


def test_carregamento_modelo():
    bundle = carregar_bundle(MODELO)
    assert bundle["algoritmo"] == "IF_V2"
    assert bundle["features"] == list(FEATURES)
    assert bundle["limiar"] == pytest.approx(-0.06258349050782852)


def test_inferencia_features():
    bundle = carregar_bundle(MODELO)
    resultado = inferir_features(
        bundle,
        pd.DataFrame([FEATURES]),
    )
    assert len(resultado) == 1

    score = float(resultado["score_modelo"].iloc[0])
    limiar = float(resultado["limiar"].iloc[0])
    indicador = int(resultado["indicador_experimental"].iloc[0])

    assert np.isfinite(score)
    assert indicador == int(score > limiar)


def test_sensores_sem_bvp():
    bundle = carregar_bundle(MODELO)
    eda = np.linspace(1, 2, 120)
    acc = np.tile([0.0, 0.0, 64.0], (960, 1))

    with pytest.raises(ValueError, match="BVP"):
        inferir_sensores(bundle, eda, acc)


def test_sequencia_temporal():
    dados = pd.DataFrame({
        "participante": ["S2"] * 4,
        "inicio_s": [0, 15, 30, 90],
        "indicador_experimental": [1, 1, 1, 1],
    })

    resultado = marcar_sequencias(dados)
    assert resultado["janelas_consecutivas"].tolist() == [
        1, 2, 3, 1
    ]
