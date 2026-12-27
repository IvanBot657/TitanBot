// =====================================================
// TITAN WAR — GUERRA DE CLANES
// Temporadas de 90 días: 45 de guerra + 45 de análisis.
// Batallas de roleplay libre; el participante que se rinde
// con .fin o .merindo concede la victoria al rival.
// Datos separados del sistema antiguo para no sobrescribirlo.
// =====================================================
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'database');
const DB_FILE = path.join(DB_DIR, 'titanwar.json');
const DURACION_DIA = 24 * 60 * 60 * 1000;
const DURACION_TEMPORADA = 90 * DURACION_DIA;
const DIAS_GUERRA = 45;
const PUNTOS_BATALLA = 10;
const PUNTOS_SEMANAL = 250;
const COMANDOS = new Set([
  'titanwar', 'registrarclan', 'clanesmundial', 'clanwar',
  'gruposdisponibles', 'invitarclan', 'aceptarguerra', 'rechazarguerra',
  'unirmeclan', 'salirclan', 'guerra', 'alianza', 'alianzaaceptar',
  'representante', 'batalla', 'fin', 'merindo', 'rendirse',
  'batallasemanal', 'rankingclanes', 'rankingalianzas',
  'estadisticasclan', 'historialguerra'
]);

function baseVacia() {
  return {
    temporada: { numero: 1, inicio: Date.now() },
    clanes: {},
    invitacionesGrupo: {},
    guerrasPendientes: {},
    guerrasActivas: {},
    alianzas: {},
    alianzasPendientes: {},
    batallasActivas: {},
    historial: [],
    semanas: {},
    temporadasAnteriores: []
  };
}
function cargar() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify(baseVacia(), null, 2));
  let d;
  try { d = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch (e) {
    console.error('[TITAN WAR] No se pudo leer titanwar.json:', e.message);
    d = baseVacia();
  }
  const b = baseVacia();
  for (const k of Object.keys(b)) if (d[k] === undefined || d[k] === null) d[k] = b[k];
  if (!d.temporada || typeof d.temporada.inicio !== 'number') d.temporada = b.temporada;
  return d;
}
function guardar(d) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2), 'utf8');
}
function normalizar(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}
function idCorto() { return 'tw_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function jidBonito(jid) { return '@' + String(jid || '').split('@')[0]; }
function menciones(msg) {
  const m = msg?.message || {};
  const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.documentMessage?.contextInfo || {};
  return Array.isArray(ctx.mentionedJid) ? ctx.mentionedJid : [];
}
function obtenerClanGrupo(d, chat) { return Object.values(d.clanes).find(c => c.grupo === chat) || null; }
function obtenerClanUsuario(d, jid) { return Object.values(d.clanes).find(c => c.miembros && c.miembros[jid]) || null; }
function esLider(c, jid) { return !!c && c.lider === jid; }
function esMiembro(c, jid) { return !!c?.miembros?.[jid]; }
function temporadaEstado(d, ahora = Date.now()) {
  let transcurrido = ahora - d.temporada.inicio;
  if (transcurrido >= DURACION_TEMPORADA) {
    d.temporadasAnteriores.unshift({
      numero: d.temporada.numero,
      inicio: d.temporada.inicio,
      fin: d.temporada.inicio + DURACION_TEMPORADA,
      ranking: Object.values(d.clanes).map(c => ({ nombre: c.nombre, puntos: c.puntos || 0, victorias: c.victorias || 0 }))
        .sort((a, b) => b.puntos - a.puntos).slice(0, 20)
    });
    d.temporadasAnteriores = d.temporadasAnteriores.slice(0, 10);
    d.temporada = { numero: d.temporada.numero + Math.floor(transcurrido / DURACION_TEMPORADA), inicio: d.temporada.inicio + Math.floor(transcurrido / DURACION_TEMPORADA) * DURACION_TEMPORADA };
    for (const c of Object.values(d.clanes)) { c.puntos = 0; c.victorias = 0; c.derrotas = 0; }
    d.semanas = {};
    d.historial = d.historial.slice(0, 200);
  }
  transcurrido = ahora - d.temporada.inicio;
  const dia = Math.floor(transcurrido / DURACION_DIA) + 1;
  return { dia, fase: dia <= DIAS_GUERRA ? 'GUERRA' : 'ANÁLISIS', quedan: dia <= DIAS_GUERRA ? DIAS_GUERRA - dia + 1 : 90 - dia + 1 };
}
function semanaActual() { return String(Math.floor(Date.now() / (7 * DURACION_DIA))); }
function nombreGrupo(meta) { return meta?.subject || meta?.name || 'Grupo sin nombre'; }
async function gruposBot(sock) {
  try { return await sock.groupFetchAllParticipating(); }
  catch (e) { console.error('[TITAN WAR] No se pudieron consultar los grupos:', e.message); return {}; }
}
async function esAdminGrupo(sock, chat, jid) {
  if (!chat.endsWith('@g.us')) return false;
  try {
    const meta = await sock.groupMetadata(chat);
    const p = (meta.participants || []).find(x => x.id === jid || x.jid === jid);
    return !!p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}
async function enviar(sock, chat, texto, mentions = []) {
  const payload = { text: texto };
  if (mentions.length) payload.mentions = mentions;
  await sock.sendMessage(chat, payload);
}
function tarjetaClan(c) {
  return `╭━━━〔 🛡️ ${c.nombre.toUpperCase()} 〕━━━╮\n┃ 👥 Miembros registrados: ${Object.keys(c.miembros || {}).length}\n┃ 👑 Líder: ${jidBonito(c.lider)}\n┃ 🎖️ Representante: ${c.representante ? jidBonito(c.representante) : 'Sin elegir'}\n┃ ⚔️ Puntos: ${c.puntos || 0}\n┃ 🏆 Victorias: ${c.victorias || 0}\n┃ 💀 Derrotas: ${c.derrotas || 0}\n┃ 🤝 Alianza: ${c.alianza ? (c.alianza) : 'Ninguna'}\n╰━━━━━━━━━━━━━━━━━━━━╯`;
}
function clanPorNombre(d, nombre) {
  const n = normalizar(nombre);
  return Object.values(d.clanes).find(c => normalizar(c.nombre) === n) || null;
}
function sumarPuntos(d, clan, puntos, resultado) {
  const fase = temporadaEstado(d).fase;
  if (fase !== 'GUERRA') return false;
  clan.puntos = (clan.puntos || 0) + puntos;
  if (resultado === 'victoria') clan.victorias = (clan.victorias || 0) + 1;
  if (resultado === 'derrota') clan.derrotas = (clan.derrotas || 0) + 1;
  return true;
}
function registrarResultado(d, batalla, ganadorJid, perdedorJid, ahora) {
  const ganador = obtenerClanUsuario(d, ganadorJid);
  const perdedor = obtenerClanUsuario(d, perdedorJid);
  const fase = temporadaEstado(d, ahora).fase;
  let puntos = 0;
  if (fase === 'GUERRA' && ganador && perdedor) {
    puntos = batalla.tipo === 'semanal' ? PUNTOS_SEMANAL : PUNTOS_BATALLA;
    sumarPuntos(d, ganador, puntos, 'victoria');
    sumarPuntos(d, perdedor, 0, 'derrota');
  }
  const registro = {
    id: batalla.id,
    tipo: batalla.tipo,
    chat: batalla.chat,
    ganador: ganadorJid,
    perdedor: perdedorJid,
    clanGanador: ganador?.nombre || 'Sin clan',
    clanPerdedor: perdedor?.nombre || 'Sin clan',
    puntos,
    fecha: ahora
  };
  d.historial.unshift(registro);
  d.historial = d.historial.slice(0, 200);
  if (batalla.tipo === 'semanal') {
    const semana = semanaActual();
    d.semanas[semana] ||= {};
    if (ganador) d.semanas[semana][ganador.id] = true;
    if (perdedor) d.semanas[semana][perdedor.id] = true;
  }
  delete d.batallasActivas[batalla.id];
  guardar(d);
  return { ganador, perdedor, puntos, fase };
}

async function clanes(sock, chat, comando, args, id, msg) {
  if (!COMANDOS.has(comando)) return false;
  const d = cargar();
  const fase = temporadaEstado(d);
  const argumento = (args || []).join(' ').trim();
  const clanGrupo = obtenerClanGrupo(d, chat);
  const clanUsuario = obtenerClanUsuario(d, id);
  const citado = menciones(msg)[0] || null;
  const esGrupo = String(chat).endsWith('@g.us');

  switch (comando) {
    case 'titanwar':
    case 'clanwar': {
      const inicio = new Date(d.temporada.inicio).toLocaleDateString('es-CO');
      const finGuerra = new Date(d.temporada.inicio + DIAS_GUERRA * DURACION_DIA).toLocaleDateString('es-CO');
      return enviar(sock, chat, `╭━━━〔 ⚔️ TITAN WAR 〕━━━╮\n┃ 🏆 Temporada: ${d.temporada.numero}\n┃ 📅 Inicio: ${inicio}\n┃ ⚔️ Fase: ${fase.fase}\n┃ 🗓️ Día: ${fase.dia}/90\n┃ ⏳ ${fase.fase === 'GUERRA' ? 'Días de guerra restantes: ' + fase.quedan : 'Días de análisis restantes: ' + fase.quedan}\n┃ 🔥 Fin de guerra: ${finGuerra}\n┃ 🛡️ Clanes: ${Object.keys(d.clanes).length}\n╰━━━━━━━━━━━━━━━━━━━━╯\n${fase.fase === 'GUERRA' ? 'Las batallas suman puntos durante esta fase.' : 'La puntuación está cerrada; el bot analiza los resultados de la temporada.'}`);
    }
    case 'registrarclan': {
      if (!esGrupo) return enviar(sock, chat, '⚠️ Este comando debe utilizarse dentro del grupo que representará al clan.');
      if (obtenerClanGrupo(d, chat)) return enviar(sock, chat, '🛡️ Este grupo ya está registrado como *' + obtenerClanGrupo(d, chat).nombre + '*.');
      if (clanUsuario) return enviar(sock, chat, '⚠️ Ya perteneces al clan *' + clanUsuario.nombre + '*. Sal de ese clan antes de registrar otro.');
      if (!(await esAdminGrupo(sock, chat, id))) return enviar(sock, chat, '🔒 Solo un administrador del grupo puede registrar el clan.');
      const nombre = argumento.replace(/[<>]/g, '').trim();
      if (nombre.length < 3 || nombre.length > 30) return enviar(sock, chat, '📜 Uso: *.registrarclan nombre del clan* (3 a 30 caracteres).');
      if (clanPorNombre(d, nombre)) return enviar(sock, chat, '⚠️ Ya existe un clan con ese nombre.');
      const nuevo = { id: idCorto(), nombre, grupo: chat, lider: id, creadoEn: Date.now(), miembros: { [id]: true }, representante: null, puntos: 0, victorias: 0, derrotas: 0, alianza: null };
      d.clanes[nuevo.id] = nuevo;
      delete d.invitacionesGrupo[chat];
      guardar(d);
      return enviar(sock, chat, `🏆 *CLAN REGISTRADO EN TITAN WAR*\n\n🛡️ Clan: *${nombre}*\n👑 Líder: ${jidBonito(id)}\n\nLos integrantes pueden usar *.unirmeclan*. El líder puede elegir representante con *.representante @usuario*.`, [id]);
    }
    case 'unirmeclan': {
      if (!clanGrupo) return enviar(sock, chat, '⚠️ Este grupo todavía no está registrado. Usa *.registrarclan nombre* con un administrador.');
      if (clanUsuario && clanUsuario.id !== clanGrupo.id) return enviar(sock, chat, '⚠️ Ya estás inscrito en el clan *' + clanUsuario.nombre + '*.');
      clanGrupo.miembros[id] = true;
      guardar(d);
      return enviar(sock, chat, '✅ ' + jidBonito(id) + ' quedó registrado como integrante de *' + clanGrupo.nombre + '*. ', [id]);
    }
    case 'salirclan': {
      if (!clanUsuario) return enviar(sock, chat, 'No estás inscrito en ningún clan.');
      if (clanUsuario.lider === id) return enviar(sock, chat, '👑 El líder no puede salir mientras el clan siga registrado. El grupo debe elegir un nuevo líder con ayuda del propietario del bot.');
      delete clanUsuario.miembros[id];
      if (clanUsuario.representante === id) clanUsuario.representante = null;
      guardar(d);
      return enviar(sock, chat, 'Has salido del clan *' + clanUsuario.nombre + '*.');
    }
    case 'clanesmundial': {
      const lista = Object.values(d.clanes).sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
      if (!lista.length) return enviar(sock, chat, '🌎 Todavía no hay clanes registrados en TITAN WAR.');
      return enviar(sock, chat, '╭━━━〔 🌎 CLANES MUNDIAL 〕━━━╮\n' + lista.map((c, i) => `┃ ${i + 1}. ${c.nombre} — ${c.puntos || 0} pts`).join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━╯');
    }
    case 'gruposdisponibles': {
      const grupos = await gruposBot(sock);
      const lista = Object.entries(grupos).filter(([jid]) => !d.clanes[jid] && !obtenerClanGrupo(d, jid));
      if (!lista.length) return enviar(sock, chat, '📭 No hay otros grupos disponibles sin registrar (o el bot no está agregado a ellos).');
      const texto = lista.slice(0, 30).map(([jid, meta], i) => `${i + 1}. *${nombreGrupo(meta)}*\n   ID: ${jid}`).join('\n');
      return enviar(sock, chat, `╭━━━〔 📡 GRUPOS DISPONIBLES 〕━━━╮\n${texto}\n╰━━━━━━━━━━━━━━━━━━━━╯\n\nPara invitar uno: *.invitarclan nombre exacto del grupo*`);
    }
    case 'invitarclan': {
      if (!clanGrupo || !esLider(clanGrupo, id)) return enviar(sock, chat, '🔒 Solo el líder del clan registrado puede enviar invitaciones.');
      if (!argumento) return enviar(sock, chat, 'Uso: *.invitarclan nombre del grupo*\nConsulta primero con *.gruposdisponibles*.');
      const grupos = await gruposBot(sock);
      const candidatos = Object.entries(grupos).filter(([jid, meta]) => jid !== chat && normalizar(nombreGrupo(meta)).includes(normalizar(argumento)));
      if (!candidatos.length) return enviar(sock, chat, 'No encontré ese grupo entre los grupos donde está TITANBOT. Usa *.gruposdisponibles*.');
      if (candidatos.length > 1) return enviar(sock, chat, 'Encontré varios grupos con ese nombre. Usa *.gruposdisponibles* y escribe un nombre más específico.');
      const [destino, meta] = candidatos[0];
      d.invitacionesGrupo[destino] = { desde: clanGrupo.id, fecha: Date.now() };
      guardar(d);
      await enviar(sock, destino, `╭━━━〔 ⚔️ INVITACIÓN TITAN WAR 〕━━━╮\n┃ El clan *${clanGrupo.nombre}* invita a este grupo a participar en TITAN WAR.\n┃ Para aceptar, un administrador debe escribir *.aceptarguerra*.\n┃ Para rechazar, un administrador debe escribir *.rechazarguerra*.\n╰━━━━━━━━━━━━━━━━━━━━╯`);
      return enviar(sock, chat, '📨 Invitación enviada al grupo *' + nombreGrupo(meta) + '*. El grupo receptor debe aceptarla.');
    }
    case 'guerra': {
      if (!clanGrupo || !esLider(clanGrupo, id)) return enviar(sock, chat, '🔒 Solo el líder de un clan puede declarar una guerra.');
      if (fase.fase !== 'GUERRA') return enviar(sock, chat, '🕊️ La temporada está en fase de análisis. No se pueden iniciar guerras nuevas.');
      const objetivo = clanPorNombre(d, argumento);
      if (!objetivo) return enviar(sock, chat, 'No encontré ese clan. Consulta *.clanesmundial*.');
      if (objetivo.id === clanGrupo.id) return enviar(sock, chat, 'No puedes declarar guerra a tu propio clan.');
      d.guerrasPendientes[objetivo.grupo] = { desde: clanGrupo.id, fecha: Date.now() };
      guardar(d);
      await enviar(sock, objetivo.grupo, `⚔️ *DESAFÍO DE GUERRA TITAN WAR*\nEl clan *${clanGrupo.nombre}* desafía a *${objetivo.nombre}*.\nUn administrador/líder puede responder con *.aceptarguerra* o *.rechazarguerra*.`);
      return enviar(sock, chat, '⚔️ Desafío enviado a *' + objetivo.nombre + '*. Esperando respuesta.');
    }
    case 'aceptarguerra':
    case 'rechazarguerra': {
      if (!esGrupo || !(await esAdminGrupo(sock, chat, id))) return enviar(sock, chat, '🔒 Un administrador del grupo debe responder esta invitación.');
      const invitacionGrupo = d.invitacionesGrupo[chat];
      const guerra = d.guerrasPendientes[chat];
      const alianzaPendiente = d.alianzasPendientes[chat];
      if (!invitacionGrupo && !guerra && !alianzaPendiente) return enviar(sock, chat, '📭 Este grupo no tiene invitaciones pendientes.');
      if (comando === 'rechazarguerra') {
        delete d.invitacionesGrupo[chat]; delete d.guerrasPendientes[chat]; delete d.alianzasPendientes[chat];
        guardar(d);
        return enviar(sock, chat, '❌ Invitación o propuesta rechazada.');
      }
      if (invitacionGrupo) {
        delete d.invitacionesGrupo[chat];
        guardar(d);
        return enviar(sock, chat, '✅ Invitación aceptada. Ahora un administrador puede registrar este grupo con *.registrarclan nombre del clan*.');
      }
      if (guerra) {
        const desde = d.clanes[guerra.desde];
        const destino = clanGrupo;
        if (!desde || !destino) return enviar(sock, chat, 'No se pudo aceptar: uno de los clanes ya no está registrado.');
        const idWar = idCorto();
        d.guerrasActivas[idWar] = { id: idWar, clanA: desde.id, clanB: destino.id, inicio: Date.now() };
        delete d.guerrasPendientes[chat]; guardar(d);
        await enviar(sock, desde.grupo, `✅ *${destino.nombre}* aceptó la guerra contra *${desde.nombre}*. ¡La rivalidad está activa!`);
        return enviar(sock, chat, `⚔️ Guerra aceptada contra *${desde.nombre}*. Las batallas de sus integrantes pueden registrarse con *.batalla @usuario*.`);
      }
      const p = alianzaPendiente;
      const creadora = d.clanes[p.desde];
      if (!creadora || !clanGrupo) return enviar(sock, chat, 'No se pudo aceptar la alianza: revisa que ambos clanes sigan registrados.');
      const allianceId = p.alianzaId || idCorto();
      const alianza = d.alianzas[allianceId] || { id: allianceId, nombre: p.nombre, clanes: [] };
      if (!alianza.clanes.includes(creadora.id)) alianza.clanes.push(creadora.id);
      if (!alianza.clanes.includes(clanGrupo.id)) alianza.clanes.push(clanGrupo.id);
      d.alianzas[allianceId] = alianza;
      for (const cid of alianza.clanes) if (d.clanes[cid]) d.clanes[cid].alianza = alianza.nombre;
      delete d.alianzasPendientes[chat]; guardar(d);
      await enviar(sock, creadora.grupo, `🤝 *${clanGrupo.nombre}* aceptó la alianza *${alianza.nombre}*.`);
      return enviar(sock, chat, `🤝 Alianza *${alianza.nombre}* aceptada. ¡Ahora compiten unidos!`);
    }
    case 'alianza': {
      if (!clanGrupo || !esLider(clanGrupo, id)) return enviar(sock, chat, '🔒 Solo el líder del clan puede proponer una alianza.');
      const separador = argumento.split('|');
      const nombreObjetivo = (separador[0] || '').trim();
      const nombreAlianza = (separador[1] || (clanGrupo.nombre + ' y aliados')).trim();
      const objetivo = clanPorNombre(d, nombreObjetivo);
      if (!objetivo || objetivo.id === clanGrupo.id) return enviar(sock, chat, 'Uso: *.alianza nombre del clan objetivo | nombre de alianza*');
      const alianzaExistente = Object.values(d.alianzas).find(a => a.nombre === nombreAlianza);
      const allianceId = alianzaExistente?.id || idCorto();
      d.alianzasPendientes[objetivo.grupo] = { desde: clanGrupo.id, nombre: nombreAlianza, alianzaId: allianceId, fecha: Date.now() };
      guardar(d);
      await enviar(sock, objetivo.grupo, `🤝 *PROPUESTA DE ALIANZA*\nEl clan *${clanGrupo.nombre}* propone formar la alianza *${nombreAlianza}*.\nAcepta con *.alianzaaceptar ${clanGrupo.nombre}* o usa *.rechazarguerra* para rechazar.`);
      return enviar(sock, chat, '🤝 Propuesta enviada a *' + objetivo.nombre + '*.');
    }
    case 'alianzaaceptar': {
      if (!esGrupo || !(await esAdminGrupo(sock, chat, id))) return enviar(sock, chat, '🔒 Un administrador del grupo debe aceptar la alianza.');
      const p = d.alianzasPendientes[chat];
      if (!p) return enviar(sock, chat, 'No hay propuestas de alianza pendientes.');
      if (argumento && normalizar(argumento) !== normalizar(d.clanes[p.desde]?.nombre)) return enviar(sock, chat, 'El nombre del clan no coincide con la invitación pendiente.');
      const creadora = d.clanes[p.desde];
      if (!creadora || !clanGrupo) return enviar(sock, chat, 'Uno de los clanes ya no está registrado.');
      const allianceId = p.alianzaId || idCorto();
      const alianza = d.alianzas[allianceId] || { id: allianceId, nombre: p.nombre, clanes: [] };
      if (!alianza.clanes.includes(creadora.id)) alianza.clanes.push(creadora.id);
      if (!alianza.clanes.includes(clanGrupo.id)) alianza.clanes.push(clanGrupo.id);
      d.alianzas[allianceId] = alianza;
      for (const cid of alianza.clanes) if (d.clanes[cid]) d.clanes[cid].alianza = alianza.nombre;
      delete d.alianzasPendientes[chat]; guardar(d);
      await enviar(sock, creadora.grupo, `🤝 *${clanGrupo.nombre}* aceptó la alianza *${alianza.nombre}*.`);
      return enviar(sock, chat, '🤝 Alianza *' + alianza.nombre + '* aceptada.');
    }
    case 'representante': {
      if (!clanGrupo || !esLider(clanGrupo, id)) return enviar(sock, chat, '🔒 Solo el líder del clan puede elegir representante.');
      if (!citado || !esMiembro(clanGrupo, citado)) return enviar(sock, chat, 'Menciona a un integrante inscrito con *.representante @usuario*.');
      clanGrupo.representante = citado; guardar(d);
      return enviar(sock, chat, '🎖️ ' + jidBonito(citado) + ' fue elegido representante de *' + clanGrupo.nombre + '*. Puede volver a representar al clan en otra semana si así lo deciden.', [citado]);
    }
    case 'batalla':
    case 'batallasemanal': {
      if (!esGrupo) return enviar(sock, chat, '⚠️ Las batallas de TITAN WAR se realizan en un grupo de WhatsApp.');
      if (fase.fase !== 'GUERRA') return enviar(sock, chat, '📊 La temporada está en fase de análisis. Las batallas puntuables están pausadas.');
      if (!citado) return enviar(sock, chat, 'Menciona al rival. Uso: *.' + comando + ' @usuario*.');
      if (citado === id) return enviar(sock, chat, 'No puedes iniciar una batalla contigo mismo.');
      const c1 = obtenerClanUsuario(d, id);
      const c2 = obtenerClanUsuario(d, citado);
      if (!c1 || !c2) return enviar(sock, chat, 'Ambos participantes deben estar inscritos en un clan con *.unirmeclan*.');
      if (c1.id === c2.id) return enviar(sock, chat, '⚠️ Las batallas solo se permiten entre integrantes de clanes diferentes.');
      if (Object.values(d.batallasActivas).some(b => [b.jugadorA, b.jugadorB].includes(id) || [b.jugadorA, b.jugadorB].includes(citado))) return enviar(sock, chat, '⚔️ Uno de los participantes ya tiene una batalla activa.');
      let tipo = comando === 'batallasemanal' ? 'semanal' : 'normal';
      if (tipo === 'semanal') {
        if (c1.representante !== id || c2.representante !== citado) return enviar(sock, chat, '🎖️ La batalla semanal solo puede ser entre los representantes elegidos por ambos clanes.');
        const semana = semanaActual(); d.semanas[semana] ||= {};
        if (d.semanas[semana][c1.id] || d.semanas[semana][c2.id]) return enviar(sock, chat, '⏳ Uno de estos clanes ya disputó su batalla semanal. La próxima oportunidad será la siguiente semana.');
        const semanalEnCurso = Object.values(d.batallasActivas).some(b => b.tipo === 'semanal' && [b.clanA, b.clanB].some(cid => cid === c1.id || cid === c2.id));
        if (semanalEnCurso) return enviar(sock, chat, '⏳ Uno de estos clanes ya tiene una batalla semanal en curso.');
      }
      const batalla = { id: idCorto(), tipo, chat, jugadorA: id, jugadorB: citado, clanA: c1.id, clanB: c2.id, inicio: Date.now() };
      d.batallasActivas[batalla.id] = batalla; guardar(d);
      return enviar(sock, chat, `╭━━━〔 ${tipo === 'semanal' ? '🏆 BATALLA SEMANAL' : '⚔️ BATALLA TITAN'} 〕━━━╮\n┃ ${c1.nombre}: ${jidBonito(id)}\n┃ VS\n┃ ${c2.nombre}: ${jidBonito(citado)}\n┃\n┃ Roleplay libre: los participantes continúan la batalla por su cuenta.\n┃ Cuando alguien se rinda, debe escribir *.fin* o *.merindo*.\n┃ ${tipo === 'semanal' ? 'Premio: 250 puntos para el clan ganador.' : 'Premio: 10 puntos para el clan ganador.'}\n╰━━━━━━━━━━━━━━━━━━━━╯`, [id, citado]);
    }
    case 'fin':
    case 'merindo':
    case 'rendirse': {
      const batalla = Object.values(d.batallasActivas).find(b => b.jugadorA === id || b.jugadorB === id);
      if (!batalla) return enviar(sock, chat, 'No tienes una batalla activa para terminar.');
      const rival = batalla.jugadorA === id ? batalla.jugadorB : batalla.jugadorA;
      const resultado = registrarResultado(d, batalla, rival, id, Date.now());
      const textoPuntos = resultado.puntos > 0
        ? `🏆 *${resultado.ganador?.nombre || 'El clan rival'}* recibe ${resultado.puntos} puntos.`
        : '📊 La batalla queda registrada, pero no suma puntos porque la temporada está en fase de análisis.';
      return enviar(sock, chat, `🏳️ ${jidBonito(id)} se rindió.\n\n🏆 Ganador: ${jidBonito(rival)}\n🛡️ Clan ganador: ${resultado.ganador?.nombre || 'Sin clan'}\n${textoPuntos}`, [id, rival]);
    }
    case 'rankingclanes': {
      const lista = Object.values(d.clanes).sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
      if (!lista.length) return enviar(sock, chat, 'Todavía no hay clanes en el ranking.');
      return enviar(sock, chat, '╭━━━〔 🏆 RANKING DE CLANES 〕━━━╮\n' + lista.slice(0, 20).map((c, i) => `┃ ${i + 1}. ${c.nombre} — ${c.puntos || 0} pts`).join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━╯');
    }
    case 'rankingalianzas': {
      const lista = Object.values(d.alianzas).map(a => ({ ...a, puntos: a.clanes.reduce((s, cid) => s + (d.clanes[cid]?.puntos || 0), 0) })).sort((a, b) => b.puntos - a.puntos);
      if (!lista.length) return enviar(sock, chat, 'Todavía no hay alianzas registradas.');
      return enviar(sock, chat, '╭━━━〔 🤝 RANKING DE ALIANZAS 〕━━━╮\n' + lista.map((a, i) => `┃ ${i + 1}. ${a.nombre} — ${a.puntos} pts\n┃ Clanes: ${a.clanes.map(cid => d.clanes[cid]?.nombre || 'Clan').join(', ')}`).join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━╯');
    }
    case 'estadisticasclan': {
      if (!clanGrupo) return enviar(sock, chat, 'Este grupo todavía no está registrado como clan.');
      return enviar(sock, chat, tarjetaClan(clanGrupo) + `\n┃ Temporada: ${d.temporada.numero} — ${fase.fase}`);
    }
    case 'historialguerra': {
      const lista = d.historial.slice(0, 15);
      if (!lista.length) return enviar(sock, chat, 'Todavía no hay batallas registradas.');
      return enviar(sock, chat, '╭━━━〔 📜 HISTORIAL TITAN WAR 〕━━━╮\n' + lista.map((h, i) => `┃ ${i + 1}. ${h.clanGanador} venció a ${h.clanPerdedor}\n┃ ${h.tipo === 'semanal' ? 'Semanal' : 'Normal'} · +${h.puntos} pts`).join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━╯');
    }
  }
  return false;
}

clanes.comandos = COMANDOS;
module.exports = clanes;
