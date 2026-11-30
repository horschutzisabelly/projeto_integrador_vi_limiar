# LIMIAR — Avaliação Experimental dos Alertas com Isolation Forest V2

**Projeto Integrador VI — 30/11/2026**

## 1. Objetivo

Avaliar o comportamento do modelo Isolation Forest V2 e da política de alertas experimentais do LIMIAR durante a reprodução das janelas fisiológicas do dataset WESAD.

O objetivo é analisar a frequência de anomalias, a quantidade de alertas e as diferenças entre participantes e condições experimentais.

## 2. Metodologia

Foram analisadas 5.770 janelas fisiológicas de 15 participantes do WESAD.

Cada janela representa 30 segundos de sinais fisiológicos, com avanço de 15 segundos entre janelas.

O modelo principal utilizado foi o **Isolation Forest V2**, com as seguintes características:

- `EDA_std`
- `EDA_mean`
- `ACC_std`
- `BVP_max`

O limiar experimental utilizado foi `-0.06258349050782852`.

A política de alertas considera três janelas consecutivas acima do limiar e um intervalo mínimo de 300 segundos simulados entre novos alertas.

As análises foram executadas com o script `ml/avaliar_alertas_wesad.py`.

## 3. Resultados gerais

| Indicador | Resultado |
|---|---:|
| Participantes | 15 |
| Janelas analisadas | 5.770 |
| Janelas identificadas como anomalia | 1.592 |
| Taxa geral de anomalias | 27,59% |
| Alertas experimentais gerados | 124 |

## 4. Resultados por condição

| Condição | Janelas | Anomalias | Alertas |
|---|---:|---:|---:|
| Indefinido/transição | 2.618 | 970 | 87 |
| Baseline | 1.173 | 122 | 7 |
| Stress experimental | 667 | 383 | 21 |
| Diversão | 371 | 49 | 3 |
| Meditação | 785 | 37 | 2 |
| Condições auxiliares (5–7) | 156 | 31 | 4 |

Durante o baseline, aproximadamente 10,40% das janelas foram identificadas como anômalas.

Durante o stress experimental, essa proporção foi de aproximadamente 57,42%.

A taxa de anomalias durante o stress foi, portanto, cerca de 5,5 vezes a observada no baseline.

Esses valores são exploratórios e não representam métricas de validação independente do modelo.

## 5. Frequência aproximada de alertas

Considerando o avanço de 15 segundos entre janelas:

| Condição | Alertas | Alertas por hora aproximados |
|---|---:|---:|
| Baseline | 7 | 1,43 |
| Stress experimental | 21 | 7,56 |
| Indefinido/transição | 87 | 7,98 |

O cálculo considera o número de janelas multiplicado pelo passo de 15 segundos. Trata-se de uma aproximação, não de uma medição direta do tempo efetivo de exposição.

Os alertas foram contabilizados na condição da janela em que ocorreram. A sequência que levou a um alerta pode incluir janelas de condições anteriores.

## 6. Diferenças entre participantes

Foram observadas diferenças importantes no comportamento do modelo.

O participante S13 apresentou uma taxa de anomalias de 56,96% no baseline e 100% durante o stress experimental.

O participante S9 apresentou 0% de anomalias no baseline, mas somente 4,65% durante o stress experimental.

O participante S2 apresentou taxas próximas nas duas condições: 9,21% no baseline e 9,76% durante o stress.

Em 14 dos 15 participantes, a taxa de anomalias durante o stress foi maior que durante o baseline.

Esses resultados indicam que o comportamento do modelo global varia consideravelmente entre indivíduos.

## 7. Análise dos alertas indefinidos

Dos 124 alertas experimentais, 87 ocorreram em janelas classificadas com rótulo 0.

Esses alertas foram distribuídos entre os 15 participantes.

Entre os 87 alertas com rótulo 0, 82 ocorreram em janelas com predominância de pelo menos 80% desse rótulo.

Somente dois dos 124 alertas ocorreram exatamente em janelas de mudança de rótulo em relação à janela anterior.

Entretanto, esse resultado não exclui efeitos de transições próximas.

Como o rótulo 0 representa períodos indefinidos, não é adequado classificá-los automaticamente como falsos positivos.

## 8. Limitações

Esta avaliação possui limitações relevantes:

- O modelo final foi avaliado sobre dados do WESAD utilizados em seu desenvolvimento.
- Os resultados não substituem a validação independente por participante realizada durante o treinamento.
- As janelas se sobrepõem temporalmente, não constituindo observações independentes.
- Os alertas durante o baseline são candidatos a falsos alertas experimentais, não resultados de validação clínica.
- Não foi calculada a sensibilidade dos alertas por episódio de stress.
- O modelo não foi validado para identificar sobrecarga sensorial, meltdown ou shutdown em pessoas com TEA.
- A simulação utiliza dados previamente registrados, não sensores em tempo real.

## 9. Conclusão

A avaliação demonstrou o funcionamento da integração entre a simulação contínua do WESAD, o Isolation Forest V2 e a política temporal de alertas.

O modelo apresentou maior frequência de anomalias durante o stress experimental do que durante o baseline na maior parte dos participantes.

Entretanto, também foram identificadas diferenças individuais relevantes e uma quantidade expressiva de alertas durante períodos indefinidos.

Diante desses resultados, recomenda-se manter temporariamente a configuração experimental atual e aprofundar a avaliação antes de modificar o limiar ou a política de alertas.

O LIMIAR permanece um protótipo acadêmico de pesquisa, sem finalidade diagnóstica ou clínica.