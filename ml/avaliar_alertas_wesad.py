
"""Avaliação exploratória dos alertas do LIMIAR com WESAD."""

from pathlib import Path

import pandas as pd

from limiar_inferencia import carregar_bundle, inferir_features
from simulacao_wesad import carregar_dados

BASE = Path(__file__).resolve().parent
MODELO = BASE / "modelos/LIMIAR_IsolationForest_V2.joblib"
SAIDA = BASE / "resultados_simulacao"

JANELAS_MINIMAS = 3
COOLDOWN_S = 300
PASSO_S = 15

NOMES = {
    0: "Indefinido/transicao",
    1: "Baseline",
    2: "Stress",
    3: "Diversao",
    4: "Meditacao",
    5: "Auxiliar",
    6: "Auxiliar",
    7: "Auxiliar",
}


def avaliar_participante(df):
    consecutivas = 0
    ultimo_inicio = None
    ultimo_alerta = None
    resultados = []

    for _, linha in df.iterrows():
        inicio = float(linha["inicio_s"])
        indice = int(linha["janela"])
        anomalia = int(linha["indicador_experimental"])

        contigua = (
            ultimo_inicio is not None
            and abs(inicio - ultimo_inicio - PASSO_S) < 0.001
        )

        if anomalia == 0:
            consecutivas = 0
        elif contigua:
            consecutivas += 1
        else:
            consecutivas = 1

        cooldown_ok = (
            ultimo_alerta is None
            or inicio - ultimo_alerta >= COOLDOWN_S
        )

        alerta = int(
            consecutivas >= JANELAS_MINIMAS and cooldown_ok
        )

        if alerta:
            ultimo_alerta = inicio

        resultados.append({
            "participante": str(linha["participante"]),
            "janela": indice,
            "inicio_s": inicio,
            "label": int(linha["label"]),
            "predominancia": float(linha["predominancia"]),
            "score_modelo": float(linha["score_modelo"]),
            "indicador_experimental": anomalia,
            "consecutivas": consecutivas,
            "alerta": alerta,
        })

        ultimo_inicio = inicio

    return resultados


def main():
    df = carregar_dados().copy()
    modelo = carregar_bundle(MODELO)

    if modelo["algoritmo"] != "IF_V2":
        raise RuntimeError("Modelo esperado: IF_V2")

    previsoes = inferir_features(modelo, df)

    df["score_modelo"] = previsoes["score_modelo"].to_numpy()
    df["indicador_experimental"] = (
        previsoes["indicador_experimental"].to_numpy()
    )

    registros = []

    for _, participante in df.groupby("participante", sort=False):
        participante = participante.sort_values(
            ["inicio_s", "janela"]
        )
        registros.extend(avaliar_participante(participante))

    resultado = pd.DataFrame(registros)
    alertas = resultado[resultado["alerta"] == 1].copy()

    resultado["condicao"] = resultado["label"].map(NOMES)
    alertas["condicao"] = alertas["label"].map(NOMES)

    resumo = resultado.groupby(
        ["label", "condicao"], as_index=False
    ).agg(
        janelas=("janela", "size"),
        anomalias=("indicador_experimental", "sum"),
        alertas=("alerta", "sum"),
    )

    resumo["taxa_anomalias_pct"] = (
        100 * resumo["anomalias"] / resumo["janelas"]
    ).round(2)

    SAIDA.mkdir(parents=True, exist_ok=True)

    resultado.to_csv(
        SAIDA / "predicoes_e_alertas.csv", index=False
    )
    alertas.to_csv(
        SAIDA / "alertas_gerados.csv", index=False
    )
    resumo.to_csv(
        SAIDA / "resumo_por_condicao.csv", index=False
    )

    print("\nMODELO:", modelo["algoritmo"])
    print("JANELAS:", len(resultado))
    print("ANOMALIAS:", int(resultado["indicador_experimental"].sum()))
    print("ALERTAS:", len(alertas))

    print("\nRESUMO POR CONDICAO:")
    print(resumo.to_string(index=False))

    print("\nALERTAS POR PARTICIPANTE:")
    print(
        alertas.groupby("participante")
        .size()
        .reindex(sorted(df["participante"].unique()), fill_value=0)
        .to_string()
    )

    print("\nArquivos salvos em:", SAIDA)


if __name__ == "__main__":
    main()
