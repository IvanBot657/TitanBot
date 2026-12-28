// TITANBOT - Sistema de temporadas v4
// Mantiene la firma del handler anterior y sus funciones auxiliares.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DB_DIR = path.join(ROOT, 'database');
const DB_PATH = path.join(DB_DIR, 'temporada.json');
const PUBLIC_DIR = path.join(ROOT, 'public', 'temporadas');
const PUBLIC_DATA = path.join(PUBLIC_DIR, 'datos.json');
const DURACION_TEMPORADA = 30 * 24 * 60 * 60 * 1000;
const DURACION_MISION = 24 * 60 * 60 * 1000;
const TOTAL_NIVELES = 50;
const PT_POR_NIVEL = 400;
const TOTAL_TEMPORADAS = 12;

const temporadas = [
  { numero: 1, nombre: 'El Despertar TITAN', icono: '🌌', mundo: 'Mundo del Origen', descripcion: 'El comienzo de una nueva era.' },
  { numero: 2, nombre: 'La Era del Fuego', icono: '🔥', mundo: 'Mundo Ígneo', descripcion: 'Un mundo dominado por las llamas.' },
  { numero: 3, nombre: 'Reino Helado', icono: '❄️', mundo: 'Mundo Glacial', descripcion: ' tierras congeladas y antiguos secretos.' },
  { numero: 4, nombre: 'Bosque Oscuro', icono: '🌲', mundo: 'Mundo Silvestre', descripcion: 'Un bosque lleno de misterios.' },
  { numero: 5, nombre: 'Imperio del Mar', icono: '🌊', mundo: 'Mundo Abisal', descripcion: 'Las profundidades esconden tesoros.' },
  { numero: 6, nombre: 'Tormenta TITAN', icono: '⚡', mundo: 'Mundo de la Tormenta', descripcion: 'La energía recorre cada rincón.' },
  { numero: 7, nombre: 'Reino Perdido', icono: '🏜️', mundo: 'Mundo Olvidado', descripcion: 'Ruinas de una civilización antigua.' },
  { numero: 8, nombre: 'Eclipse', icono: '🌑', mundo: 'Mundo del Eclipse', descripcion: 'La luz y la sombra se encuentran.' },
  { numero: 9, nombre: 'Dimensión TITAN', icono: '🌠', mundo: 'Mundo Dimensional', descripcion: 'Una dimensión fuera del tiempo.' },
  { numero: 10, nombre: 'Reino de los Dragones', icono: '🐉', mundo: 'Mundo Dracónico', descripcion: 'Criaturas legendarias protegen el reino.' },
  { numero: 11, nombre: 'Imperio Cristal', icono: '💎', mundo: 'Mundo Cristalino', descripcion: 'Un imperio de energía y cristal.' },
  { numero: 12, nombre: 'La Gran Era TITAN', icono: '👑', mundo: 'Mundo TITAN', descripcion: 'El cierre de un ciclo legendario.' }
];

const contratosBase = [
  { id: 'duelista', nombre: 'Duelista', descripcion: 'Gana 3 duelos.', objetivo: 3, tipo: 'victorias', pt: 180 },
  { id: 'explorador', nombre: 'Explorador', descripcion: 'Participa en 5 acciones de temporada.', objetivo: 5, tipo: 'acciones', pt: 220 },
  { id: 'constante', nombre: 'Constancia TITAN', descripcion: 'Completa 2 contratos.', objetivo: 2, tipo: 'contratos', pt: 250 }
];
const misteriosBase = [
  { id: 'huella', nombre: 'La huella desconocida', pista: 'El primer paso siempre deja una marca.', respuesta: 'origen', pt: 150 },
  { id: 'llama', nombre: 'El corazón ardiente', pista: 'No tiene vida, pero puede consumir un bosque.', respuesta: 'fuego', pt: 150 },
  { id: 'sombra', nombre: 'El compañero silencioso', pista: 'Te sigue con luz, desaparece en oscuridad.', respuesta: 'sombra', pt: 150 }
];

function crearMisionDiaria() {
  return { tipo: 'duelos', objetivo: 2, progreso: 0, recompensaPT: 100, recompensaMonedas: 300, completada: false, reclamada: false, inicio: Date.now() };
}
function calcularNivel(pt) { return Math.min(Math.floor(Math.max(0, Number(pt) || 0) / PT_POR_NIVEL) + 1, TOTAL_NIVELES); }
function crearDatabase() {
  return { version: 4, ciclo: 1, temporadaActual: 1, inicioTemporada: Date.now(), jugadores: {}, historialTemporadas: [], historialCiclos: [], eventos: [], reyTemporada: null, ascensiones: [] };
}
function normalizarDatabase(db) {
  if (!db || typeof db !== 'object' || Array.isArray(db)) throw new Error('La base de datos no tiene un formato válido.');
  if (!Number.isInteger(db.ciclo) || db.ciclo < 1) db.ciclo = 1;
  if (!Number.isInteger(db.temporadaActual) || db.temporadaActual < 1 || db.temporadaActual > TOTAL_TEMPORADAS) db.temporadaActual = 1;
  if (!Number.isFinite(db.inicioTemporada)) db.inicioTemporada = Date.now();
  if (!db.jugadores || typeof db.jugadores !== 'object' || Array.isArray(db.jugadores)) db.jugadores = {};
  if (!Array.isArray(db.historialTemporadas)) db.historialTemporadas = [];
  if (!Array.isArray(db.historialCiclos)) db.historialCiclos = [];
  if (!Array.isArray(db.eventos)) db.eventos = [];
  if (!Array.isArray(db.ascensiones)) db.ascensiones = [];
  for (const [id, j] of Object.entries(db.jugadores)) {
    // Migración sin descartar los valores antiguos: pt/nivel pasan a históricos y también
    // se conservan como progreso de temporada para que la temporada en curso no pierda puntos.
    const legacyPT = Math.max(0, Number(j.pt) || 0);
    j.id = j.id || id;
    j.nombre = j.nombre || id.split('@')[0];
    j.ptTotal = Math.max(legacyPT, Number(j.ptTotal) || 0);
    j.nivelTotal = calcularNivel(j.ptTotal);
    j.ptTemporada = Number.isFinite(Number(j.ptTemporada)) ? Math.max(0, Number(j.ptTemporada)) : legacyPT;
    j.nivelTemporada = calcularNivel(j.ptTemporada);
    // Alias de compatibilidad para otros módulos antiguos.
    j.pt = j.ptTemporada;
    j.nivel = j.nivelTemporada;
    j.victoriasTemporada = Math.max(0, Number(j.victoriasTemporada) || 0);
    j.misionesCompletadas = Math.max(0, Number(j.misionesCompletadas) || 0);
    j.monedasTemporada = Math.max(0, Number(j.monedasTemporada) || 0);
    j.contratos = j.contratos && typeof j.contratos === 'object' ? j.contratos : {};
    j.misteriosResueltos = Array.isArray(j.misteriosResueltos) ? j.misteriosResueltos : [];
    j.recompensasPendientes = Array.isArray(j.recompensasPendientes) ? j.recompensasPendientes : [];
    j.titulos = Array.isArray(j.titulos) ? j.titulos : [];
    j.accionesTemporada = Math.max(0, Number(j.accionesTemporada) || 0);
    if (!j.misionDiaria || typeof j.misionDiaria !== 'object') j.misionDiaria = crearMisionDiaria();
  }
  db.version = 4;
  return db;
}
function exportarDatosPublicos(db) {
  try {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    const actual = temporadas[db.temporadaActual - 1];
    const ranking = Object.values(db.jugadores).sort((a, b) => b.ptTemporada - a.ptTemporada).slice(0, 20)
      .map((j, i) => ({ puesto: i + 1, nombre: j.nombre, pt: j.ptTemporada, nivel: j.nivelTemporada }));
    const data = {
      actualizado: new Date().toISOString(), ciclo: db.ciclo,
      temporadaActual: { ...actual, inicio: db.inicioTemporada, final: db.inicioTemporada + DURACION_TEMPORADA },
      mundos: temporadas.map(t => ({ ...t, estado: t.numero < db.temporadaActual ? 'Finalizada' : t.numero === db.temporadaActual ? 'En curso' : 'Próximamente' })),
      ranking, reyTemporada: db.reyTemporada,
      historial: db.historialTemporadas.slice(-30).reverse(),
      ascensiones: db.ascensiones.slice(-20).reverse(),
      premios: { campeon: ['Título exclusivo', 'Monedas de temporada', 'Objeto especial'], segundo: ['Título de subcampeón', 'Monedas de temporada'], tercero: ['Título de tercer puesto', 'Monedas de temporada'] }
    };
    const tmp = PUBLIC_DATA + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, PUBLIC_DATA);
  } catch (e) { console.error('[TEMPORADAS] No se pudo actualizar el portal público:', e.message); }
}
function guardarDatabase(db) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const contenido = JSON.stringify(db, null, 2);
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, contenido, 'utf8');
  if (fs.existsSync(DB_PATH)) {
    try { fs.copyFileSync(DB_PATH, DB_PATH + '.bak'); } catch (_) {}
  }
  fs.renameSync(tmp, DB_PATH);
  exportarDatosPublicos(db);
}
function cargarDatabase() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) { const db = crearDatabase(); guardarDatabase(db); return db; }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    if (!raw.trim()) throw new Error('El archivo está vacío.');
    const db = normalizarDatabase(JSON.parse(raw));
    return db;
  } catch (error) {
    const backup = DB_PATH + '.bak';
    if (fs.existsSync(backup)) {
      try {
        const recovered = normalizarDatabase(JSON.parse(fs.readFileSync(backup, 'utf8')));
        console.error('[TEMPORADAS] Se recuperó temporada.json desde temporada.json.bak:', error.message);
        guardarDatabase(recovered);
        return recovered;
      } catch (_) {}
    }
    throw new Error('No se pudo leer database/temporada.json. No se sobrescribió para proteger el progreso. Haz una copia y revisa el JSON. Detalle: ' + error.message);
  }
}
function obtenerJugador(db, id, nombre) {
  if (!db.jugadores[id]) db.jugadores[id] = { id, nombre, pt: 0, nivel: 1, ptTotal: 0, nivelTotal: 1, ptTemporada: 0, nivelTemporada: 1, victoriasTemporada: 0, misionesCompletadas: 0, monedasTemporada: 0, contratos: {}, misteriosResueltos: [], recompensasPendientes: [], titulos: [], accionesTemporada: 0, misionDiaria: crearMisionDiaria() };
  const j = db.jugadores[id]; j.nombre = nombre || j.nombre;
  if (!j.misionDiaria || Date.now() - j.misionDiaria.inicio >= DURACION_MISION) j.misionDiaria = crearMisionDiaria();
  return j;
}
function sincronizarAlias(j) { j.pt = j.ptTemporada; j.nivel = j.nivelTemporada; }
function sumarPT(j, cantidad) {
  const antes = j.nivelTemporada; const puntos = Math.max(0, Math.floor(Number(cantidad) || 0));
  j.ptTemporada += puntos; j.ptTotal += puntos;
  j.nivelTemporada = calcularNivel(j.ptTemporada); j.nivelTotal = calcularNivel(j.ptTotal); sincronizarAlias(j);
  for (let n = antes + 1; n <= j.nivelTemporada; n++) j.recompensasPendientes.push({ tipo: 'nivel', nivel: n, monedas: n * 100, titulo: `TITAN NIVEL ${n}` });
  return j;
}
function agregarPT(id, nombre, cantidad) { const db = cargarDatabase(); comprobarTemporada(db); const j = obtenerJugador(db, id, nombre); sumarPT(j, cantidad); guardarDatabase(db); return j; }
function registrarVictoria(id, nombre, pt = 50) { const db = cargarDatabase(); comprobarTemporada(db); const j = obtenerJugador(db, id, nombre); j.victoriasTemporada++; j.accionesTemporada++; sumarPT(j, pt); guardarDatabase(db); return j; }
function registrarVictoriaDuelo(id, nombre) { const db = cargarDatabase(); comprobarTemporada(db); const j = obtenerJugador(db, id, nombre); const m = j.misionDiaria; if (!m.completada) { m.progreso = Math.min(m.objetivo, m.progreso + 1); if (m.progreso >= m.objetivo) m.completada = true; } guardarDatabase(db); return { jugador: j, mision: m }; }
function reclamarMision(id, nombre) { const db = cargarDatabase(); comprobarTemporada(db); const j = obtenerJugador(db, id, nombre); const m = j.misionDiaria; if (!m.completada) return { ok: false, mensaje: '❌ Primero completa la misión.' }; if (m.reclamada) return { ok: false, mensaje: '❌ Ya reclamaste esta misión.' }; sumarPT(j, m.recompensaPT); j.monedasTemporada += m.recompensaMonedas; m.reclamada = true; j.misionesCompletadas++; guardarDatabase(db); return { ok: true, jugador: j, mensaje: `🎁 Misión reclamada: +${m.recompensaPT} PT y +${m.recompensaMonedas} monedas de temporada.` }; }
function tiempoRestante(db) { const ms = Math.max(0, db.inicioTemporada + DURACION_TEMPORADA - Date.now()); return `${Math.floor(ms / 86400000)}d ${Math.floor((ms % 86400000) / 3600000)}h`; }
function finalizarTemporada(db) {
  const numero = db.temporadaActual; const t = temporadas[numero - 1];
  const lista = Object.values(db.jugadores).sort((a, b) => b.ptTemporada - a.ptTemporada);
  const podio = lista.slice(0, 3).map((j, i) => ({ id: j.id, nombre: j.nombre, pt: j.ptTemporada, puesto: i + 1 }));
  const campeon = podio[0] || null;
  if (campeon) {
    const ganador = db.jugadores[campeon.id]; ganador.titulos.push(`Campeón ${t.nombre} - Ciclo ${db.ciclo}`);
    ganador.recompensasPendientes.push({ tipo: 'campeon', titulo: `CAMPEÓN ${t.nombre}`, monedas: 5000, objeto: 'Reliquia del campeón' });
  }
  if (podio[1]) db.jugadores[podio[1].id].recompensasPendientes.push({ tipo: 'subcampeon', titulo: 'SUBCAMPEÓN TITAN', monedas: 2500 });
  if (podio[2]) db.jugadores[podio[2].id].recompensasPendientes.push({ tipo: 'tercer_puesto', titulo: 'TERCER PUESTO TITAN', monedas: 1200 });
  db.historialTemporadas.push({ ciclo: db.ciclo, temporada: numero, nombre: t.nombre, mundo: t.mundo, podio, campeon, fechaInicio: db.inicioTemporada, fechaFinal: Date.now() });
  db.reyTemporada = campeon ? { ...campeon, ciclo: db.ciclo, temporada: numero, nombreTemporada: t.nombre } : null;
  if (numero === TOTAL_TEMPORADAS) { const hist = db.historialTemporadas.filter(x => x.ciclo === db.ciclo); db.historialCiclos.push({ ciclo: db.ciclo, campeones: hist.map(x => x.campeon).filter(Boolean), fechaFinal: Date.now() }); db.ciclo++; db.temporadaActual = 1; } else db.temporadaActual++;
  db.inicioTemporada = Date.now();
  for (const j of Object.values(db.jugadores)) { j.ptTemporada = 0; j.nivelTemporada = 1; j.pt = 0; j.nivel = 1; j.victoriasTemporada = 0; j.misionesCompletadas = 0; j.monedasTemporada = 0; j.contratos = {}; j.misteriosResueltos = []; j.accionesTemporada = 0; j.misionDiaria = crearMisionDiaria(); }
  return { campeon, podio, temporadaAnterior: numero, temporadaNueva: db.temporadaActual, ciclo: db.ciclo };
}
function comprobarTemporada(db) { let cambio = false; while (Date.now() - db.inicioTemporada >= DURACION_TEMPORADA) { finalizarTemporada(db); cambio = true; } if (cambio) guardarDatabase(db); return cambio; }
function ranking(db) { return Object.values(db.jugadores).sort((a, b) => b.ptTemporada - a.ptTemporada); }
function premiarContrato(j, c) { const estado = j.contratos[c.id] || { progreso: 0, reclamado: false }; if (estado.reclamado) return false; estado.progreso = c.objetivo; estado.reclamado = true; j.contratos[c.id] = estado; sumarPT(j, c.pt); j.monedasTemporada += Math.round(c.pt * 1.5); return true; }
function fmtRanking(db) { const top = ranking(db).slice(0, 10); return top.length ? top.map((j, i) => `${['🥇','🥈','🥉'][i] || `${i + 1}.`} ${j.nombre} — ${j.ptTemporada} PT | Nivel ${j.nivelTemporada}`).join('\n') : 'Todavía no hay participantes en esta temporada.'; }

async function temporada(sock, chat, comando, args, id, msg) {
  const db = cargarDatabase(); comprobarTemporada(db);
  const nombre = msg?.pushName || msg?.name || String(id).split('@')[0];
  const j = obtenerJugador(db, id, nombre);
  const cmd = String(comando || '').toLowerCase().replace(/^\./, '').trim();
  const actual = temporadas[db.temporadaActual - 1];
  const send = async text => { guardarDatabase(db); await sock.sendMessage(chat, { text }); return true; };
  if (!cmd || !['temporada','dimensiones','contratos','contrato','misterio','destino','reytemporada','rankingtemporada','ultimallamada','ascension','salonfama','premiostemporada','reclamarpremio','historialtemporadas'].includes(cmd)) return false;
  if (cmd === 'temporada') {
    const pos = ranking(db).findIndex(x => x.id === id) + 1;
    return send(`⚡╔══════ TEMPORADA TITAN ══════╗⚡\n${actual.icono} ${actual.nombre}\n🌍 ${actual.mundo}\n📚 Ciclo ${db.ciclo} | Temporada ${db.temporadaActual}/${TOTAL_TEMPORADAS}\n⏳ Restante: ${tiempoRestante(db)}\n\n👤 ${nombre}\n⭐ PT de temporada: ${j.ptTemporada}\n🏅 Nivel de temporada: ${j.nivelTemporada}/${TOTAL_NIVELES}\n🌟 PT histórico: ${j.ptTotal}\n🏆 Posición: ${pos > 0 ? '#' + pos : 'Sin puesto'}\n⚔️ Victorias: ${j.victoriasTemporada}\n📜 Contratos completados: ${Object.values(j.contratos).filter(x => x.reclamado).length}\n\nUsa .dimensiones para ver los mundos.`);
  }
  if (cmd === 'dimensiones') return send(`🌌 DIMENSIONES TITAN\n\n${temporadas.map(t => `${t.icono} ${t.numero}. ${t.nombre}\n🌍 ${t.mundo} — ${t.numero < db.temporadaActual ? 'Finalizada' : t.numero === db.temporadaActual ? 'EN CURSO' : 'Próximamente'}`).join('\n\n')}`);
  if (cmd === 'rankingtemporada') return send(`🏆 RANKING — CICLO ${db.ciclo} / TEMPORADA ${db.temporadaActual}\n\n${fmtRanking(db)}`);
  if (cmd === 'contratos') return send(`📜 CONTRATOS DE TEMPORADA\n\n${contratosBase.map(c => `🔹 ${c.nombre}\n${c.descripcion}\nRecompensa: ${c.pt} PT\nComando: .contrato ${c.id}`).join('\n\n')}\n\nEl progreso se registra con las acciones compatibles del bot.`);
  if (cmd === 'contrato') {
    const c = contratosBase.find(x => x.id === String(args?.[0] || '').toLowerCase());
    if (!c) return send('Indica un contrato válido. Consulta .contratos.');
    const estado = j.contratos[c.id] || { progreso: 0, reclamado: false };
    if (c.tipo === 'victorias') estado.progreso = Math.min(c.objetivo, j.victoriasTemporada);
    if (c.tipo === 'acciones') estado.progreso = Math.min(c.objetivo, j.accionesTemporada);
    if (c.tipo === 'contratos') estado.progreso = Math.min(c.objetivo, Object.values(j.contratos).filter(x => x.reclamado).length);
    j.contratos[c.id] = estado;
    if (estado.progreso >= c.objetivo && !estado.reclamado) { premiarContrato(j, c); return send(`✅ CONTRATO COMPLETADO\n${c.nombre}\n🎁 +${c.pt} PT y monedas de temporada añadidas.`); }
    return send(`📜 ${c.nombre}\n${c.descripcion}\nProgreso: ${estado.progreso}/${c.objetivo}\n${estado.reclamado ? '✅ Recompensa ya reclamada.' : 'Sigue avanzando para completarlo.'}`);
  }
  if (cmd === 'misterio') {
    const m = misteriosBase.find(x => x.id === String(args?.[0] || '').toLowerCase());
    if (!m) return send(`🧩 MISTERIOS TITAN\n${misteriosBase.map(x => `• ${x.id}: ${x.nombre}`).join('\n')}\n\nResponde con .misterio ID RESPUESTA`);
    const respuesta = String(args?.slice(1).join(' ') || '').toLowerCase().trim();
    if (!respuesta) return send(`🧩 ${m.nombre}\n${m.pista}\n\nResponde: .misterio ${m.id} TU_RESPUESTA`);
    if (j.misteriosResueltos.includes(m.id)) return send('Este misterio ya fue resuelto por ti.');
    if (respuesta.normalize('NFD').replace(/[\u0300-\u036f]/g, '') !== m.respuesta) return send('❌ Esa no es la respuesta. Puedes volver a intentarlo.');
    j.misteriosResueltos.push(m.id); sumarPT(j, m.pt); return send(`🌟 ¡MISTERIO RESUELTO!\n${m.nombre}\n+${m.pt} PT`);
  }
  if (cmd === 'destino') {
    const eventos = ['🌠 Hallaste una estrella antigua: +80 PT.', '🧭 Un mapa perdido te guía: +50 PT.', '🌫️ Una niebla misteriosa cubre el camino. Hoy no hay recompensa.', '⚡ Energía TITAN detectada: +100 PT.'];
    const elegido = eventos[Math.floor(Math.random() * eventos.length)]; const match = elegido.match(/\+(\d+) PT/); if (match) sumarPT(j, Number(match[1]));
    db.eventos.push({ id, nombre, evento: elegido, fecha: Date.now() }); return send(`🎲 DESTINO TITAN\n${elegido}`);
  }
  if (cmd === 'reytemporada') return send(db.reyTemporada ? `👑 REY DE LA TEMPORADA\n${db.reyTemporada.nombre}\n⭐ ${db.reyTemporada.pt} PT\n📚 ${db.reyTemporada.nombreTemporada || ''} | Ciclo ${db.reyTemporada.ciclo}` : '👑 Todavía no se ha coronado un rey.');
  if (cmd === 'ultimallamada') return send(`⏳ ÚLTIMA LLAMADA TITAN\n${actual.nombre}\nTiempo restante: ${tiempoRestante(db)}\nTu posición actual: ${Math.max(0, ranking(db).findIndex(x => x.id === id) + 1) || 'Sin puesto'}\n¡Completa contratos y participa antes del cierre!`);
  if (cmd === 'ascension') {
    const umbral = [5, 10, 20, 30, 40, 50]; const alcanzados = umbral.filter(n => j.nivelTotal >= n);
    const nuevo = alcanzados.length ? `Rango de Ascensión ${alcanzados.length}` : 'Aspirante';
    if (!j.ascension || j.ascension !== nuevo) { j.ascension = nuevo; db.ascensiones.push({ id, nombre, rango: nuevo, nivelTotal: j.nivelTotal, fecha: Date.now() }); }
    return send(`🌌 ASCENSIÓN TITAN\nRango: ${nuevo}\nNivel histórico: ${j.nivelTotal}\nPT históricos: ${j.ptTotal}\nLos rangos se conservan entre temporadas.`);
  }
  if (cmd === 'salonfama') { const campeones = db.historialTemporadas.filter(x => x.campeon).slice(-15).reverse(); return send(`🏛️ SALÓN DE LA FAMA\n\n${campeones.length ? campeones.map(x => `👑 ${x.campeon.nombre} — ${x.nombre} (Ciclo ${x.ciclo})`).join('\n') : 'Todavía no hay campeones registrados.'}`); }
  if (cmd === 'premiostemporada') return send(`🎁 PREMIOS DE TEMPORADA\n🥇 1.er puesto: título exclusivo, 5.000 monedas de temporada y reliquia.\n🥈 2.º puesto: título de subcampeón y 2.500 monedas de temporada.\n🥉 3.er puesto: título de tercer puesto y 1.200 monedas de temporada.\n⭐ Cada nivel desbloqueado también genera una recompensa pendiente.\n\nLas monedas quedan registradas en temporada.json; no se transfieren automáticamente a la economía general.`);
  if (cmd === 'reclamarpremio') {
    if (!j.recompensasPendientes.length) return send('🎁 No tienes premios pendientes.');
    const items = j.recompensasPendientes.splice(0); const monedas = items.reduce((s, x) => s + (Number(x.monedas) || 0), 0); j.monedasTemporada += monedas;
    for (const x of items) if (x.titulo && !j.titulos.includes(x.titulo)) j.titulos.push(x.titulo);
    return send(`🎁 PREMIOS RECLAMADOS\n${items.map(x => `• ${x.titulo || 'Recompensa'}${x.objeto ? ' — ' + x.objeto : ''}`).join('\n')}\n💰 +${monedas} monedas de temporada.`);
  }
  if (cmd === 'historialtemporadas') { const hist = db.historialTemporadas.slice(-12).reverse(); return send(`📚 HISTORIAL DE TEMPORADAS\n\n${hist.length ? hist.map(x => `⚡ Ciclo ${x.ciclo} — ${x.nombre}\n👑 ${x.campeon?.nombre || 'Sin campeón'}`).join('\n\n') : 'Aún no hay temporadas finalizadas.'}`); }
  return false;
}

module.exports = temporada;
module.exports.agregarPT = agregarPT;
module.exports.registrarVictoria = registrarVictoria;
module.exports.registrarVictoriaDuelo = registrarVictoriaDuelo;
module.exports.reclamarMision = reclamarMision;
module.exports.cargarDatabase = cargarDatabase;
module.exports.guardarDatabase = guardarDatabase;
module.exports.comprobarTemporada = comprobarTemporada;
module.exports.temporadas = temporadas;
