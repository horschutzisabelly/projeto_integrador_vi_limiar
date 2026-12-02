"""API experimental do LIMIAR: executar localmente com uvicorn api_limiar:app.

Necessário apontar LIMIAR_MODEL_PATH para .joblib confiável da equipe.
Nenhum endpoint representa diagnóstico, recomendação de saúde ou alerta clínico.
"""
import os
from functools import lru_cache
from typing import Literal
from pathlib import Path
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from simulacao_wesad import listar_participantes, obter_janela

from limiar_inferencia import (
    AVISO,
    carregar_bundle,
    inferir_features,
    inferir_sensores,
    consolidar_vetor_inferencia,
)
import pandas as pd

app = FastAPI(title='LIMIAR — API experimental WESAD', version='0.1.0')


@lru_cache(maxsize=1)
def get_modelo():
    modelo_padrao = (
        Path(__file__).resolve().parent
        / 'modelos'
        / 'LIMIAR_IsolationForest_V2.joblib'
    )

    caminho_modelo = os.getenv(
        'LIMIAR_MODEL_PATH',
        str(modelo_padrao)
    )

    if not Path(caminho_modelo).is_file():
        raise RuntimeError(
            f'Modelo não encontrado: {caminho_modelo}'
        )

    return carregar_bundle(caminho_modelo)


class FeatureRequest(BaseModel):
    caracteristicas: dict[str, float]

class SensorRequest(BaseModel):
    eda: list[float] = Field(min_length=120, max_length=120)
    acc: list[list[float]] = Field(min_length=960, max_length=960)
    unidades_eda: Literal['WESAD_ORIGINAL']
    unidades_acc: Literal['WESAD_ORIGINAL']

class SensorCompletoRequest(BaseModel):
    eda: list[float] = Field(min_length=120, max_length=120)
    acc: list[list[float]] = Field(min_length=960, max_length=960)
    bvp: list[float] = Field(min_length=1920, max_length=1920)

    unidades_eda: Literal["WESAD_ORIGINAL"]
    unidades_acc: Literal["WESAD_ORIGINAL"]
    unidades_bvp: Literal["WESAD_ORIGINAL"]

@app.get('/health')
def health():
    try:
        b = get_modelo()
        return {'status':'ok', 'algoritmo':b['algoritmo'], 'features':b['features'], 'aviso':AVISO}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc))

@app.post('/v1/predicao/features')
def predicao_features(body: FeatureRequest):
    try:
        row = inferir_features(get_modelo(), pd.DataFrame([body.caracteristicas])).iloc[0]
        return {'score_modelo':float(row['score_modelo']),
                'limiar':float(row['limiar']),
                'indicador_experimental':int(row['indicador_experimental']),
                'interpretacao':str(row['interpretacao']), 'aviso':AVISO}
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post('/v1/predicao/sensores')
def predicao_sensores(body: SensorRequest):
    try:
        return inferir_sensores(get_modelo(), body.eda, body.acc,
                                unidades_eda=body.unidades_eda,
                                unidades_acc=body.unidades_acc)
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/v1/simulacao/participantes")
def participantes_simulacao():
    try:
        return {
            "participantes": listar_participantes(),
            "aviso": AVISO,
        }
    except (FileNotFoundError, ValueError) as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.get("/v1/simulacao/janela/{participante}/{indice}")
def janela_simulacao(participante: str, indice: int):
    try:
        janela = obter_janela(participante, indice)

        dados = pd.DataFrame([janela["caracteristicas"]])

        resultado = inferir_features(
            get_modelo(),
            dados,
        ).iloc[0]

        return {
            "participante": janela["participante"],
            "indice": janela["indice"],
            "total_janelas": janela["total_janelas"],
            "janela": janela["janela"],
            "inicio_s": janela["inicio_s"],
            "fim_s": janela["fim_s"],
            "caracteristicas": janela["caracteristicas"],
            "score_modelo": float(resultado["score_modelo"]),
            "limiar": float(resultado["limiar"]),
            "indicador_experimental": int(
                resultado["indicador_experimental"]
            ),
            "interpretacao": str(resultado["interpretacao"]),
            "aviso": AVISO,
        }

    except IndexError:
        raise HTTPException(
            status_code=404,
            detail="Fim da simulacao para este participante.",
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

@app.post("/v1/predicao/sensores-completos")
def predicao_sensores_completos(body: SensorCompletoRequest):
    try:
        bundle = get_modelo()

        # RF09 e RF10: extração e consolidação.
        consolidado = consolidar_vetor_inferencia(
            eda=body.eda,
            acc=body.acc,
            bvp=body.bvp,
            features_modelo=bundle["features"],
        )

        # Monta o DataFrame na ordem do modelo.
        vetor = consolidado["vetor_inferencia"]
        dados = pd.DataFrame([vetor], columns=bundle["features"])

        # Executa o Isolation Forest V2.
        resultado = inferir_features(bundle, dados).iloc[0]

        return {
            "algoritmo": bundle["algoritmo"],
            "score_modelo": float(resultado["score_modelo"]),
            "limiar": float(resultado["limiar"]),
            "indicador_experimental": int(
                resultado["indicador_experimental"]
            ),
            "interpretacao": str(resultado["interpretacao"]),
            "features_utilizadas": vetor,
            "bpm_estimado": consolidado["bpm_estimado"],
            "aviso": AVISO,
        }

    except (ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        )