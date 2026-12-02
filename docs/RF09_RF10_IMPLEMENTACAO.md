# LIMIAR — Implementação dos requisitos RF09 e RF10

## 1. Objetivo

Implementar o processamento experimental do sinal BVP e a consolidação de características fisiológicas para inferência com o Isolation Forest V2.

## 2. RF09 — Extração de atributos cardíacos

Foi implementada a função `extrair_features_bvp`, responsável por calcular:

- `BVP_mean`: média do sinal BVP.
- `BVP_std`: desvio-padrão.
- `BVP_min`: valor mínimo.
- `BVP_max`: valor máximo.

A implementação recebe janelas de 30 segundos com frequência de amostragem de 64 Hz, correspondentes a 1.920 amostras.

Também foi implementada a função `estimar_bpm_bvp`, que utiliza filtragem e detecção de picos para produzir uma estimativa experimental de batimentos por minuto.

Em um teste com sinal sintético de 72 BPM, a função retornou 72,45 BPM.

Essa estimativa não foi validada com sinais reais de referência e não deve ser utilizada como medição clínica.

## 3. RF10 — Consolidação do vetor de inferência

Foi implementada a função `consolidar_vetor_inferencia`, responsável por reunir características extraídas de EDA, ACC e BVP.

O vetor enviado ao Isolation Forest V2 contém exatamente:

1. `EDA_std`
2. `EDA_mean`
3. `ACC_std`
4. `BVP_max`

A função valida a existência e os valores das características exigidas pelo modelo, preservando a ordem de entrada.

O BPM é calculado separadamente e não é fornecido ao modelo treinado.

O processamento de temperatura corporal (TEMP), previsto no requisito original, ainda não foi incluído. A consolidação atual corresponde ao conjunto de características utilizado pelo modelo experimental.

## 4. Integração com a API

Foi criado o endpoint:

`POST /v1/predicao/sensores-completos`

O endpoint recebe sinais EDA, ACC e BVP previamente compatíveis com a escala do WESAD.

Após a extração e consolidação, o vetor é encaminhado ao Isolation Forest V2.

O retorno inclui:

- Algoritmo utilizado.
- Score de anomalia.
- Limiar experimental.
- Indicador experimental.
- Características utilizadas.
- BPM estimado.
- Aviso sobre as limitações do protótipo.

## 5. Testes realizados

Foram criados oito testes automatizados específicos para RF09 e RF10.

Os testes verificam extração de características, estimativa de BPM, tratamento de sinais inválidos, montagem do vetor e comunicação com o endpoint.

**Resultado da suíte completa do backend: 13 testes aprovados, nenhuma falha e quatro avisos.**

Também foi realizado um teste de integração com sinais sintéticos, obtendo HTTP 200 e execução do Isolation Forest V2.

## 6. Limitações

- A estimativa de BPM ainda precisa ser comparada com dados fisiológicos reais de referência.
- Não há processamento de temperatura corporal no vetor atual.
- O endpoint foi testado diretamente na API, mas ainda não foi integrado ao fluxo de sensores na interface mobile.
- O modelo utiliza características na escala do WESAD e não aceita automaticamente sinais de dispositivos vestíveis diferentes.
- A implementação não representa validação clínica de estresse ou sobrecarga sensorial em pessoas com TEA.

## 7. Conclusão

A implementação acrescentou a extração estatística do BVP, a estimativa experimental de BPM e a consolidação de EDA, ACC e BVP para o Isolation Forest V2.

Os testes automatizados confirmaram o funcionamento dos componentes nos cenários avaliados, preservando a compatibilidade com o modelo principal do LIMIAR.

A implementação atende parcialmente ao escopo original do RF10, devido à ausência de TEMP, e permanece experimental.