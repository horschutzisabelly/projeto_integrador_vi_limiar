import React, {useState} from 'react';
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  View,
} from 'react-native';

import {gravarEvento, lerEventos, gravarAnalise, lerAnalises} from './src/services/bancoLocal';
import Inicio from './src/screens/inicio';
import Login from './src/screens/login';
import Cadastro from './src/screens/cadastro';
import RecuperarSenha from './src/screens/recuperarSenha';
import NovaSenha from './src/screens/novaSenha';
import Painel from './src/screens/painel';
import Alerta from './src/screens/alerta';
import Historico from './src/screens/historico';
import DetalhesEvento from './src/screens/detalhesEventos';
import Configuracoes from './src/screens/configuracao';
import FeedbackScreen from './src/screens/feedbackScreen';
import AnaliseIA from './src/screens/analiseIA';

import type {Evento} from './src/screens/detalhesEventos';
import type {FeedbackResposta} from './src/screens/feedbackScreen';
import type {RegistroAnaliseIA} from './src/types/analiseIA';

import BottomNavigation from './src/components/bottomNavigation';
import type {
  DestinoNavegacao,
} from './src/components/bottomNavigation';

import {useSettings} from './src/hooks/useSettings';

type Tela =
  | 'inicio'
  | 'login'
  | 'cadastro'
  | 'recuperarSenha'
  | 'novaSenha'
  | 'painel'
  | 'alerta'
  | 'historico'
  | 'detalhes'
  | 'feedback'
  | 'configuracoes'
  | 'analiseIA';

type OrigemDetalhes = 'alerta' | 'historico';

const TEXTOS_FEEDBACK: Record<FeedbackResposta, string> = {
  correspondeu: 'Sim, correspondeu',
  falso_alerta: 'Não, foi um falso alerta',
  nao_sei: 'Não sei dizer',
};

// Evento ficticio original do aplicativo, separado das previsoes da IA.
const EVENTO_INICIAL: Evento = {
  id: 'evento-exemplo-01',
  data: '28 out 2026',
  horario: '09:42',
  avisoLido: false,
  normalizado: false,
};

export default function App() {
  const [tela, setTela] = useState<Tela>('inicio');

  const [eventos, setEventos] = useState<Evento[]>(() => {
    const anteriores = lerEventos();
    if (anteriores.length) return anteriores;
    gravarEvento(EVENTO_INICIAL);
    return [EVENTO_INICIAL];
  });
  const [idDetalhes, setIdDetalhes] = useState(eventos[0].id);
  const evento = eventos[0];
  const detalhe = eventos.find(item => item.id === idDetalhes) ?? evento;
  const [registrosIA, setRegistrosIA] = useState(lerAnalises);

  function persistirEvento(valor: Evento) {
    gravarEvento(valor);
    setEventos(lerEventos());
  }

  const [origemDetalhes, setOrigemDetalhes] =
    useState<OrigemDetalhes>('historico');

  const {
    preferencias,
    mensagem,
    alterar,
    ajustarVolume,
    salvar,
  } = useSettings();

  const mostrarNavegacao =
    tela === 'painel' ||
    tela === 'alerta' ||
    tela === 'historico' ||
    tela === 'detalhes' ||
    tela === 'configuracoes';

  const abaSelecionada: DestinoNavegacao =
    tela === 'detalhes'
      ? 'historico'
      : tela === 'alerta'
        ? 'alerta'
        : tela === 'configuracoes'
          ? 'configuracoes'
          : tela === 'historico'
            ? 'historico'
            : 'painel';

  function abrirDetalhes(origem: OrigemDetalhes, id = evento.id) {
    setIdDetalhes(id);
    setOrigemDetalhes(origem);
    setTela('detalhes');
  }

  function voltarPainel() {
    setTela('painel');
  }

  function simularAlteracao() {
    const agora = new Date();
    const novo = {...EVENTO_INICIAL, id: 'evento-' + agora.getTime(), data: agora.toLocaleDateString('pt-BR'), horario: agora.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})};
    persistirEvento(novo);
    setIdDetalhes(novo.id);
    setTela('alerta');
  }

  function confirmarAviso() {
    persistirEvento({...evento, avisoLido: true});
  }

  function simularNormalizacao() {
    persistirEvento({...evento, normalizado: true, horarioNormalizacao: new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})});
    setIdDetalhes(evento.id);
    setTela('feedback');
  }

  async function salvarFeedback(novaResposta: FeedbackResposta) {
    persistirEvento({...detalhe, feedback: TEXTOS_FEEDBACK[novaResposta]});
    setOrigemDetalhes('historico');
    setTela('detalhes');

    Alert.alert(
      'Resposta registrada',
      'Sua resposta foi associada ao evento neste aparelho.',
    );
  }

  function finalizarSessao() {
    // TODO: encerrar a sessao quando a autenticacao for integrada.
    setTela('login');
  }

  function registrarAnaliseIA(registro: RegistroAnaliseIA) {
    gravarAnalise(registro);
    setRegistrosIA(atual => [registro, ...atual].slice(0, 50));
  }

  if (tela === 'feedback') {
    return (
      <FeedbackScreen
        horarioEvento={detalhe.horario}
        respostaInicial={(Object.keys(TEXTOS_FEEDBACK) as FeedbackResposta[]).find(chave => TEXTOS_FEEDBACK[chave] === detalhe.feedback)}
        onVoltar={() => abrirDetalhes('historico', detalhe.id)}
        onResponderDepois={() => setTela('historico')}
        onSalvar={salvarFeedback}
      />
    );
  }

  return (
    <SafeAreaView style={styles.tela}>
      <View style={styles.conteudo}>
        {tela === 'inicio' && (
          <Inicio onComecar={() => setTela('login')} />
        )}

        {tela === 'login' && (
          <Login
            onEntrar={() => setTela('painel')}
            onRecuperarSenha={() => setTela('recuperarSenha')}
            onCadastrar={() => setTela('cadastro')}
          />
        )}

        {tela === 'cadastro' && (
          <Cadastro
            onVoltarLogin={() => setTela('login')}
            onCadastroConcluido={() => {
              setTela('login');

              Alert.alert(
                'Cadastro demonstrado',
                'Nenhuma conta foi salva. Para testar o acesso, continue usando alex@exemplo.com e Limiar123.',
              );
            }}
          />
        )}

        {tela === 'recuperarSenha' && (
          <RecuperarSenha
            onVoltarLogin={() => setTela('login')}
            onAbrirLinkExemplo={() => setTela('novaSenha')}
          />
        )}

        {tela === 'novaSenha' && (
          <NovaSenha
            onVoltarLogin={() => setTela('login')}
            onConcluido={() => {
              setTela('login');
              Alert.alert('Redefinição demonstrada');
            }}
          />
        )}

        {tela === 'painel' && (
          <Painel
            alteracaoAtiva={!evento.normalizado}
            onSimularAlteracao={simularAlteracao}
            onAbrirAlerta={() => setTela('alerta')}
            onAbrirHistorico={() => setTela('historico')}
            onAbrirAnaliseIA={() => setTela('analiseIA')}
            ultimoRegistroIA={registrosIA[0]}
          />
        )}

        {tela === 'analiseIA' && (
          <AnaliseIA
            registros={registrosIA}
            onRegistrar={registrarAnaliseIA}
            onVoltar={voltarPainel}
            onVerHistorico={() => setTela('historico')}
          />
        )}

        {tela === 'alerta' && (
          <Alerta
            confirmado={evento.avisoLido}
            onConfirmar={confirmarAviso}
            onAbrirDetalhes={() => abrirDetalhes('alerta')}
            onAbrirHistorico={() => setTela('historico')}
            onSimularNormalizacao={() => {
              if (evento.normalizado) {
                setIdDetalhes(evento.id);
                setTela('feedback');
              } else {
                simularNormalizacao();
              }
            }}
          />
        )}

        {tela === 'historico' && (
          <Historico
            eventos={eventos}
            registrosIA={registrosIA}
            onAbrirEvento={id => abrirDetalhes('historico', id)}
            onAbrirAnaliseIA={() => setTela('analiseIA')}
            onVoltarPainel={voltarPainel}
          />
        )}

        {tela === 'detalhes' && (
          <DetalhesEvento
            evento={detalhe}
            onVoltar={() => setTela(origemDetalhes)}
            onVoltarPainel={voltarPainel}
            onAbrirFeedback={() => {
              if (detalhe.normalizado) {
                setTela('feedback');
              }
            }}
          />
        )}

        {tela === 'configuracoes' && (
          <Configuracoes
            preferencias={preferencias}
            mensagem={mensagem}
            onAlterarSom={valor => alterar('som', valor)}
            onAlterarNotificacoes={valor => alterar('notificacoes', valor)}
            onAjustarVolume={ajustarVolume}
            onSalvar={salvar}
            onVoltarPainel={voltarPainel}
            onFinalizarSessao={finalizarSessao}
          />
        )}
      </View>

      {mostrarNavegacao && (
        <BottomNavigation
          selecionado={abaSelecionada}
          onNavegar={destino => setTela(destino)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: '#FFFEFA',
  },
  conteudo: {
    flex: 1,
  },
});
