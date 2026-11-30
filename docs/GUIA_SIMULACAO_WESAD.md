# LIMIAR — Guia de execução da simulação WESAD

## 1. Objetivo

Este guia apresenta como executar a simulação contínua do WESAD no aplicativo LIMIAR.

O sistema utiliza o Isolation Forest V2 para identificar anomalias experimentais em janelas fisiológicas previamente registradas.

A simulação não utiliza sensores físicos em tempo real e não representa diagnóstico ou detecção clínica de sobrecarga sensorial.

## 2. Pré-requisitos

- Python e ambiente virtual com as dependências do projeto.
- Node.js e npm.
- Aplicativo Expo Go compatível com o projeto.
- Computador e celular conectados à mesma rede Wi-Fi.
- Arquivo `features_consolidado.csv`, obtido no Google Drive autorizado da equipe.

## 3. Preparação do dataset

Obtenha o arquivo `features_consolidado.csv` no Drive da equipe.

Coloque o arquivo no seguinte caminho:

`ml/features_consolidado.csv`

O arquivo contém 5.770 janelas de 15 participantes, com duração de 30 segundos e avanço de 15 segundos.

O dataset não deve ser enviado ao GitHub.

## 4. Executar o backend

Abra um terminal na pasta `ml/`.

No macOS:

```bash
source .venv/bin/activate
```

Se o ambiente virtual ainda não existir:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Para iniciar a API:

```bash
unset LIMIAR_MODEL_PATH
python -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

O modelo principal será carregado automaticamente.

Verifique:

`http://127.0.0.1:8000/health`

O campo `algoritmo` deverá retornar `IF_V2`.

A API deve ser executada somente em rede privada confiável.

## 5. Testar os endpoints da simulação

Listar participantes:

```bash
curl http://127.0.0.1:8000/v1/simulacao/participantes
```

Analisar a primeira janela do participante S2:

```bash
curl http://127.0.0.1:8000/v1/simulacao/janela/S2/0
```

O segundo endpoint retorna os dados da janela, o score calculado pelo Isolation Forest V2, o limiar e o indicador experimental.

## 6. Executar o aplicativo

Abra outro terminal na raiz do projeto.

Instale as dependências:

```bash
npm install
```

Configure o arquivo `.env.local`:

```env
EXPO_PUBLIC_LIMIAR_API_URL=http://IP_DO_COMPUTADOR:8000
```

Substitua `IP_DO_COMPUTADOR` pelo endereço IPv4 do computador que está executando a API.

Inicie o Expo:

```bash
npx expo start --clear
```

Abra o aplicativo no celular utilizando o Expo Go.

## 7. Utilizar a simulação

No aplicativo:

1. Entre com o acesso demonstrativo.
2. Abra a tela **Análise experimental**.
3. Localize a seção **Simulação contínua WESAD**.
4. Selecione um participante.
5. Escolha a velocidade de reprodução.
6. Pressione **Iniciar**.

Durante a reprodução, o aplicativo apresenta o progresso, o score de anomalia, o limiar e o resultado de cada janela.

Os controles permitem pausar, continuar e parar a simulação.

## 8. Política de alertas experimentais

A política considera:

- Três janelas consecutivas acima do limiar;
- Intervalo mínimo de 300 segundos de tempo simulado entre alertas;
- Reinício da contagem quando uma janela não apresenta anomalia ou ocorre interrupção temporal.

Pausar a simulação preserva o estado. Parar ou trocar de participante reinicia a contagem.

Os alertas são visuais e experimentais. Não representam confirmação de estresse, crise ou sobrecarga sensorial.

## 9. Testes automatizados

Na raiz do projeto:

```bash
npx tsc --noEmit
npx tsx --test tests/alertasWESAD.test.ts
```

Para testar o backend:

```bash
cd ml
source .venv/bin/activate
python -m pytest tests/ -q
```

Na última verificação realizada pela equipe, passaram 8 testes da lógica de alertas e 5 testes do backend.

## 10. Avaliação quantitativa

Para executar a avaliação exploratória:

```bash
cd ml
python avaliar_alertas_wesad.py
```

A avaliação gera arquivos CSV locais na pasta `ml/resultados_simulacao/`.

Esses arquivos não devem ser enviados ao repositório público.

Os resultados agregados estão documentados em:

`ml/resultados/AVALIACAO_ALERTAS_ISOLATION_FOREST_V2.md`

## 11. Limitações

- Os sinais são provenientes de registros anteriores do WESAD.
- Não existe aquisição contínua por sensores físicos.
- O histórico da IA é mantido durante a sessão do aplicativo.
- Os resultados da avaliação do modelo final são exploratórios.
- Não existe validação clínica para sobrecarga sensorial em pessoas com TEA.
- Os alertas automáticos são destinados exclusivamente à demonstração acadêmica.