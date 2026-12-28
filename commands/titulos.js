// TITANBOT - SISTEMA DE TÍTULOS
'use strict';

const { obtenerUsuario } = require('./datosUsuarios');

const TITULOS = [
  ['🌱','Novato'],['🥉','Principiante'],['⚔️','Guerrero'],['🛡️','Defensor'],
  ['🏹','Cazador'],['🔥','Combatiente'],['🧙','Hechicero'],['🗡️','Espadachín'],
  ['👑','Campeón'],['💎','Élite'],['🌟','Maestro'],['⚡','Imparable'],
  ['🌌','Mítico'],['👹','Destructor'],['🐲','Cazador de Dragones'],['🔱','Señor Supremo'],
  ['💀','Inmortal'],['🌠','Celestial'],['🏆','Leyenda'],['🔥','TITÁN'],
  ['🪐','Explorador Cósmico'],['🌋','Señor del Caos'],['🪽','Eterno'],['🧿','Vigilante'],
  ['🌑','Soberano de la Noche'],['⚜️','Gran Comandante'],['🐉','Domadragones'],
  ['💠','Ascendido'],['🌠','Mito Viviente'],['👑','Emperador TITAN']
].map(([emoji, nombre], i) => ({ nivel: i + 1, emoji, nombre, requisito: `Nivel ${i + 1}` }));

function nivelDe(usuario) {
  const n = Number(usuario?.nivel ?? usuario?.level ?? 1);
  return Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
}
function obtenerTitulo(nivel) {
  const n = Math.max(1, Number(nivel) || 1);
  let actual = TITULOS[0];
  for (const t of TITULOS) if (n >= t.nivel) actual = t;
  return actual;
}
function contarDesbloqueados(nivel) {
  return TITULOS.filter(t => nivel >= t.nivel).length;
}
function siguienteTitulo(nivel) {
  return TITULOS.find(t => t.nivel > nivel) || null;
}
async function responder(sock, chat, text, msg) {
  await sock.sendMessage(chat, { text }, msg ? { quoted: msg } : {});
}
async function titulosComando(sock, chat, comando, args = [], id, msg) {
  const cmd = String(comando || '').toLowerCase();
  if (!['titulo', 'titulos', 'tituloestado', 'tituloproximo', 'tituloayuda'].includes(cmd)) return false;

  let usuario;
  try { usuario = obtenerUsuario(id) || {}; }
  catch { usuario = {}; }
  const nivel = nivelDe(usuario);

  if (cmd === 'titulo' || cmd === 'tituloproximo') {
    const actual = obtenerTitulo(nivel);
    const next = siguienteTitulo(nivel);
    const text = cmd === 'tituloproximo'
      ? (next
          ? `🔒 *SIGUIENTE TÍTULO*\n\n${next.emoji} *${next.nombre}*\n⭐ Nivel necesario: ${next.nivel}\n📈 Te faltan ${next.nivel - nivel} nivel(es).`
          : '👑 ¡Ya desbloqueaste todos los títulos disponibles!')
      : `🎖️ *TU TÍTULO ACTUAL*\n\n${actual.emoji} *${actual.nombre}*\n⭐ Nivel: ${nivel}\n🏆 Desbloqueados: ${contarDesbloqueados(nivel)}/${TITULOS.length}\n` +
        (next ? `\n🔒 Siguiente: ${next.emoji} ${next.nombre} (nivel ${next.nivel}).` : '\n👑 Has alcanzado el título máximo.');
    await responder(sock, chat, text, msg);
    return true;
  }

  if (cmd === 'tituloestado') {
    const actual = obtenerTitulo(nivel), next = siguienteTitulo(nivel);
    await responder(sock, chat,
      `📊 *PROGRESO DE TÍTULOS*\n\nNivel actual: *${nivel}*\nTítulo: ${actual.emoji} *${actual.nombre}*\nDesbloqueados: *${contarDesbloqueados(nivel)}/${TITULOS.length}*\n` +
      (next ? `\nPróximo: ${next.emoji} *${next.nombre}*\nNivel requerido: ${next.nivel}\nFaltan: ${next.nivel - nivel}` : '\n\n🏆 ¡Colección completada!'), msg);
    return true;
  }

  if (cmd === 'tituloproximo') return true;

  if (cmd === 'tituloayuda') {
    await responder(sock, chat, '🎖️ *COMANDOS DE TÍTULOS*\n\n.titulo — muestra tu título actual\n.titulos — lista todos los títulos\n.tituloestado — muestra tu progreso\n.tituloproximo — revela el siguiente título', msg);
    return true;
  }

  if (cmd === 'titulos') {
    const lines = TITULOS.map(t => `${nivel >= t.nivel ? '✅' : '🔒'} ${t.nivel}. ${t.emoji} ${t.nombre}${nivel < t.nivel ? ` — nivel ${t.nivel}` : ''}`);
    await responder(sock, chat, `🎖️ *COLECCIÓN DE TÍTULOS TITANBOT*\n\n${lines.join('\n')}\n\n🏆 Desbloqueados: *${contarDesbloqueados(nivel)}/${TITULOS.length}*`, msg);
    return true;
  }
  return false;
}

titulosComando.obtenerTitulo = obtenerTitulo;
titulosComando.contarDesbloqueados = contarDesbloqueados;
titulosComando.lista = TITULOS;
module.exports = titulosComando;
