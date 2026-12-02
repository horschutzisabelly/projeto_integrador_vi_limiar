import type {
  JanelaSensores,
  JanelaSensoresCompletos,
} from '../services/limiarApi';

// Valores inteiramente artificiais para demonstrar a comunicacao com o modelo.
// Nao provem de um participante e nao possuem valor clinico.

export const EXEMPLOS_FEATURES = {
  referencia: {
    EDA_std: 0.01,
    EDA_mean: 0.42,
    ACC_std: 1.47,
    BVP_max: 20.0,
  },
  variacao: {
    EDA_std: 0.5,
    EDA_mean: 2.0,
    ACC_std: 0.1,
    BVP_max: 20.0,
  },
};


// 30 segundos de sinais artificiais na escala numerica ilustrativa WESAD:
// EDA: 4 Hz * 30 s = 120 amostras
// ACC tri-axial: 32 Hz * 30 s = 960 amostras de 3 eixos
// O formato e compativel com a API, mas isto NAO valida sensores fisicos.
export function criarJanelaArtificial(): JanelaSensores {
  const eda = Array.from({length: 120}, (_, i) =>
    1.1 + 0.08 * Math.sin((2 * Math.PI * i) / 60),
  );
  const acc = Array.from({length: 960}, (_, i) => [
    64 + 8 * Math.sin((2 * Math.PI * i) / 180),
    8 * Math.cos((2 * Math.PI * i) / 85),
    4 * Math.sin((2 * Math.PI * i) / 140),
  ]);
  return {
    eda,
    acc,
    unidades_eda: 'WESAD_ORIGINAL',
    unidades_acc: 'WESAD_ORIGINAL',
  };
}

export function criarJanelaRF09RF10(): JanelaSensoresCompletos {
  // EDA: 120 amostras em 30 segundos (4 Hz)
  const eda = Array.from({length: 120}, (_, i) => {
    const tempo = i / 4;
    return 1.2 + 0.1 * Math.sin(2 * Math.PI * 0.2 * tempo);
  });

  // ACC: 960 amostras com três eixos (32 Hz)
  const acc = Array.from({length: 960}, () => [
    1.0,
    0.1,
    0.0,
  ]);

  // BVP: 1920 amostras em 30 segundos (64 Hz)
  // Sinal sintético periódico de 72 BPM
  const bvp = Array.from({length: 1920}, (_, i) => {
    const tempo = i / 64;
    return Math.sin(2 * Math.PI * (72 / 60) * tempo);
  });

  return {
    eda,
    acc,
    bvp,
    unidades_eda: 'WESAD_ORIGINAL',
    unidades_acc: 'WESAD_ORIGINAL',
    unidades_bvp: 'WESAD_ORIGINAL',
  };
}