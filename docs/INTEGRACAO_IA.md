
# LIMIAR — Integração experimental da IA com o aplicativo

## Objetivo

Integrar o aplicativo Expo/React Native à API FastAPI,
utilizando o Isolation Forest V2 como modelo principal.

Esta integração é exclusivamente acadêmica e experimental.
Não representa um detector clínico de sobrecarga sensorial.

## Modelo principal

O LIMIAR utiliza o Isolation Forest V2, treinado com dados
do WESAD para identificar padrões fisiológicos anômalos
em relação à condição de referência.

Arquivo do modelo:

`ml/modelos/LIMIAR_IsolationForest_V2.joblib`

Características utilizadas:

- EDA_std
- EDA_mean
- ACC_std
- BVP_max

Limiar experimental: -0.06258349050782852

O score representa uma pontuação de anomalia, não uma
probabilidade percentual ou previsão clínica.

Random Forest e Regressão Logística foram avaliados
como modelos comparativos durante a pesquisa.

## Funcionalidades implementadas

- Integração entre React Native e FastAPI;
- Verificação da conexão com o backend;
- Carregamento automático do Isolation Forest V2;
- Envio de características fisiológicas artificiais;
- Exibição do score, limiar e indicador experimental;
- Histórico das análises durante a sessão;
- Tratamento de erros de conexão;
- Separação entre análises experimentais e alertas fictícios.

## Executar a API

No terminal, dentro da pasta `ml/`, com o ambiente
virtual ativado:

```bash
python -m uvicorn api_limiar:app --host 0.0.0.0 --port 8000
```

O Isolation Forest V2 é carregado automaticamente.

Verifique o funcionamento acessando:

http://127.0.0.1:8000/health

O algoritmo apresentado deverá ser `IF_V2`.

A API deve ser utilizada somente em uma rede privada
confiável, pois não possui autenticação nem HTTPS.

## Executar o aplicativo

Na raiz do projeto:

```bash
npm install
npx tsc --noEmit
npx expo start
```

Configure o arquivo `.env.local` com o IP do computador:

```env
EXPO_PUBLIC_LIMIAR_API_URL=http://IP_DO_COMPUTADOR:8000
```

O computador e o celular devem estar na mesma rede Wi-Fi.

Abra o aplicativo usando Expo Go.

## Testes da inteligência artificial

### Exemplo A — Referência artificial

Envia características artificiais para verificar uma
resposta experimental de referência.

### Exemplo B — Variação artificial

Envia características artificiais para verificar uma
resposta experimental de variação.

### Exemplo C — Sensores sintéticos

Permanece desabilitado.

O endpoint atual de sensores recebe EDA e ACC, mas
o Isolation Forest V2 também exige BVP_max.

A integração completa desse endpoint ainda está pendente.

## Contrato HTTP

GET /health

Retorna o estado da API, algoritmo, características
e aviso experimental.

POST /v1/predicao/features

Exemplo:

```json
{
  "caracteristicas": {
    "EDA_std": 0.5,
    "EDA_mean": 2.0,
    "ACC_std": 0.1,
    "BVP_max": 20.0
  }
}
```

A resposta inclui:

- score_modelo
- limiar
- indicador_experimental
- interpretacao
- aviso

O indicador experimental é calculado pela comparação
entre o score de anomalia e o limiar configurado.

POST /v1/predicao/sensores

Endpoint ainda não adaptado completamente ao modelo
principal, pois precisa receber e processar o BVP.

## Testes automatizados

Os testes foram atualizados para o Isolation Forest V2.

Resultado em 30/11/2026:

5 testes aprovados, nenhuma falha.

## Limitações atuais

- Não existe coleta por sensores físicos;
- Os exemplos atuais são artificiais;
- O histórico da IA funciona durante a sessão;
- Não existe validação clínica para sobrecarga sensorial;
- A API não possui autenticação nem HTTPS;
- A simulação contínua do WESAD ainda não foi integrada;
- Os alertas automáticos baseados na IA ainda não foram implementados.

## Próximas etapas

1. Implementar a simulação contínua das janelas do WESAD.
2. Utilizar o Isolation Forest V2 em cada janela.
3. Integrar os resultados à interface do aplicativo.
4. Implementar alertas experimentais com regras temporais.
5. Avaliar os resultados e os falsos positivos.

O LIMIAR permanece um protótipo acadêmico, sem indicação
de uso para diagnóstico ou acompanhamento clínico.
