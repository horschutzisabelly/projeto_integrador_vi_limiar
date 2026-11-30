import {openDatabaseSync, type SQLiteDatabase} from 'expo-sqlite';
import type {Evento} from '../screens/detalhesEventos';
import type {RegistroAnaliseIA} from '../types/analiseIA';
import type {Preferencias} from '../hooks/useSettings';

let conexao: SQLiteDatabase | undefined;

function banco() {
  if (conexao) return conexao;
  const db = openDatabaseSync('limiar.db');
  db.execSync(`
    CREATE TABLE IF NOT EXISTS analises (
      id TEXT PRIMARY KEY NOT NULL, registro TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS eventos (
      id TEXT PRIMARY KEY NOT NULL, registro TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS preferencias (
      id INTEGER PRIMARY KEY CHECK(id=1), registro TEXT NOT NULL
    );
  `);
  conexao = db;
  return db;
}

export function lerAnalises(): RegistroAnaliseIA[] {
  return banco().getAllSync<{registro: string}>(
    'SELECT registro FROM analises ORDER BY rowid DESC LIMIT 50'
  ).map(linha => JSON.parse(linha.registro));
}

export function gravarAnalise(registro: RegistroAnaliseIA) {
  banco().withTransactionSync(() => {
    banco().runSync('INSERT INTO analises(id, registro) VALUES (?, ?)', registro.id, JSON.stringify(registro));
    banco().runSync('DELETE FROM analises WHERE rowid < (SELECT rowid FROM analises ORDER BY rowid DESC LIMIT 1 OFFSET 49)');
  });
}

export function lerEventos(): Evento[] {
  return banco().getAllSync<{registro: string}>(
    'SELECT registro FROM eventos ORDER BY rowid DESC'
  ).map(linha => JSON.parse(linha.registro));
}

export function gravarEvento(evento: Evento) {
  banco().runSync(
    'INSERT INTO eventos(id, registro) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET registro=excluded.registro',
    evento.id, JSON.stringify(evento)
  );
}

export function lerPreferencias(): Preferencias {
  const linha = banco().getFirstSync<{registro: string}>('SELECT registro FROM preferencias WHERE id=1');
  return linha ? JSON.parse(linha.registro) : {som: false, notificacoes: false, volume: 25};
}

export function gravarPreferencias(valor: Preferencias) {
  banco().runSync('INSERT OR REPLACE INTO preferencias(id, registro) VALUES (1, ?)', JSON.stringify(valor));
}
