# LIMIAR

Aplicativo acadêmico desenvolvido no Projeto Integrador VI para estudar a análise de sinais fisiológicos e investigar, futuramente, sua possível aplicação no contexto de sobrecarga sensorial em pessoas com Transtorno do Espectro Autista (TEA).

O projeto combina **React Native/Expo** no aplicativo e **Python/FastAPI/scikit-learn** na inteligência artificial, com dados do dataset **WESAD**.

**Estado atual:** o modelo principal integrado é o **Isolation Forest V2**. A integração já foi testada em um iPhone com Expo Go, utilizando exemplos artificiais de características fisiológicas.

> **Importante:** o LIMIAR é um protótipo experimental. O WESAD contém condições de referência (*baseline*) e estresse induzido em laboratório. O modelo **não foi validado** para diagnosticar ou identificar sobrecarga sensorial em pessoas com TEA, e os resultados **não constituem alertas clínicos**.

## Objetivo

Permitir a visualização e análise experimental de sinais fisiológicos, exibir os resultados da IA e, futuramente, estudar a simulação contínua dos dados, o histórico persistente e os alertas experimentais. A integração com sensores vestíveis reais não faz parte da etapa atual.

## Tecnologias

- **Aplicativo:** React Native, Expo e TypeScript.
- **API e IA:** Python, FastAPI, Uvicorn, scikit-learn, pandas, NumPy e joblib.
- **Desenvolvimento:** Google Colab, VS Code, Git/GitHub e Expo Go.

O SQLite é uma possibilidade de armazenamento local, mas sua integração ainda não foi concluída.

## Inteligência artificial

O desenvolvimento incluiu experimentos com **Isolation Forest**, **Random Forest** e **Regressão Logística**, incluindo avaliações com separação de participantes (*Leave-One-Participant-Out*, LOPO) e ajustes de características e limiares.

### Modelo principal: Isolation Forest V2

O arquivo utilizado na execução principal é:

`ml/modelos/LIMIAR_IsolationForest_V2.joblib`

O modelo usa estas quatro características, na ordem esperada pelo pipeline:

| Característica | Significado |
|---|---|
| `EDA_std` | Desvio-padrão da atividade eletrodérmica |
| `EDA_mean` | Média da atividade eletrodérmica |
| `ACC_std` | Desvio-padrão da aceleração |
| `BVP_max` | Valor máximo do sinal de volume sanguíneo pulsátil |

O limiar experimental é **`-0.06258349050782852`**. A saída `score_modelo` é uma **pontuação de anomalia**, que pode ser negativa ou positiva: **não é porcentagem nem probabilidade clínica**. Na regra de inferência atual, `score_modelo > limiar` produz `indicador_experimental = 1`.

### Modelos comparativos e resultados históricos

Random Forest e Regressão Logística foram usados como **comparadores experimentais**, e não são mais carregados como modelos principais do aplicativo. Os arquivos `.joblib` comparativos foram retirados da pasta de execução; os notebooks e relatórios permanecem disponíveis como evidências acadêmicas.

| Modelo comparativo | Recall médio | F1 médio | Taxa média de falsos positivos em baseline |
|---|---:|---:|---:|
| Random Forest | 40,4% | 49,9% | 8,0% |
| Regressão Logística | 55,3% | 60,7% | 13,3% |

Essas métricas pertencem **aos experimentos comparativos**, não devem ser apresentadas como métricas do Isolation Forest V2. Em uma avaliação histórica, a regra simulada de três janelas consecutivas e 300 segundos de espera produziu aproximadamente 1,10 e 2,20 falsos alertas por hora de baseline para Random Forest e Regressão Logística, respectivamente. Esses números não comprovam segurança clínica.

Para as métricas próprias do Isolation Forest V2, consulte os experimentos/notebooks correspondentes; não substitua seus resultados pelos números desta tabela.

## Integração com o aplicativo

1. O aplicativo React Native envia um conjunto de características artificiais à FastAPI.
2. A API valida os dados e os encaminha ao Isolation Forest V2.
3. O modelo calcula a pontuação de anomalia e a compara com o limiar experimental.
4. A API devolve o `score_modelo`, o `limiar` e o `indicador_experimental`.
5. O aplicativo apresenta os resultados e os registra no histórico **da sessão**.

### Funcionalidades disponíveis

- Tela de análise experimental com IA e verificação de conexão com a API.
- Exemplos artificiais **A (referência)** e **B (variação)**, com as quatro características exigidas pelo modelo.
- Exibição do score e limiar como **números**, sem símbolo de `%`.
- Histórico de análises durante a sessão e tratamento de erros de conexão.
- **Exemplo C (sinais sintéticos EDA/ACC) desabilitado**, pois não fornece `BVP_max` e, portanto, não é compatível com o modelo principal atual.

As análises reais da IA devem ser diferenciadas dos alertas fictícios já presentes em outras telas do protótipo.

## Estrutura relevante do projeto

```text
projeto_integrador_vi_limiar/
├── assets/
├── docs/
│   └── INTEGRACAO_IA.md
├── ml/
│   ├── api_limiar.py
│   ├── limiar_inferencia.py
│   ├── modelos/
│   │   └── LIMIAR_IsolationForest_V2.joblib
│   ├── notebooks/
│   ├── resultados/
│   ├── tests/
│   ├── treinar_limiar_final.py
│   ├── README.md
│   └── requirements.txt
├── src/
│   ├── fixtures/
│   ├── screens/
│   ├── services/
│   └── ...
├── .env.example
├── App.tsx
├── package.json
└── README.md
```

## Como executar

### 1. Preparar o aplicativo

Requisitos: Git, Node.js/npm, Python, um editor de código e Expo Go compatível. Para testar no celular, ele e o computador devem estar na **mesma rede Wi-Fi**.

Na raiz do projeto:

```bash
npm install
npx tsc --noEmit
```

### 2. Preparar e testar a IA

No macOS/Linux, a partir da raiz:

```bash
cd ml
python3 -m venv .venv   # apenas se o ambiente ainda não existir
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest tests/ -q
```

No Windows PowerShell, ative o ambiente virtual com `.venv\Scripts\Activate.ps1` (após criá-lo, se necessário). **Não é preciso definir `LIMIAR_MODEL_PATH`**, pois a API carrega o Isolation Forest V2 automaticamente.

Se `LIMIAR_MODEL_PATH` já estiver definida com um modelo antigo, remova essa configuração antes de iniciar: `unset LIMIAR_MODEL_PATH` (macOS/Linux) ou `Remove-Item Env:LIMIAR_MODEL_PATH` (PowerShell, quando existir).

### 3. Iniciar a FastAPI

Dentro da pasta `ml/`, com o ambiente virtual ativado:

```bash
python -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

Abra `http://127.0.0.1:8000/health`. A resposta deve conter `"status": "ok"`, `"algoritmo": "IF_V2"` e as características `EDA_std`, `EDA_mean`, `ACC_std` e `BVP_max`.

**Segurança:** `--host 0.0.0.0` permite conexões da rede local. Use somente rede privada confiável; a API não oferece autenticação ou HTTPS de produção e não deve ser exposta à internet.

### 4. Configurar a conexão do celular

Na raiz do repositório, crie `.env.local` a partir de `.env.example` e ajuste o IP do computador. Por exemplo:

```env
EXPO_PUBLIC_LIMIAR_API_URL=http://192.168.0.15:8000
```

**O IP acima é apenas um exemplo.** No macOS, veja o IP Wi-Fi nas Configurações do Sistema ou use `ipconfig getifaddr en0` se a interface Wi-Fi for `en0`. No Windows, use `ipconfig` e procure o IPv4 da interface Wi-Fi.

No navegador do celular, abra `http://IP_DO_COMPUTADOR:8000/health` para conferir a conexão. Não publique `.env.local` no GitHub.

### 5. Iniciar o Expo

Em outro terminal, na raiz do projeto, mantendo a FastAPI em execução:

```bash
npx expo start --clear
```

Abra o QR Code no Expo Go. Caso use o modo `--tunnel`, lembre-se de que ele não substitui a necessidade de acesso do celular ao endereço da FastAPI.

### 6. Testar a análise de IA

No aplicativo, entre na área de **Análise com IA** e verifique se a conexão informa o algoritmo **IF_V2**. Execute os exemplos A e B e confirme que o resultado mostra pontuação de anomalia e limiar, **sem porcentagem**. O Exemplo C deve permanecer indisponível até o suporte a BVP ser implementado.

## Endpoints

| Método | Endpoint | Situação |
|---|---|---|
| GET | `/health` | Verifica o modelo carregado |
| POST | `/v1/predicao/features` | Funciona com as quatro características do IF V2 |
| POST | `/v1/predicao/sensores` | Ainda não compatível com o IF V2: entrada atual contém EDA/ACC, mas não BVP |

As saídas são experimentais e não representam avaliação médica.

## Documentação e reprodução dos experimentos

- `ml/README.md`: detalhes sobre IA, execução local e pesquisa.
- `ml/notebooks/`: experimentos e comparações.
- `ml/resultados/`: resultados comparativos publicados.
- `docs/INTEGRACAO_IA.md`: documentação técnica da integração (deve ser mantida atualizada junto com o backend).
- `ml/tests/`: testes automatizados da integração atual.

O dataset `features_consolidado.csv` e os sinais por participante são mantidos fora do repositório público. Evite avaliar generalização com os mesmos exemplos usados para treinar o modelo; utilize validação com separação de participantes.

## Limitações atuais

- Ainda não há simulação **contínua** do WESAD integrada ao aplicativo.
- O fluxo de sensores sintéticos EDA/ACC precisa incorporar BVP para funcionar com o IF V2.
- Não há coleta conectada a sensores reais.
- O histórico da IA é mantido apenas durante a sessão.
- SQLite e autenticação de produção não estão implementados.
- A API não possui autenticação/HTTPS para exposição pública.
- A política temporal de alertas automáticos ainda não está integrada.
- Não há validação clínica para identificação de sobrecarga sensorial em pessoas com TEA.

## Próximos passos

1. Implementar a **simulação contínua com janelas WESAD**, utilizando o Isolation Forest V2 e separação por participante.
2. Implementar uma **política experimental de alertas**, por exemplo, três janelas positivas consecutivas com intervalo de espera de 300 segundos, e avaliar falsos positivos.
3. Atualizar a documentação e verificar a consistência entre código, testes e métricas.

---

**Projeto Integrador VI — LIMIAR**  
*Documentação atualizada em 30/11/2026.*
