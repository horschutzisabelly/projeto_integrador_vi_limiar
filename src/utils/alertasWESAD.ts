
export type EstadoAlertaWESAD = {
  participante: string | null;
  ultimoIndice: number | null;
  ultimoInicioS: number | null;
  consecutivas: number;
  ultimoAlertaS: number | null;
};

export type JanelaAlertaWESAD = {
  participante: string;
  indice: number;
  inicio_s: number;
  indicador_experimental: 0 | 1;
};

export const ESTADO_INICIAL_ALERTA: EstadoAlertaWESAD = {
  participante: null,
  ultimoIndice: null,
  ultimoInicioS: null,
  consecutivas: 0,
  ultimoAlertaS: null,
};

const PASSO_S = 15;
const CONSECUTIVAS_MINIMAS = 3;
const COOLDOWN_S = 300;

export function avaliarJanelaAlerta(
  estado: EstadoAlertaWESAD,
  janela: JanelaAlertaWESAD,
): {
  estado: EstadoAlertaWESAD;
  gerarAlerta: boolean;
} {
  if (
    !janela.participante ||
    !Number.isInteger(janela.indice) ||
    janela.indice < 0 ||
    !Number.isFinite(janela.inicio_s) ||
    janela.inicio_s < 0 ||
    ![0, 1].includes(janela.indicador_experimental)
  ) {
    throw new Error('Janela WESAD inválida.');
  }

  const mesmoParticipante =
    estado.participante === janela.participante;

  // Impede processar duas vezes a mesma janela.
  if (
    mesmoParticipante &&
    estado.ultimoIndice === janela.indice &&
    estado.ultimoInicioS === janela.inicio_s
  ) {
    return {estado, gerarAlerta: false};
  }

  const contigua =
    mesmoParticipante &&
    estado.ultimoIndice !== null &&
    janela.indice === estado.ultimoIndice + 1 &&
    estado.ultimoInicioS !== null &&
    Math.abs(
      janela.inicio_s - estado.ultimoInicioS - PASSO_S
    ) < 0.001;

  const consecutivas =
    janela.indicador_experimental === 0
      ? 0
      : contigua
        ? estado.consecutivas + 1
        : 1;

  // O cooldown é preservado apenas dentro da
  // sequência temporal do mesmo participante.
  const ultimoAlertaS =
    mesmoParticipante &&
    estado.ultimoInicioS !== null &&
    janela.inicio_s > estado.ultimoInicioS
      ? estado.ultimoAlertaS
      : null;

  const cooldownConcluido =
    ultimoAlertaS === null ||
    janela.inicio_s - ultimoAlertaS >= COOLDOWN_S;

  const gerarAlerta =
    consecutivas >= CONSECUTIVAS_MINIMAS &&
    cooldownConcluido;

  return {
    gerarAlerta,
    estado: {
      participante: janela.participante,
      ultimoIndice: janela.indice,
      ultimoInicioS: janela.inicio_s,
      consecutivas,
      ultimoAlertaS: gerarAlerta
        ? janela.inicio_s
        : ultimoAlertaS,
    },
  };
}
