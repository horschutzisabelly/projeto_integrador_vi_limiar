# LIMIAR

O LIMIAR é um aplicativo acadêmico desenvolvido no Projeto Integrador VI para estudar variações em sinais fisiológicos. O aplicativo permite executar análises com exemplos artificiais, reproduzir janelas do conjunto de dados WESAD e consultar os resultados salvos no celular.

O projeto utiliza **React Native com Expo** no aplicativo, **FastAPI** para a comunicação com o modelo de inteligência artificial e **SQLite** para o armazenamento local.

> O WESAD reúne dados coletados em condições de referência (*baseline*) e de estresse induzido em laboratório. O uso do LIMIAR para identificar sobrecarga sensorial em pessoas com Transtorno do Espectro Autista (TEA) ainda depende de validação clínica.

## Funcionalidades

- Executar previsões com o modelo **Isolation Forest V2** usando os exemplos artificiais A e B.
- Visualizar a pontuação de anomalia e o limiar utilizado em cada análise.
- Selecionar um participante do WESAD e acompanhar a reprodução das janelas em sequência.
- Monitorar anomalias consecutivas e alertas experimentais durante a simulação.
- Consultar no histórico as últimas **50 análises** salvas no aparelho.
- Registrar a leitura de um aviso simulado, a normalização do evento e o feedback associado a ele.
- Salvar preferências de som, notificações e volume.

## Tecnologias

| Parte do projeto | Tecnologias |
|---|---|
| Aplicativo mobile | React Native, Expo SDK 58 e TypeScript |
| API | Python, FastAPI e Uvicorn |
| Inteligência artificial | scikit-learn, pandas, NumPy e joblib |
| Banco de dados local | SQLite com `expo-sqlite` |

## Inteligência artificial

O modelo utilizado pelo aplicativo é o **Isolation Forest V2**, disponível em `ml/modelos/LIMIAR_IsolationForest_V2.joblib`. Ele analisa quatro características extraídas de cada janela de sinais fisiológicos.

| Característica | Significado |
|---|---|
| `EDA_std` | Desvio-padrão da atividade eletrodérmica |
| `EDA_mean` | Média da atividade eletrodérmica |
| `ACC_std` | Desvio-padrão da aceleração |
| `BVP_max` | Valor máximo do sinal de volume sanguíneo pulsátil |

A API recebe as características, executa o modelo e devolve `score_modelo`, `limiar` e `indicador_experimental`. O limiar configurado é `-0.06258349050782852`. Quando o score fica acima desse valor, o indicador recebe `1`. Nos demais casos, recebe `0`.

O score é uma **pontuação de anomalia**. Por exemplo, no teste do Exemplo A no iPhone, o modelo retornou aproximadamente `-0,1826`. Como esse valor ficou abaixo do limiar, a amostra foi classificada como referência experimental.

### Modelos comparados durante a pesquisa

A equipe também avaliou Random Forest e Regressão Logística com separação por participante (*Leave-One-Participant-Out*, LOPO). Nessa estratégia, um participante fica reservado para avaliação enquanto os demais compõem o conjunto de treinamento.

| Modelo comparativo | Recall médio | F1 médio | Taxa média de falsos positivos em baseline |
|---|---:|---:|---:|
| Random Forest | 40,4% | 49,9% | 8,0% |
| Regressão Logística | 55,3% | 60,7% | 13,3% |

Essas métricas pertencem aos dois modelos comparativos. Os resultados específicos do modelo usado pelo aplicativo estão na [avaliação do Isolation Forest V2 e da política de alertas](ml/resultados/AVALIACAO_ALERTAS_ISOLATION_FOREST_V2.md).

## Armazenamento local com SQLite

Ao abrir o aplicativo, o [serviço de banco local](src/services/bancoLocal.ts) cria o arquivo `limiar.db` no aparelho. O aplicativo consulta esse banco ao iniciar para recuperar as preferências, os eventos e as análises anteriores.

| Tabela | Dados armazenados |
|---|---|
| `analises` | Últimas 50 análises, incluindo horário, identificação do exemplo ou da janela, origem, score, limiar e resultado experimental. |
| `eventos` | Eventos da simulação original, confirmação de leitura, normalização e feedback vinculado a cada evento. |
| `preferencias` | Configurações de som, notificações e volume salvas pelo usuário. |

O banco pertence à instalação do aplicativo. Como o login é demonstrativo, as pessoas que utilizam a mesma instalação compartilham o histórico local.

## Simulação contínua com o WESAD

A simulação reproduz **5.770 janelas de 15 participantes**. Cada janela representa 30 segundos de sinais, com avanço de 15 segundos entre janelas.

Para executar a simulação:

1. Obtenha `features_consolidado.csv` no Drive autorizado da equipe.
2. Coloque o arquivo em `ml/features_consolidado.csv`, no computador que executa a API.
3. No aplicativo, abra **Análise com IA → Simulação contínua WESAD**.
4. Selecione um participante e inicie a reprodução.

A política de alertas considera **três janelas consecutivas com anomalia** e um intervalo mínimo de **300 segundos de tempo simulado** entre alertas. Uma janela pode receber o indicador `1` sem gerar imediatamente um alerta.

Se aparecer **“Erro 503 — Dataset WESAD não encontrado”**, confira o nome e o caminho do CSV. Os exemplos artificiais A e B funcionam sem esse arquivo.

Consulte o [guia da simulação WESAD](docs/GUIA_SIMULACAO_WESAD.md) para os detalhes de execução.

## Como executar

Para utilizar o aplicativo no celular, instale Node.js com npm, Python e uma versão do Expo Go compatível com o projeto. Conecte o computador e o celular à mesma rede Wi-Fi.

### 1. Preparar o aplicativo

Na raiz do repositório, instale as dependências e confira a compilação do TypeScript:

```bash
npm install
npx tsc --noEmit
```

### 2. Preparar e iniciar a API

**Windows PowerShell**

A partir da raiz do repositório:

```powershell
cd ml
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

Se o ambiente `.venv` já estiver preparado, basta executar o comando do Uvicorn dentro da pasta `ml`.

**macOS ou Linux**

A partir da raiz do repositório:

```bash
cd ml
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

Mantenha esse terminal aberto. No navegador do computador, acesse `http://127.0.0.1:8000/health`. A resposta esperada inclui `"status": "ok"`, `"algoritmo": "IF_V2"` e a lista das quatro características.

A API carrega o modelo padrão automaticamente. Se já existir uma configuração antiga em `LIMIAR_MODEL_PATH`, confira se ela aponta para o modelo desejado. Execute a API em uma rede privada confiável, pois a configuração de desenvolvimento usa HTTP e permite conexões da rede local.

### 3. Configurar o endereço da API no celular

Na raiz do repositório, crie o arquivo `.env.local` a partir de `.env.example`. No Windows, execute `ipconfig` e procure **Endereço IPv4** na seção do adaptador Wi-Fi. No macOS, consulte o endereço nas configurações da rede Wi-Fi.

Use o IPv4 do computador na variável abaixo. O endereço `192.168.0.15` é apenas um exemplo.

```env
EXPO_PUBLIC_LIMIAR_API_URL=http://192.168.0.15:8000
```

No navegador do celular, abra `http://IP_DO_COMPUTADOR:8000/health`, substituindo `IP_DO_COMPUTADOR` pelo endereço encontrado. Se aparecer o JSON da API, a conexão entre o celular e o servidor está funcionando.

Mantenha `.env.local` fora do GitHub, pois o endereço depende da rede de cada integrante.

### 4. Iniciar o Expo

Abra um segundo terminal na raiz do repositório:

```bash
npx expo start --clear
```

Leia o QR Code com o celular, abra o projeto no Expo Go e entre em **Análise com IA**. Toque em **Testar conexão novamente** e execute o **Exemplo A**. Se o IPv4 do computador mudar, atualize `.env.local` e reinicie o Expo.

## Verificação no iPhone

| Fluxo | Verificação realizada |
|---|---|
| Preferências | O volume foi ajustado para **40%**. Depois de fechar o Expo Go e reabrir o projeto, o aplicativo recuperou o valor salvo. |
| Análise com IA | O Exemplo A retornou score aproximado de **−0,1826** e apareceu no histórico com o horário da execução. |
| Feedback | Após salvar a resposta **“Não, foi um falso alerta”**, fechar e reabrir o aplicativo, a resposta continuou associada ao mesmo evento em **Histórico → Detalhes do evento → Sua percepção**. |

Para repetir o teste do histórico, execute uma análise, anote o horário e o score, feche o Expo Go por completo e reabra o projeto. Localize o mesmo registro em **Histórico**. Os testes de preferências e feedback podem ser feitos com a API desligada.

## Endpoints principais

| Método | Endpoint | Função |
|---|---|---|
| `GET` | `/health` | Verifica a disponibilidade da API e identifica o modelo carregado. |
| `POST` | `/v1/predicao/features` | Executa uma previsão a partir das quatro características do modelo. |
| `GET` | `/v1/simulacao/participantes` | Lista os participantes disponíveis no CSV da simulação. |
| `POST` | `/v1/predicao/sensores` | Fluxo experimental de sinais sintéticos. A entrada atual fornece EDA e ACC e ainda precisa incorporar BVP para uso com o IF V2. |

## Organização do repositório

| Caminho | Conteúdo |
|---|---|
| [`App.tsx`](App.tsx) | Integração das telas, navegação e atualização dos registros. |
| [`src/services/bancoLocal.ts`](src/services/bancoLocal.ts) | Criação do SQLite, gravação e consulta dos dados. |
| [`src/services/limiarApi.ts`](src/services/limiarApi.ts) | Comunicação do aplicativo com a FastAPI. |
| [`src/components/SimulacaoWESAD.tsx`](src/components/SimulacaoWESAD.tsx) | Controles e reprodução das janelas WESAD no aplicativo. |
| [`src/utils/alertasWESAD.ts`](src/utils/alertasWESAD.ts) | Regra temporal dos alertas experimentais. |
| [`ml/api_limiar.py`](ml/api_limiar.py) | Endpoints da API. |
| [`ml/limiar_inferencia.py`](ml/limiar_inferencia.py) | Carregamento do modelo e execução das previsões. |
| [`ml/notebooks/`](ml/notebooks/) e [`ml/resultados/`](ml/resultados/) | Experimentos, relatórios e resultados da pesquisa. |
| [`ml/tests/`](ml/tests/) | Testes da API e da inferência. |
| [`docs/`](docs/) | Documentação da integração com a IA e da simulação. |

## Limitações e próximos passos

- **Dados de entrada.** A versão atual trabalha com exemplos artificiais e reprodução de dados do WESAD. A aquisição de sinais por sensores vestíveis reais está fora desta etapa.
- **Alertas.** A avaliação considera condições experimentais do WESAD. O próximo passo é aprofundar a análise da frequência de alertas por participante e por condição.
- **Demonstração.** Registrar a reprodução de uma janela WESAD no celular e conferir o mesmo participante, número da janela e score no histórico após reabrir o aplicativo.
- **Contas.** Cadastro, login e recuperação de senha são demonstrativos. A separação dos registros por usuário depende da definição de requisitos para autenticação.

O CSV consolidado e os sinais individuais dos participantes são mantidos fora do repositório público. Para reproduzir os experimentos, consulte a [documentação da IA](ml/README.md).

---

**Projeto Integrador VI — LIMIAR**  
Documentação atualizada em 30/11/2026.
