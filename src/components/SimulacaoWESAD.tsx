
import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  analisarJanelaWESAD,
  listarParticipantesWESAD,
  type ParticipanteWESAD,
  type ResultadoJanelaWESAD,
} from '../services/limiarApi';

import type {RegistroAnaliseIA} from '../types/analiseIA';

import {
  avaliarJanelaAlerta,
  ESTADO_INICIAL_ALERTA,
  type EstadoAlertaWESAD,
} from '../utils/alertasWESAD';

type Props = {
  onRegistrar: (registro: RegistroAnaliseIA) => void;
};

const VELOCIDADES = [
  {titulo: 'Rapida', ms: 1000},
  {titulo: 'Media', ms: 3000},
  {titulo: 'Tempo real', ms: 15000},
];

export default function SimulacaoWESAD({onRegistrar}: Props) {
  const [participantes, setParticipantes] = useState<ParticipanteWESAD[]>([]);
  const [participante, setParticipante] = useState('');
  const [indice, setIndice] = useState(0);
  const [executando, setExecutando] = useState(false);
  const [iniciada, setIniciada] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [velocidade, setVelocidade] = useState(1000);
  const [resultado, setResultado] = useState<ResultadoJanelaWESAD | null>(null);
  const [erro, setErro] = useState('');

const estadoAlertasRef = useRef<EstadoAlertaWESAD>({
  ...ESTADO_INICIAL_ALERTA,
});

const [consecutivas, setConsecutivas] = useState(0);
const [totalAlertas, setTotalAlertas] = useState(0);
const [ultimoAlerta, setUltimoAlerta] = useState<{
  janela: number;
  inicio_s: number;
} | null>(null);

  const registrarRef = useRef(onRegistrar);
  registrarRef.current = onRegistrar;

function reiniciarAlertas() {
  estadoAlertasRef.current = {...ESTADO_INICIAL_ALERTA};

  setConsecutivas(0);
  setTotalAlertas(0);
  setUltimoAlerta(null);
}

function processarAlerta(dados: ResultadoJanelaWESAD) {
  const avaliacao = avaliarJanelaAlerta(
    estadoAlertasRef.current,
    {
      participante: dados.participante,
      indice: dados.indice,
      inicio_s: dados.inicio_s,
      indicador_experimental: dados.indicador_experimental,
    },
  );

  estadoAlertasRef.current = avaliacao.estado;

  setConsecutivas(avaliacao.estado.consecutivas);

  if (avaliacao.gerarAlerta) {
    setTotalAlertas(atual => atual + 1);

    setUltimoAlerta({
      janela: dados.janela,
      inicio_s: dados.inicio_s,
    });
  }
}

  useEffect(() => {
    let ativo = true;

    listarParticipantesWESAD()
      .then(resposta => {
        if (!ativo) return;

        const lista = [...resposta.participantes].sort(
          (a, b) => a.participante.localeCompare(
            b.participante, undefined, {numeric: true},
          ),
        );

        setParticipantes(lista);
        setParticipante(lista[0]?.participante ?? '');
      })
      .catch(falha => {
        if (ativo) {
          setErro(falha instanceof Error ? falha.message : 'Erro ao carregar WESAD.');
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  const total = participantes.find(
    item => item.participante === participante,
  )?.total_janelas ?? 0;

  useEffect(() => {
    if (!executando || !participante || total === 0) return;

    if (indice >= total) {
      setExecutando(false);
      return;
    }

    let ativo = true;

    const temporizador = setTimeout(async () => {
      if (!ativo) return;

      setCarregando(true);

      try {
        const dados = await analisarJanelaWESAD(participante, indice);

        if (!ativo) return;

        setResultado(dados);
        setErro('');

        processarAlerta(dados);

        registrarRef.current({
          id: `wesad-${Date.now()}-${indice}`,
          dataHora: new Date().toLocaleString('pt-BR'),
          exemplo: `WESAD ${participante} · janela ${dados.janela}`,
          origem: 'features',
          resultado: dados,
        });

        setIndice(indice + 1);

        if (indice + 1 >= total) {
          setExecutando(false);
        }
      } catch (falha) {
        if (!ativo) return;

        setErro(
          falha instanceof Error
            ? falha.message
            : 'Falha ao analisar a janela WESAD.',
        );
        setExecutando(false);
      } finally {
        if (ativo) setCarregando(false);
      }
    }, indice === 0 ? 0 : velocidade);

    return () => {
      ativo = false;
      clearTimeout(temporizador);
    };
  }, [executando, indice, participante, total, velocidade]);

  function trocarParticipante(valor: string) {
    if (executando) return;

    setParticipante(valor);
    setIndice(0);
    setResultado(null);
    setErro('');
    setIniciada(false);
    reiniciarAlertas();
  }

  function iniciar() {
    if (!participante || total === 0) return;

    if (indice >= total) {
        setIndice(0);
        setResultado(null);
        reiniciarAlertas();
    }

    setErro('');
    setIniciada(true);
    setExecutando(true);
  }

  function pausar() {
    setExecutando(false);
    setCarregando(false);
  }

  function parar() {
    setExecutando(false);
    setCarregando(false);
    setIndice(0);
    setResultado(null);
    setErro('');
    setIniciada(false);
  }

  const finalizada = total > 0 && indice >= total;
  const progresso = total > 0 ? (indice / total) * 100 : 0;

  return (
    <View style={styles.cartao}>
      <Text style={styles.titulo}>Simulação contínua WESAD</Text>

      <Text style={styles.descricao}>
        Reprodução de janelas experimentais de 30 segundos,
        com avanço de 15 segundos. Modelo: Isolation Forest V2.
      </Text>

      <Text style={styles.rotulo}>Selecionar participante</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.selecao}
      >
        {participantes.map(item => (
          <Pressable
            key={item.participante}
            disabled={executando}
            onPress={() => trocarParticipante(item.participante)}
            style={[
              styles.opcao,
              participante === item.participante && styles.selecionado,
            ]}
          >
            <Text style={[
              styles.opcaoTexto,
              participante === item.participante && styles.textoSelecionado,
            ]}>
              {item.participante}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.informacao}>
        {participante
          ? `${participante} · ${total} janelas disponíveis`
          : 'Carregando participantes...'}
      </Text>

      <Text style={styles.rotulo}>Velocidade da reprodução</Text>

      <View style={styles.selecao}>
        {VELOCIDADES.map(item => (
          <Pressable
            key={item.ms}
            onPress={() => setVelocidade(item.ms)}
            style={[
              styles.opcao,
              velocidade === item.ms && styles.selecionado,
            ]}
          >
            <Text style={[
              styles.opcaoTexto,
              velocidade === item.ms && styles.textoSelecionado,
            ]}>
              {item.titulo}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.informacao}>
        {velocidade === 15000
          ? 'Uma nova janela a cada 15 segundos.'
          : `Reprodução acelerada: próxima janela após ${velocidade / 1000} segundo(s).`}
      </Text>

      <View style={styles.controles}>
        <Pressable
          disabled={!participante || executando}
          onPress={iniciar}
          style={[
            styles.botao,
            (!participante || executando) && styles.desabilitado,
          ]}
        >
          <Text style={styles.botaoTexto}>
            {iniciada && !finalizada ? 'Continuar' : 'Iniciar'}
          </Text>
        </Pressable>

        <Pressable
          disabled={!executando}
          onPress={pausar}
          style={[styles.botaoSecundario, !executando && styles.desabilitado]}
        >
          <Text style={styles.botaoSecundarioTexto}>Pausar</Text>
        </Pressable>

        <Pressable onPress={parar} style={styles.botaoSecundario}>
          <Text style={styles.botaoSecundarioTexto}>Parar</Text>
        </Pressable>
      </View>

      <Text style={styles.status}>
        Status: {finalizada
          ? 'Simulação concluída'
          : executando
            ? 'Executando'
            : iniciada
              ? 'Pausada'
              : 'Pronta'}
      </Text>

      <Text style={styles.informacao}>
        Janelas processadas: {indice} / {total}
      </Text>

      <View style={styles.barra}>
        <View style={[styles.progresso, {width: `${progresso}%`}]} />
      </View>


<View style={styles.resultado}>
  <Text style={styles.rotulo}>
    Monitoramento de anomalias
  </Text>

  <Text style={styles.informacao}>
    Janelas consecutivas com anomalia: {consecutivas}
  </Text>

  <Text style={styles.informacao}>
    Alertas experimentais gerados: {totalAlertas}
  </Text>

  <Text style={styles.informacao}>
    Critério: 3 janelas consecutivas e intervalo mínimo
    de 300 segundos simulados entre alertas.
  </Text>
</View>

        {ultimoAlerta && (
        <View style={styles.alertaExperimental}>
            <Text style={styles.alertaTitulo}>
            ⚠️ Alerta experimental de anomalia persistente
            </Text>

            <Text style={styles.alertaTexto}>
            O Isolation Forest identificou pelo menos três janelas
            consecutivas acima do limiar experimental.
            </Text>

            <Text style={styles.alertaTexto}>
            Último alerta: janela {ultimoAlerta.janela},
            tempo WESAD {ultimoAlerta.inicio_s}s.
            </Text>

            <Text style={styles.alertaTexto}>
            Este alerta não indica diagnóstico, crise ou
            sobrecarga sensorial confirmada.
            </Text>
        </View>
        )}
    
      {carregando && <ActivityIndicator color="#315D50" />}

      {erro !== '' && (
        <Text style={styles.erro}>{erro}</Text>
      )}

      {resultado && (
        <View style={styles.resultado}>
          <Text style={styles.rotulo}>
            Última janela: {resultado.janela}
          </Text>

          <Text style={styles.informacao}>
            Intervalo WESAD: {resultado.inicio_s}s – {resultado.fim_s}s
          </Text>

          <Text style={styles.numero}>
            Score: {resultado.score_modelo.toFixed(4)}
          </Text>

          <Text style={styles.informacao}>
            Limiar: {resultado.limiar.toFixed(4)}
          </Text>

          <Text style={styles.destaque}>
            {resultado.indicador_experimental === 1
              ? 'Anomalia experimental identificada'
              : 'Abaixo do limiar de anomalia'}
          </Text>
        </View>
      )}

      <Text style={styles.rodape}>
        Simulação com registros do WESAD, não medições ao vivo.
        O resultado não identifica clinicamente sobrecarga sensorial.
      </Text>
    </View>
  );
}

const VERDE = '#315D50';

const styles = StyleSheet.create({
  cartao: {
    backgroundColor: '#E7EEE5',
    padding: 18,
    borderRadius: 18,
    gap: 12,
  },
  titulo: {fontSize: 19, fontWeight: '700', color: '#253E39'},
  descricao: {fontSize: 14, lineHeight: 21, color: '#536960'},
  rotulo: {fontSize: 14, fontWeight: '700', color: '#253E39'},
  selecao: {flexDirection: 'row', gap: 8},
  opcao: {
    padding: 10,
    paddingHorizontal: 13,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BCCABD',
  },
  selecionado: {backgroundColor: VERDE, borderColor: VERDE},
  opcaoTexto: {fontSize: 13, color: VERDE, fontWeight: '600'},
  textoSelecionado: {color: '#FFFFFF'},
  informacao: {fontSize: 13, color: '#536960'},
  controles: {flexDirection: 'row', gap: 7},
  botao: {
    flex: 1,
    backgroundColor: VERDE,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  botaoTexto: {color: '#FFFFFF', fontWeight: '700'},
  botaoSecundario: {
    flex: 1,
    borderWidth: 1,
    borderColor: VERDE,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  botaoSecundarioTexto: {color: VERDE, fontWeight: '700'},
  desabilitado: {opacity: 0.4},
  status: {fontWeight: '700', color: '#253E39'},
  barra: {height: 9, backgroundColor: '#CCD9CC', borderRadius: 10},
  progresso: {
    height: 9,
    borderRadius: 10,
    backgroundColor: VERDE,
  },
  resultado: {
    backgroundColor: '#FFFEFA',
    borderRadius: 12,
    padding: 16,
    gap: 9,
  },
  numero: {fontSize: 21, fontWeight: '700', color: '#253E39'},
  destaque: {fontSize: 15, fontWeight: '600', color: VERDE},
  erro: {fontSize: 13, color: '#852D24'},
  rodape: {fontSize: 12, lineHeight: 18, color: '#536960'},


alertaExperimental: {
  backgroundColor: '#FFF1DB',
  borderColor: '#D5A44E',
  borderWidth: 1,
  borderRadius: 12,
  padding: 16,
  gap: 9,
},
alertaTitulo: {
  fontSize: 16,
  fontWeight: '700',
  color: '#805413',
},
alertaTexto: {
  fontSize: 13,
  lineHeight: 20,
  color: '#805413',
},

});
