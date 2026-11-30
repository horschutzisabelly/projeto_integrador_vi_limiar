# LIMIAR — Inteligência Artificial (protótipo experimental)

Este diretório acrescenta ao app Expo/React Native a **parte de pesquisa e inferência** em Python, sem modificar o aplicativo atual. O modelo foi estudado no WESAD para diferenciar **baseline** e **stress experimental**. **Não detecta sobrecarga sensorial autista de maneira validada e não deve gerar alertas clínicos.**

## Conteúdo

- `treinar_limiar_final.py` — treinamento e validação por participante (LOPO), incluindo seleção de atributos e limiar interno.
- `notebooks/` — Notebooks 8 e 9 para demonstração e reprodução no Google Colab.
- `limiar_inferencia.py` e `api_limiar.py` — inferência experimental e API FastAPI local.
- `modelos/` — modelo principal `LIMIAR_IsolationForest_V2.joblib`, treinado com dados experimentais do WESAD.
- `resultados/` — tabelas agregadas, relatório, configuração de execução e gráficos.
- `tests/` — testes de consistência técnica, sem dados individuais.

## Execução local (Python)

No terminal, dentro da pasta `ml/`:

```bash
python -m pip install -r requirements.txt
python -m pytest -q
```


### Iniciar a API com Isolation Forest V2

Com o ambiente virtual ativado, dentro da pasta `ml/`, execute:

```bash
python -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

A API carrega automaticamente o modelo principal:

`modelos/LIMIAR_IsolationForest_V2.joblib`

Não é necessário configurar a variável `LIMIAR_MODEL_PATH`.

Para verificar o funcionamento, abra:

http://127.0.0.1:8000/health

O resultado deverá apresentar:

- **Algoritmo:** IF_V2
- **Features:** EDA_std, EDA_mean, ACC_std e BVP_max
- **Limiar:** -0.06258349050782852

O Isolation Forest calcula uma pontuação de anomalia, que não representa uma probabilidade percentual.

A API disponibiliza os endpoints:

- `GET /health` — verifica a conexão e o modelo carregado.
- `POST /v1/predicao/features` — executa inferências utilizando as quatro características.
- `POST /v1/predicao/sensores` — endpoint experimental que ainda precisa receber BVP para funcionar com o Isolation Forest V2.

**Atenção:** a API não possui segurança de produção e não deve ser exposta à internet. Os resultados são experimentais, baseados no WESAD, e não representam diagnóstico ou identificação clínica de sobrecarga sensorial.

Os arquivos `joblib` devem ser carregados somente de fontes confiáveis.


### Reproduzir o treinamento

O CSV `features_consolidado.csv` deve ser obtido no Drive autorizado do projeto e **não faz parte deste repositório público**. Coloque-o na pasta `ml/` somente no seu computador (está ignorado pelo Git) e execute:

```bash
python treinar_limiar_final.py --csv features_consolidado.csv --saida resultados_privados
```

O treinamento completo já foi executado em 20/11/2026; reproduzir é opcional. Os modelos finais foram ajustados com todos os participantes. **Não avalie generalização executando métricas no mesmo CSV de treino**: para isso, consulte as avaliações externas separadas por participante em `resultados/`.

Os resultados apresentados a seguir pertencem aos experimentos comparativos
com Random Forest e Regressão Logística.

O modelo principal utilizado atualmente na inferência do aplicativo é
o Isolation Forest V2. Os modelos comparativos não são carregados
pela aplicação, mas seus resultados foram preservados como evidências
da pesquisa.

## Resultados publicados (exploratórios)

| Modelo | Recall médio | F1 médio | FPR de baseline médio |
|---|---:|---:|---:|
| Random Forest | 0,404 | 0,499 | 0,080 |
| Regressão Logística | 0,553 | 0,607 | 0,133 |

A política simulada de 3 janelas consecutivas e 300 s de espera gerou cerca de 1,10 e 2,20 falsos alertas por hora de baseline (Random Forest e Regressão Logística, respectivamente). O período avaliado é curto e os números não são validação de alertas clínicos.

## Limites e origem do WESAD

O dataset WESAD possui dados fisiológicos de 15 participantes em condições de laboratório. Os dados brutos, as *features* por indivíduo e as predições por janela estão armazenados no Drive privado da equipe e deliberadamente não foram adicionados ao repositório público. Para uso e atribuição, consulte os [termos oficiais do WESAD](https://www.eti.uni-siegen.de/ubicomp/home/datasets/icmi18/index.html.en).

Referência: Schmidt et al. (2018), *Introducing WESAD, a Multimodal Dataset for Wearable Stress and Affect Detection*, ICMI '18. DOI: 10.1145/3242969.3242985.

**Próximos passos:** implementar a simulação contínua das janelas do WESAD
utilizando o Isolation Forest V2, integrar os resultados ao aplicativo
e desenvolver uma política experimental de alertas automáticos.
Posteriormente, realizar novas avaliações e revisão ética antes de
qualquer teste com usuários reais.
