// =====================================================
// ⚔️ CLASH ROYALE 5.0 - TITANBOT
// API oficial de Supercell. Requiere CLASH_ROYALE_API_KEY.
// Node.js 22+ | CommonJS
// =====================================================

const BASE = String(process.env.CLASH_ROYALE_API_BASE || 'https://api.clashroyale.com/v1').replace(/\/+$/, '');
const TIMEOUT = 18000;
const MAX_TEXT = 3500;

const limpiar = value => String(value ?? '—').replace(/[<>]/g, '').replace(/[\u0000-\u001F]/g, ' ').trim() || '—';
const numero = value => Number(value || 0).toLocaleString('es-CO');
const normalizarTag = value => String(value || '').trim().replace(/^#/, '').replace(/O/g, '0').toUpperCase();
const tagValido = tag => /^[0289CGJLPQRUVY]{3,15}$/.test(tag);
const pie = (titulo, cuerpo) => `╭━━━〔 ${titulo} 〕━━━╮\n\n${cuerpo}\n\n╰━━━━━━━━━━━━━━━━━━━━╯`;
const recortar = texto => String(texto || '').length > MAX_TEXT ? `${String(texto).slice(0, MAX_TEXT - 35)}\n…\n📌 Contenido reducido para WhatsApp.` : texto;

async function pedir(endpoint) {
  const token = process.env.CLASH_ROYALE_API_KEY;
  if (!token) {
    const error = new Error('Falta CLASH_ROYALE_API_KEY en .env');
    error.code = 'NO_KEY';
    throw error;
  }

  let response;
  try {
    response = await fetch(`${BASE}${endpoint}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT)
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      const timeoutError = new Error('La API tardó demasiado en responder.');
      timeoutError.code = 'TIMEOUT';
      throw timeoutError;
    }
    throw error;
  }

  let data = {};
  try { data = await response.json(); } catch { /* respuesta sin JSON */ }
  if (!response.ok) {
    const error = new Error(data?.message || data?.reason || `HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function errorTexto(error) {
  if (error.code === 'NO_KEY') return '⚙️ Falta configurar CLASH_ROYALE_API_KEY en el archivo .env de TITANBOT.';
  if (error.code === 'TIMEOUT') return '⏳ Clash Royale está tardando en responder. Inténtalo de nuevo en un momento.';
  if ([401, 403].includes(error.status)) return '🔐 Supercell rechazó la clave o la IP de salida de FadeHost. Revisa la API key y la IP autorizada en el portal oficial.';
  if (error.status === 404) return '❌ No encontré ese jugador o clan. Comprueba que la etiqueta esté escrita correctamente.';
  if (error.status === 429) return '⏳ Se alcanzó el límite de consultas de la API. Espera un poco antes de volver a intentarlo.';
  return `❌ Error consultando Clash Royale: ${limpiar(error.message)}`;
}

function tagDesdeArgs(args) {
  return normalizarTag(Array.isArray(args) ? args.join(' ') : args);
}

function tagsDesdeArgs(args) {
  const texto = Array.isArray(args) ? args.join(' ') : String(args || '');
  const encontrados = texto.toUpperCase().match(/#?[0289CGJLPQRUVY]{3,15}/g) || [];
  return encontrados.map(normalizarTag).filter(tagValido).slice(0, 2);
}

function batallaLinea(batalla, indice) {
  const propio = batalla.team?.[0] || {};
  const rival = batalla.opponent?.[0] || {};
  const coronasPropias = Number(propio.crowns || 0);
  const coronasRival = Number(rival.crowns || 0);
  const resultado = coronasPropias > coronasRival ? '🏆 VICTORIA' : coronasPropias < coronasRival ? '❌ DERROTA' : '🤝 EMPATE';
  return `${indice + 1}. ${resultado}\n   👑 ${coronasPropias} - ${coronasRival} coronas\n   🎮 ${limpiar(batalla.gameMode?.name || batalla.type)}`;
}

function resumenJugador(jugador) {
  return `👤 ${limpiar(jugador.name)}\n🏷️ ${limpiar(jugador.tag)}\n🏆 Copas: ${numero(jugador.trophies)}\n🏅 Récord: ${numero(jugador.bestTrophies)}\n⭐ Nivel de rey: ${numero(jugador.expLevel)}\n🏟️ Arena: ${limpiar(jugador.arena?.name)}\n🏰 Clan: ${limpiar(jugador.clan?.name || 'Sin clan')}`;
}

async function jugadorPorTag(tag) {
  return pedir(`/players/${encodeURIComponent(`#${tag}`)}`);
}

async function enviar(sock, chat, titulo, cuerpo) {
  await sock.sendMessage(chat, { text: recortar(pie(titulo, cuerpo)) });
}

async function ejecutar(sock, chat, comando, args) {
  const cmd = String(comando || '').toLowerCase();
  const jugadorCmd = ['crperfil', 'crcopas', 'crcartas', 'crmazo', 'crbatallas', 'crestadisticas'];
  const clanCmd = ['crclan', 'crmiembros'];
  const todos = [...jugadorCmd, ...clanCmd, 'crranking', 'crcomparar'];
  if (!todos.includes(cmd)) return false;

  try {
    // Comparación directa entre dos perfiles públicos.
    if (cmd === 'crcomparar') {
      const tags = tagsDesdeArgs(args);
      if (tags.length !== 2) {
        await enviar(sock, chat, '⚔️ COMPARADOR 5.0', 'Compara dos jugadores usando sus etiquetas.\n\nEjemplo:\n.crcomparar #TAG1 #TAG2');
        return true;
      }
      const [a, b] = await Promise.all(tags.map(jugadorPorTag));
      const diferencia = Number(a.trophies || 0) - Number(b.trophies || 0);
      const ventaja = diferencia === 0 ? '🤝 Están igualados en copas.' : diferencia > 0 ? `👑 ${limpiar(a.name)} tiene ${numero(Math.abs(diferencia))} copas más.` : `👑 ${limpiar(b.name)} tiene ${numero(Math.abs(diferencia))} copas más.`;
      const cuerpo = `🥊 JUGADOR A\n${limpiar(a.name)} · ${limpiar(a.tag)}\n🏆 ${numero(a.trophies)} copas\n🏅 Récord: ${numero(a.bestTrophies)}\n⭐ Nivel: ${numero(a.expLevel)}\n🏟️ ${limpiar(a.arena?.name)}\n\n🥊 JUGADOR B\n${limpiar(b.name)} · ${limpiar(b.tag)}\n🏆 ${numero(b.trophies)} copas\n🏅 Récord: ${numero(b.bestTrophies)}\n⭐ Nivel: ${numero(b.expLevel)}\n🏟️ ${limpiar(b.arena?.name)}\n\n📊 RESULTADO\n${ventaja}`;
      await enviar(sock, chat, '⚔️ COMPARACIÓN DE JUGADORES', cuerpo);
      return true;
    }

    if (cmd === 'crranking') {
      const data = await pedir('/locations/global/rankings/players?limit=10');
      const lista = (data.items || []).slice(0, 10).map((jugador, indice) => `${indice + 1}. ${limpiar(jugador.name)}\n   🏆 ${numero(jugador.trophies)} copas · 🏷️ ${limpiar(jugador.tag)}`).join('\n\n') || 'No hay datos de ranking disponibles.';
      await enviar(sock, chat, '🌍 TOP MUNDIAL DE JUGADORES', lista);
      return true;
    }

    const tag = tagDesdeArgs(args);
    if (!tag) {
      await enviar(sock, chat, '⚔️ CLASH ROYALE 5.0', '👤 .crperfil #TAG\n🏆 .crcopas #TAG\n📊 .crestadisticas #TAG\n🃏 .crcartas #TAG\n🎴 .crmazo #TAG\n⚔️ .crbatallas #TAG\n🏰 .crclan #TAG\n👥 .crmiembros #TAG\n🌍 .crranking\n🥊 .crcomparar #TAG1 #TAG2');
      return true;
    }
    if (!tagValido(tag)) {
      await sock.sendMessage(chat, { text: '❌ Etiqueta no válida. Ejemplo: .crperfil #2ABCDEF' });
      return true;
    }

    const enc = encodeURIComponent(`#${tag}`);
    if (clanCmd.includes(cmd)) {
      const clan = await pedir(`/clans/${enc}`);
      if (cmd === 'crmiembros') {
        const data = await pedir(`/clans/${enc}/members`);
        const miembros = (data.items || []).slice(0, 30).map((miembro, indice) => `${indice + 1}. ${limpiar(miembro.name)}\n   🏆 ${numero(miembro.trophies)} · ${limpiar(miembro.role)}`).join('\n') || 'No hay miembros disponibles.';
        await enviar(sock, chat, `👥 MIEMBROS · ${limpiar(clan.name).toUpperCase()}`, `🏷️ ${limpiar(clan.tag)}\n👥 ${numero(clan.members)}/50 miembros\n\n${miembros}\n\n📌 Se muestran hasta 30 miembros.`);
      } else {
        await enviar(sock, chat, '🏰 INFORMACIÓN DEL CLAN', `🏰 Nombre: ${limpiar(clan.name)}\n🏷️ Etiqueta: ${limpiar(clan.tag)}\n🏆 Puntuación: ${numero(clan.clanScore)}\n👥 Miembros: ${numero(clan.members)}/50\n⚔️ Trofeos de guerra: ${numero(clan.clanWarTrophies)}\n📌 Requisito: ${numero(clan.requiredTrophies)} copas\n🔓 Tipo: ${limpiar(clan.type)}\n\n📝 ${limpiar(clan.description).slice(0, 350)}`);
      }
      return true;
    }

    const jugador = await jugadorPorTag(tag);
    if (cmd === 'crcopas') {
      await enviar(sock, chat, '🏆 COPAS Y ARENA', `👤 ${limpiar(jugador.name)}\n🏷️ ${limpiar(jugador.tag)}\n🏆 Trofeos actuales: ${numero(jugador.trophies)}\n🏅 Récord personal: ${numero(jugador.bestTrophies)}\n🏟️ Arena: ${limpiar(jugador.arena?.name)}\n⭐ Nivel de rey: ${numero(jugador.expLevel)}`);
      return true;
    }

    if (cmd === 'crperfil') {
      const texto = pie('👤 PERFIL CLASH ROYALE 5.0', `${resumenJugador(jugador)}\n🃏 Cartas desbloqueadas: ${numero(jugador.cards?.length)}\n🏅 Victorias: ${numero(jugador.wins)}\n⚔️ Ataques ganados: ${numero(jugador.attackWins)}\n🛡️ Defensas ganadas: ${numero(jugador.defenseWins)}`);
      const icono = jugador.iconUrls?.medium || jugador.iconUrls?.large;
      if (icono) await sock.sendMessage(chat, { image: { url: icono }, caption: recortar(texto) });
      else await sock.sendMessage(chat, { text: recortar(texto) });
      return true;
    }

    if (cmd === 'crcartas' || cmd === 'crmazo') {
      const cartas = cmd === 'crmazo' ? (jugador.currentDeck || []) : (jugador.cards || []);
      const limite = cmd === 'crmazo' ? 8 : 40;
      const lista = cartas.slice(0, limite).map((carta, indice) => {
        const rareza = carta.rarity ? ` · ${limpiar(carta.rarity)}` : '';
        const nivel = `Nivel ${numero(carta.level)}${carta.maxLevel ? `/${numero(carta.maxLevel)}` : ''}`;
        const elixir = carta.elixirCost != null ? ` · 💧 ${carta.elixirCost}` : '';
        return `${indice + 1}. ${limpiar(carta.name)}${rareza}\n   ${nivel}${elixir}`;
      }).join('\n') || 'No hay datos de cartas disponibles.';
      const promedio = cartas.length ? (cartas.reduce((suma, carta) => suma + Number(carta.elixirCost || 0), 0) / cartas.length).toFixed(1) : '—';
      const raridades = {};
      for (const carta of cartas) {
        const rareza = limpiar(carta.rarity || 'Sin dato');
        raridades[rareza] = (raridades[rareza] || 0) + 1;
      }
      const resumenRarezas = Object.entries(raridades).map(([rareza, cantidad]) => `${rareza}: ${cantidad}`).join(' · ') || 'Sin información';
      await enviar(sock, chat, cmd === 'crmazo' ? '🎴 MAZO ACTUAL' : '🃏 COLECCIÓN DE CARTAS', `👤 ${limpiar(jugador.name)} · ${limpiar(jugador.tag)}\n\n${lista}\n\n📚 Cartas mostradas: ${numero(Math.min(cartas.length, limite))}\n✨ Rarezas: ${resumenRarezas}${cmd === 'crmazo' ? `\n💧 Coste medio de elixir: ${promedio}` : ''}`);
      return true;
    }

    const batallas = await pedir(`/players/${enc}/battlelog`);
    if (cmd === 'crbatallas') {
      const lista = (batallas || []).slice(0, 10).map((batalla, indice) => batallaLinea(batalla, indice)).join('\n\n') || 'No hay batallas recientes disponibles.';
      await enviar(sock, chat, '⚔️ ÚLTIMAS BATALLAS', `👤 ${limpiar(jugador.name)} · ${limpiar(jugador.tag)}\n\n${lista}`);
      return true;
    }

    const total = (batallas || []).length;
    let victorias = 0, derrotas = 0, empates = 0, coronas = 0, coronasRival = 0;
    for (const batalla of batallas || []) {
      const propias = Number(batalla.team?.[0]?.crowns || 0);
      const rivales = Number(batalla.opponent?.[0]?.crowns || 0);
      coronas += propias;
      coronasRival += rivales;
      if (propias > rivales) victorias++;
      else if (propias < rivales) derrotas++;
      else empates++;
    }
    const porcentaje = total ? ((victorias / total) * 100).toFixed(1) : '0.0';
    const racha = (() => {
      let cantidad = 0;
      let tipo = null;
      for (const batalla of batallas || []) {
        const propias = Number(batalla.team?.[0]?.crowns || 0);
        const rivales = Number(batalla.opponent?.[0]?.crowns || 0);
        const resultado = propias > rivales ? 'V' : propias < rivales ? 'D' : 'E';
        if (tipo === null) tipo = resultado;
        if (resultado !== tipo) break;
        cantidad++;
      }
      return cantidad ? `${cantidad} ${tipo === 'V' ? 'victoria(s)' : tipo === 'D' ? 'derrota(s)' : 'empate(s)'}` : 'Sin datos';
    })();
    await enviar(sock, chat, '📊 ESTADÍSTICAS AVANZADAS', `👤 ${limpiar(jugador.name)} · ${limpiar(jugador.tag)}\n\n⚔️ Batallas analizadas: ${numero(total)}\n🏆 Victorias: ${numero(victorias)}\n❌ Derrotas: ${numero(derrotas)}\n🤝 Empates: ${numero(empates)}\n📈 Porcentaje de victorias: ${porcentaje}%\n🔥 Resultado consecutivo reciente: ${racha}\n👑 Coronas conseguidas: ${numero(coronas)}\n🛡️ Coronas recibidas: ${numero(coronasRival)}\n\n📌 Cálculo basado en el historial reciente que entrega la API.`);
    return true;
  } catch (error) {
    await sock.sendMessage(chat, { text: errorTexto(error) });
    return true;
  }
}

module.exports = ejecutar;
module.exports.ejecutar = ejecutar;
