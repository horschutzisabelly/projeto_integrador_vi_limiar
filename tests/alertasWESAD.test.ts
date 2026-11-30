
import {test} from 'node:test';
import assert from 'node:assert/strict';

import {
  avaliarJanelaAlerta,
  ESTADO_INICIAL_ALERTA,
  type EstadoAlertaWESAD,
} from '../src/utils/alertasWESAD';

function simular(
  indicadores: number[],
  inicio = 0,
  estadoInicial: EstadoAlertaWESAD = {...ESTADO_INICIAL_ALERTA},
) {
  let estado = estadoInicial;
  const alertas: number[] = [];

  indicadores.forEach((indicador, indice) => {
    const tempo = inicio + indice * 15;

    const resultado = avaliarJanelaAlerta(estado, {
      participante: 'S2',
      indice: tempo / 15,
      inicio_s: tempo,
      indicador_experimental: indicador as 0 | 1,
    });

    estado = resultado.estado;

    if (resultado.gerarAlerta) {
      alertas.push(tempo);
    }
  });

  return {estado, alertas};
}

test('3 anomalias consecutivas geram alerta', () => {
  const resultado = simular([1, 1, 1]);

  assert.deepEqual(resultado.alertas, [30]);
  assert.equal(resultado.estado.consecutivas, 3);
});

test('janela sem anomalia reinicia a contagem', () => {
  const resultado = simular([1, 1, 0, 1, 1, 1]);

  assert.deepEqual(resultado.alertas, [75]);
  assert.equal(resultado.estado.consecutivas, 3);
});

test('interrupcao temporal reinicia a sequencia', () => {
  let estado = {...ESTADO_INICIAL_ALERTA};

  for (const [indice, tempo] of [
    [0, 0],
    [1, 15],
    [3, 45],
  ]) {
    const resultado = avaliarJanelaAlerta(estado, {
      participante: 'S2',
      indice,
      inicio_s: tempo,
      indicador_experimental: 1,
    });

    estado = resultado.estado;
    assert.equal(resultado.gerarAlerta, false);
  }

  assert.equal(estado.consecutivas, 1);
});

test('cooldown impede alertas antes de 300 segundos', () => {
  const resultado = simular(Array(20).fill(1));

  assert.deepEqual(resultado.alertas, [30]);
});

test('novo alerta pode ocorrer apos 300 segundos', () => {
  const resultado = simular(Array(24).fill(1));

  assert.deepEqual(resultado.alertas, [30, 330]);
});

test('janela duplicada nao gera alerta novamente', () => {
  const primeiro = simular([1, 1, 1]);

  const duplicado = avaliarJanelaAlerta(
    primeiro.estado,
    {
      participante: 'S2',
      indice: 2,
      inicio_s: 30,
      indicador_experimental: 1,
    },
  );

  assert.equal(duplicado.gerarAlerta, false);
  assert.equal(duplicado.estado.consecutivas, 3);
});

test('pausa preserva estado e retomada continua contagem', () => {
  const antesPausa = simular([1, 1]);

  // Durante a pausa nao processamos nenhuma janela.
  const estadoPausado = antesPausa.estado;

  const retomada = simular([1], 30, estadoPausado);

  assert.deepEqual(retomada.alertas, [30]);
  assert.equal(retomada.estado.consecutivas, 3);
});

test('troca de participante reinicia contagem', () => {
  const anterior = simular([1, 1]);

  const novo = avaliarJanelaAlerta(anterior.estado, {
    participante: 'S3',
    indice: 0,
    inicio_s: 0,
    indicador_experimental: 1,
  });

  assert.equal(novo.estado.consecutivas, 1);
  assert.equal(novo.gerarAlerta, false);
});
