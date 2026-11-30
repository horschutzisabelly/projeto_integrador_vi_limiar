
"""Leitura de janelas do WESAD para simulação experimental do LIMIAR."""

from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd


CAMINHO_CSV = Path(__file__).resolve().parent / "features_consolidado.csv"

FEATURES = ["EDA_std", "EDA_mean", "ACC_std", "BVP_max"]

COLUNAS_OBRIGATORIAS = [
    "participante",
    "janela",
    "inicio_s",
    "fim_s",
    *FEATURES,
]


@lru_cache(maxsize=1)
def carregar_dados():
    """Carrega e valida o CSV apenas uma vez."""

    if not CAMINHO_CSV.is_file():
        raise FileNotFoundError(
            f"Dataset WESAD nao encontrado: {CAMINHO_CSV}"
        )

    df = pd.read_csv(CAMINHO_CSV)

    faltantes = [
        coluna
        for coluna in COLUNAS_OBRIGATORIAS
        if coluna not in df.columns
    ]

    if faltantes:
        raise ValueError(f"Colunas ausentes: {faltantes}")

    if df.empty:
        raise ValueError("O dataset WESAD esta vazio.")

    if df.duplicated(["participante", "inicio_s"]).any():
        raise ValueError("Existem janelas duplicadas.")

    valores = df[FEATURES].to_numpy(dtype=float)

    if not np.isfinite(valores).all():
        raise ValueError("Existem features invalidas.")

    duracoes = df["fim_s"] - df["inicio_s"]

    if not (duracoes == 30).all():
        raise ValueError("Existem janelas com duracao diferente de 30s.")

    df = df.sort_values(
        ["participante", "inicio_s", "janela"]
    ).reset_index(drop=True)

    return df


def listar_participantes():
    """Retorna os participantes e o numero de janelas."""

    df = carregar_dados()

    resumo = df.groupby("participante").size()

    return [
        {
            "participante": str(participante),
            "total_janelas": int(total),
        }
        for participante, total in resumo.items()
    ]


def obter_janela(participante: str, indice: int):
    """Retorna uma janela da sequencia de um participante."""

    if indice < 0:
        raise ValueError("O indice deve ser maior ou igual a zero.")

    df = carregar_dados()

    dados = df[df["participante"] == participante]

    if dados.empty:
        raise ValueError("Participante nao encontrado.")

    if indice >= len(dados):
        raise IndexError("Fim da simulacao.")

    linha = dados.iloc[indice]

    return {
        "participante": participante,
        "indice": indice,
        "total_janelas": len(dados),
        "janela": int(linha["janela"]),
        "inicio_s": float(linha["inicio_s"]),
        "fim_s": float(linha["fim_s"]),
        "caracteristicas": {
            feature: float(linha[feature])
            for feature in FEATURES
        },
    }
