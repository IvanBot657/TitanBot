// =========================================
// ⚔️ TITANBOT - SISTEMA DE DUELOS 4.1
// =========================================

const fs = require("fs");
const path = require("path");

// =========================================
// 🏆 TEMPORADA TITAN
// =========================================
// Conecta las victorias de duelo con PT,
// niveles y la misión diaria de temporada.
const temporada = require("./temporada");

// =========================================
// 💾 DATABASE
// =========================================

const databaseDir = path.join(__dirname, "..", "database");
const databasePath = path.join(databaseDir, "duelos.json");

if (!fs.existsSync(databaseDir)) {
  fs.mkdirSync(databaseDir, { recursive: true });
}

function crearDatabase() {
  return {
    jugadores: {},
    historial: [],
    ranking: {}
  };
}

function cargarDatabase() {
  try {
    if (!fs.existsSync(databasePath)) {
      const nueva = crearDatabase();

      fs.writeFileSync(
        databasePath,
        JSON.stringify(nueva, null, 2)
      );

      return nueva;
    }

    const contenido =
      fs.readFileSync(databasePath, "utf8");

    if (!contenido.trim()) {
      return crearDatabase();
    }

    const datos = JSON.parse(contenido);

    return {
      jugadores: datos.jugadores || {},
      historial: datos.historial || [],
      ranking: datos.ranking || {}
    };

  } catch (error) {
    console.error(
      "❌ Error leyendo duelos.json:",
      error
    );

    return crearDatabase();
  }
}

function guardarDatabase(datos) {
  try {
    fs.writeFileSync(
      databasePath,
      JSON.stringify(datos, null, 2)
    );
  } catch (error) {
    console.error(
      "❌ Error guardando duelos.json:",
      error
    );
  }
}

// =========================================
// 📊 ESTADÍSTICAS
// =========================================

function obtenerJugadorDB(id, nombre) {

  const db = cargarDatabase();

  if (!db.jugadores[id]) {

    db.jugadores[id] = {
      id,
      nombre,
      victorias: 0,
      derrotas: 0,
      duelos: 0,
      racha: 0,
      mejorRacha: 0,
      xp: 0
    };

  } else {

    db.jugadores[id].nombre = nombre;

  }

  guardarDatabase(db);

  return db.jugadores[id];
}

// =========================================
// 🏆 GUARDAR RESULTADO
// =========================================

function guardarResultado(
  ganador,
  perdedor,
  duelo,
  recompensaXP,
  recompensaMonedas
) {

  const db = cargarDatabase();

  // =====================================
  // 👑 GANADOR
  // =====================================

  if (!db.jugadores[ganador.id]) {

    db.jugadores[ganador.id] = {
      id: ganador.id,
      nombre: ganador.nombre,
      victorias: 0,
      derrotas: 0,
      duelos: 0,
      racha: 0,
      mejorRacha: 0,
      xp: 0
    };

  }

  // =====================================
  // 💀 PERDEDOR
  // =====================================

  if (!db.jugadores[perdedor.id]) {

    db.jugadores[perdedor.id] = {
      id: perdedor.id,
      nombre: perdedor.nombre,
      victorias: 0,
      derrotas: 0,
      duelos: 0,
      racha: 0,
      mejorRacha: 0,
      xp: 0
    };

  }

  const g = db.jugadores[ganador.id];
  const p = db.jugadores[perdedor.id];

  // =====================================
  // 👑 VICTORIA
  // =====================================

  g.nombre = ganador.nombre;

  g.victorias++;
  g.duelos++;
  g.racha++;
  g.xp += recompensaXP;

  if (g.racha > g.mejorRacha) {
    g.mejorRacha = g.racha;
  }

  // =====================================
  // 💀 DERROTA
  // =====================================

  p.nombre = perdedor.nombre;

  p.derrotas++;
  p.duelos++;

  p.racha = 0;

  // =====================================
  // 📊 RANKING
  // =====================================

  db.ranking[ganador.id] = {
    id: ganador.id,
    nombre: ganador.nombre,
    victorias: g.victorias,
    derrotas: g.derrotas,
    duelos: g.duelos,
    racha: g.racha,
    mejorRacha: g.mejorRacha,
    xp: g.xp
  };

  db.ranking[perdedor.id] = {
    id: perdedor.id,
    nombre: perdedor.nombre,
    victorias: p.victorias,
    derrotas: p.derrotas,
    duelos: p.duelos,
    racha: p.racha,
    mejorRacha: p.mejorRacha,
    xp: p.xp
  };

  // =====================================
  // 📜 HISTORIAL
  // =====================================

  db.historial.push({
    fecha: new Date().toISOString(),

    chat: duelo.chat,

    ganador: {
      id: ganador.id,
      nombre: ganador.nombre
    },

    perdedor: {
      id: perdedor.id,
      nombre: perdedor.nombre
    },

    arena: duelo.arena
      ? duelo.arena.nombre
      : "Desconocida",

    turnos: duelo.turnos,

    recompensaXP,
    recompensaMonedas
  });

  // =====================================
  // 🧹 LIMITAR HISTORIAL
  // =====================================

  if (db.historial.length > 500) {
    db.historial =
      db.historial.slice(-500);
  }

  guardarDatabase(db);
}

// =========================================
// ⚔️ DUELOS ACTIVOS
// =========================================

const duelos = new Map();

// =========================================
// ⚙️ CONFIGURACIÓN
// =========================================

const MAX_TURNOS = 20;
const HP_MAX = 125;
const ENERGIA_MAX = 100;

const COSTO_HABILIDAD = 25;
const COSTO_ESPECIAL = 50;

const TIEMPO_RETO = 60 * 1000;

// =========================================
// 🧰 UTILIDADES
// =========================================

function numeroAleatorio(min, max) {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

function porcentaje(probabilidad) {
  return Math.random() * 100 < probabilidad;
}

function obtenerNombre(msg, id) {
  return (
    msg?.pushName ||
    msg?.name ||
    id?.split("@")[0] ||
    "Jugador"
  );
}

function obtenerMencion(msg) {

  if (!msg) {
    return null;
  }

  const contexto =
    msg.message?.extendedTextMessage?.contextInfo;

  if (contexto?.mentionedJid?.length) {
    return contexto.mentionedJid[0];
  }

  return null;
}

// Unifica los identificadores LID y número telefónico cuando Baileys
// dispone del mapeo, para que el retado pueda aceptar y jugar con el mismo ID.
async function normalizarId(sock, jid) {
  if (!jid) return jid;
  const valor = String(jid);
  if (!valor.endsWith("@lid")) return valor;

  try {
    const mapping = sock?.signalRepository?.lidMapping;
    if (typeof mapping?.getPNForLID === "function") {
      const numero = await mapping.getPNForLID(valor);
      if (numero) return numero;
    }
  } catch (error) {
    console.log("⚠️ No se pudo normalizar el ID del duelo:", error?.message || error);
  }

  return valor;
}

function jugadorPorId(duelo, id) {

  if (duelo.jugador1.id === id) {
    return duelo.jugador1;
  }

  if (duelo.jugador2.id === id) {
    return duelo.jugador2;
  }

  return null;
}

function oponenteDe(duelo, id) {

  if (duelo.jugador1.id === id) {
    return duelo.jugador2;
  }

  if (duelo.jugador2.id === id) {
    return duelo.jugador1;
  }

  return null;
}

// =========================================
// 🧬 CREAR JUGADOR
// =========================================

function crearJugador(id, nombre) {

  return {
    id,
    nombre,
    hp: HP_MAX,
    energia: ENERGIA_MAX,
    defendiendo: false,
    especialDisponible: true,
    curaciones: 2
  };

}

// =========================================
// 🏟️ ARENAS
// =========================================

const arenas = [

  {
    nombre: "Coliseo TITAN",
    icono: "🏟️"
  },

  {
    nombre: "Volcán",
    icono: "🌋"
  },

  {
    nombre: "Reino Helado",
    icono: "❄️"
  },

  {
    nombre: "Bosque Oscuro",
    icono: "🌲"
  },

  {
    nombre: "Desierto",
    icono: "🏜️"
  },

  {
    nombre: "Dimensión TITAN",
    icono: "🌌"
  },

  {
    nombre: "Isla Aurora",
    icono: "🏝️"
  }

];

function elegirArena() {

  return arenas[
    numeroAleatorio(
      0,
      arenas.length - 1
    )
  ];

}

// =========================================
// ❤️ BARRAS
// =========================================

function barraVida(hp) {

  const total = 10;

  const llenas = Math.max(
    0,
    Math.min(
      total,
      Math.round(
        (hp / HP_MAX) * total
      )
    )
  );

  return (
    "❤️".repeat(llenas) +
    "🖤".repeat(total - llenas)
  );

}

function barraEnergia(energia) {

  const total = 10;

  const llenas = Math.max(
    0,
    Math.min(
      total,
      Math.round(
        (energia / ENERGIA_MAX) * total
      )
    )
  );

  return (
    "⚡".repeat(llenas) +
    "▫️".repeat(total - llenas)
  );

}

// =========================================
// ⚔️ MENSAJE DEL TURNO
// =========================================

function mensajeTurno(duelo) {

  const jugador =
    jugadorPorId(
      duelo,
      duelo.turno
    );

  const rival =
    oponenteDe(
      duelo,
      duelo.turno
    );

  return (

    `⚔️ ━━ TURNO ${duelo.turnos} ━━ ⚔️\n\n` +

    `👤 ${jugador.nombre}\n` +
    `${barraVida(jugador.hp)}\n` +
    `❤️ ${jugador.hp}/${HP_MAX}\n` +
    `${barraEnergia(jugador.energia)}\n` +
    `⚡ ${jugador.energia}/${ENERGIA_MAX}\n\n` +

    `🆚\n\n` +

    `👤 ${rival.nombre}\n` +
    `❤️ ${rival.hp}/${HP_MAX}\n` +
    `⚡ ${rival.energia}/${ENERGIA_MAX}\n\n` +

    `🎯 Turno de ${jugador.nombre}\n\n` +

    `⚔️ .atacar\n` +
    `🛡️ .defender\n` +
    `✨ .habilidad\n` +
    `🔥 .especial\n` +
    `💚 .curar\n` +
    `⚡ .cargar\n` +
    `🎯 .riesgo`

  );

}

// =========================================
// 🏆 FINALIZAR DUELO
// =========================================

async function finalizarDuelo(
  sock,
  chat,
  duelo,
  ganador,
  perdedor
) {

  duelos.delete(chat);

  const recompensaXP =
    numeroAleatorio(40, 80);

  const recompensaMonedas =
    numeroAleatorio(75, 150);

  // =====================================
  // 💾 GUARDAR DATABASE
  // =====================================

  guardarResultado(
    ganador,
    perdedor,
    duelo,
    recompensaXP,
    recompensaMonedas
  );

  // =====================================
  // 🏆 TEMPORADA: VICTORIA
  // =====================================
  // Cada victoria de duelo:
  // ⭐ +50 PT
  // 📋 +1 progreso de misión diaria
  // 🎁 Los nuevos niveles generan recompensas
  //    pendientes dentro de temporada.js.
  let temporadaResultado = null;
  let misionResultado = null;

  try {
    temporadaResultado = temporada.registrarVictoria(
      ganador.id,
      ganador.nombre,
      50
    );

    misionResultado = temporada.registrarVictoriaDuelo(
      ganador.id,
      ganador.nombre
    );
  } catch (error) {
    console.error(
      "❌ Error conectando victoria con temporada:",
      error
    );
  }

  let bloqueTemporada = "";

  if (temporadaResultado && misionResultado) {
    const jugadorTemporada = temporadaResultado;
    const mision = misionResultado.mision;

    bloqueTemporada =
      `\n🏆 TEMPORADA\n` +
      `⭐ +50 PT\n` +
      `📈 Nivel: ${jugadorTemporada.nivel}\n` +
      `⭐ PT: ${jugadorTemporada.pt}\n` +
      `📋 Misión diaria: ${mision.progreso}/${mision.objetivo} duelos\n` +
      (
        mision.completada && !mision.reclamada
          ? `🎁 ¡Misión completada! Usa .temporadareclamar\n`
          : ""
      );
  }

  await sock.sendMessage(chat, {

    text:

      `🏆 ━━━ DUELO TERMINADO ━━━ 🏆\n\n` +

      `👑 GANADOR\n` +
      `⚔️ ${ganador.nombre}\n` +
      `❤️ ${Math.max(
        0,
        ganador.hp
      )}/${HP_MAX} HP\n\n` +

      `💀 DERROTADO\n` +
      `${perdedor.nombre}\n\n` +

      `${duelo.arena.icono} ${duelo.arena.nombre}\n` +
      `🔢 Turnos: ${duelo.turnos}/${MAX_TURNOS}\n\n` +

      `🎁 RECOMPENSAS\n` +
      `⭐ +${recompensaXP} XP\n` +
      `💰 +${recompensaMonedas} monedas` +
      bloqueTemporada +

      `📊 ${ganador.nombre}\n` +
      `🏆 Victorias: ${obtenerJugadorDB(
        ganador.id,
        ganador.nombre
      ).victorias}\n` +
      `🔥 Racha: ${obtenerJugadorDB(
        ganador.id,
        ganador.nombre
      ).racha}`,

    mentions: [
      ganador.id,
      perdedor.id
    ]

  });

}

// =========================================
// 🏆 COMPROBAR FIN
// =========================================

async function comprobarFin(
  sock,
  chat,
  duelo
) {

  const j1 = duelo.jugador1;
  const j2 = duelo.jugador2;

  if (
    j1.hp <= 0 &&
    j2.hp <= 0
  ) {

    duelos.delete(chat);

    await sock.sendMessage(chat, {

      text:

        `🤝 ━━━ EMPATE ━━━ 🤝\n\n` +

        `⚔️ Ambos jugadores quedaron fuera.\n\n` +

        `👤 ${j1.nombre}\n` +
        `👤 ${j2.nombre}`

    });

    return true;

  }

  if (j1.hp <= 0) {

    await finalizarDuelo(
      sock,
      chat,
      duelo,
      j2,
      j1
    );

    return true;

  }

  if (j2.hp <= 0) {

    await finalizarDuelo(
      sock,
      chat,
      duelo,
      j1,
      j2
    );

    return true;

  }

  return false;

}

// =========================================
// 🔄 SIGUIENTE TURNO
// =========================================

async function siguienteTurno(
  sock,
  chat,
  duelo
) {

  const actual =
    duelo.turno;

  duelo.turno =
    actual === duelo.jugador1.id
      ? duelo.jugador2.id
      : duelo.jugador1.id;

  duelo.turnos++;

  // =====================================
  // 🔥 RECARGAR ESPECIAL
  // =====================================

  if (
    duelo.turnos % 3 === 0
  ) {

    duelo.jugador1.especialDisponible = true;
    duelo.jugador2.especialDisponible = true;

  }

  // =====================================
  // ⏱️ LÍMITE
  // =====================================

  if (
    duelo.turnos > MAX_TURNOS
  ) {

    const j1 =
      duelo.jugador1;

    const j2 =
      duelo.jugador2;

    let ganador;
    let perdedor;

    if (j1.hp > j2.hp) {

      ganador = j1;
      perdedor = j2;

    } else if (j2.hp > j1.hp) {

      ganador = j2;
      perdedor = j1;

    } else {

      duelos.delete(chat);

      await sock.sendMessage(chat, {

        text:

          `🤝 ━━━ EMPATE ━━━ 🤝\n\n` +
          `⏱️ Se alcanzaron los ${MAX_TURNOS} turnos.\n` +
          `❤️ Ambos terminaron con la misma vida.`

      });

      return;

    }

    await finalizarDuelo(
      sock,
      chat,
      duelo,
      ganador,
      perdedor
    );

    return;

  }

  await sock.sendMessage(chat, {

    text:
      mensajeTurno(duelo),

    mentions: [
      duelo.jugador1.id,
      duelo.jugador2.id
    ]

  });

}

// =========================================
// ⚔️ PROCESAR ACCIONES
// =========================================

async function procesarAccion(
  sock,
  chat,
  comando,
  id
) {

  const duelo =
    duelos.get(chat);

  if (!duelo) {
    return false;
  }

  const jugador =
    jugadorPorId(
      duelo,
      id
    );

  if (!jugador) {
    return false;
  }

  // =====================================
  // 🎯 TURNO
  // =====================================

  if (
    duelo.turno !== id
  ) {

    const turnoActual =
      jugadorPorId(
        duelo,
        duelo.turno
      );

    await sock.sendMessage(chat, {

      text:

        `⏳ No es tu turno.\n\n` +
        `🎯 Le toca a ${turnoActual.nombre}.`

    });

    return true;

  }

  const rival =
    oponenteDe(
      duelo,
      id
    );

  let mensaje = "";

  // =====================================
  // ⚔️ ATAQUE
  // =====================================

  if (
    comando === "atacar"
  ) {

    let dano =
      numeroAleatorio(
        15,
        28
      );

    if (
      porcentaje(15)
    ) {

      dano *= 2;

      mensaje =
        `💥 ¡GOLPE CRÍTICO!\n\n`;

    }

    if (
      rival.defendiendo
    ) {

      dano =
        Math.floor(
          dano * 0.4
        );

      rival.defendiendo = false;

      mensaje +=
        `🛡️ ${rival.nombre} bloqueó parte del ataque.\n\n`;

    }

    rival.hp -= dano;

    mensaje +=

      `⚔️ ${jugador.nombre} atacó a ${rival.nombre}\n\n` +
      `💥 Daño: ${dano}\n` +
      `❤️ ${rival.nombre}: ${Math.max(
        0,
        rival.hp
      )}/${HP_MAX}`;

  }

  // =====================================
  // 🛡️ DEFENDER
  // =====================================

  else if (
    comando === "defender"
  ) {

    jugador.defendiendo = true;

    jugador.energia =
      Math.min(
        ENERGIA_MAX,
        jugador.energia + 10
      );

    mensaje =

      `🛡️ ${jugador.nombre} se puso en defensa.\n\n` +
      `🛡️ El próximo ataque recibido hará menos daño.\n` +
      `⚡ +10 energía`;

  }

  // =====================================
  // ✨ HABILIDAD
  // =====================================

  else if (
    comando === "habilidad"
  ) {

    if (
      jugador.energia <
      COSTO_HABILIDAD
    ) {

      await sock.sendMessage(chat, {

        text:

          `❌ No tienes suficiente energía.\n\n` +
          `Necesitas ⚡ ${COSTO_HABILIDAD}.\n` +
          `Tienes ⚡ ${jugador.energia}.`

      });

      return true;

    }

    jugador.energia -=
      COSTO_HABILIDAD;

    let dano =
      numeroAleatorio(
        25,
        40
      );

    if (
      rival.defendiendo
    ) {

      dano =
        Math.floor(
          dano * 0.4
        );

      rival.defendiendo = false;

      mensaje =
        `🛡️ La defensa de ${rival.nombre} redujo el daño.\n\n`;

    }

    rival.hp -= dano;

    mensaje +=

      `✨ ${jugador.nombre} utilizó su HABILIDAD.\n\n` +
      `💥 Daño: ${dano}\n` +
      `⚡ Energía restante: ${jugador.energia}`;

  }

  // =====================================
  // 🔥 ESPECIAL
  // =====================================

  else if (
    comando === "especial"
  ) {

    if (
      !jugador.especialDisponible
    ) {

      await sock.sendMessage(chat, {

        text:
          `⏳ Tu especial está en enfriamiento.`

      });

      return true;

    }

    if (
      jugador.energia <
      COSTO_ESPECIAL
    ) {

      await sock.sendMessage(chat, {

        text:

          `❌ No tienes suficiente energía.\n\n` +
          `Necesitas ⚡ ${COSTO_ESPECIAL}.\n` +
          `Tienes ⚡ ${jugador.energia}.`

      });

      return true;

    }

    jugador.energia -=
      COSTO_ESPECIAL;

    jugador.especialDisponible =
      false;

    let dano =
      numeroAleatorio(
        40,
        60
      );

    if (
      rival.defendiendo
    ) {

      dano =
        Math.floor(
          dano * 0.4
        );

      rival.defendiendo = false;

      mensaje =
        `🛡️ ${rival.nombre} resistió parte del especial.\n\n`;

    }

    rival.hp -= dano;

    mensaje +=

      `🔥 ¡ATAQUE ESPECIAL!\n\n` +
      `⚔️ ${jugador.nombre} utilizó su especial.\n` +
      `💥 Daño: ${dano}\n\n` +
      `⚡ Energía restante: ${jugador.energia}\n` +
      `⏳ Especial en enfriamiento.`;

  }

  // =====================================
  // 💚 CURAR
  // =====================================

  else if (
    comando === "curar"
  ) {

    if (
      jugador.curaciones <= 0
    ) {

      await sock.sendMessage(chat, {

        text:
          `❌ Ya utilizaste tus curaciones en este duelo.`

      });

      return true;

    }

    if (
      jugador.hp >= HP_MAX
    ) {

      await sock.sendMessage(chat, {

        text:
          `❤️ Ya tienes la vida al máximo.`

      });

      return true;

    }

    const antes =
      jugador.hp;

    const cantidad =
      numeroAleatorio(
        18,
        30
      );

    jugador.hp =
      Math.min(
        HP_MAX,
        jugador.hp + cantidad
      );

    jugador.curaciones--;

    const recuperado =
      jugador.hp - antes;

    mensaje =

      `💚 ${jugador.nombre} se curó.\n\n` +
      `❤️ +${recuperado} HP\n` +
      `❤️ Vida: ${jugador.hp}/${HP_MAX}\n` +
      `💚 Curaciones restantes: ${jugador.curaciones}`;

  }

  // =====================================
  // ⚡ CARGAR
  // =====================================

  else if (
    comando === "cargar"
  ) {

    const cantidad =
      numeroAleatorio(
        20,
        30
      );

    jugador.energia =
      Math.min(
        ENERGIA_MAX,
        jugador.energia + cantidad
      );

    mensaje =

      `⚡ ${jugador.nombre} concentró energía.\n\n` +
      `⚡ +${cantidad} energía\n` +
      `⚡ Energía: ${jugador.energia}/${ENERGIA_MAX}\n\n` +
      `⚠️ Quedaste vulnerable durante este turno.`;

  }

  // =====================================
  // 🎯 RIESGO
  // =====================================

  else if (
    comando === "riesgo"
  ) {

    const acierto =
      porcentaje(55);

    if (acierto) {

      let dano =
        numeroAleatorio(
          35,
          50
        );

      if (
        porcentaje(25)
      ) {

        dano *= 2;

        mensaje =
          `🎯💥 ¡GOLPE PERFECTO!\n\n`;

      }

      if (
        rival.defendiendo
      ) {

        dano =
          Math.floor(
            dano * 0.4
          );

        rival.defendiendo =
          false;

        mensaje +=
          `🛡️ ${rival.nombre} redujo el daño.\n\n`;

      }

      rival.hp -= dano;

      mensaje +=

        `🎯 ${jugador.nombre} se arriesgó.\n\n` +
        `💥 Daño: ${dano}`;

    } else {

      const retroceso =
        numeroAleatorio(
          8,
          18
        );

      jugador.hp -=
        retroceso;

      mensaje =

        `🎯 ¡FALLASTE!\n\n` +
        `💀 El riesgo salió mal.\n` +
        `❤️ Perdiste ${retroceso} HP.`;

    }

  }

  else {
    return false;
  }

  // =====================================
  // 📤 RESULTADO
  // =====================================

  await sock.sendMessage(chat, {

    text: mensaje,

    mentions: [
      jugador.id,
      rival.id
    ]

  });

  // =====================================
  // 🏆 COMPROBAR GANADOR
  // =====================================

  if (
    await comprobarFin(
      sock,
      chat,
      duelo
    )
  ) {

    return true;

  }

  // =====================================
  // 🔄 SIGUIENTE TURNO
  // =====================================

  await siguienteTurno(
    sock,
    chat,
    duelo
  );

  return true;

}

  // =========================================
// ⚔️ FUNCIÓN PRINCIPAL DEL DUELO
// =========================================

async function duelo(sock, chat, comando, args, id, msg) {
  id = await normalizarId(sock, id);

  // =========================================
  // 📖 AYUDA Y CONSULTAS DEL SISTEMA
  // =========================================

  if (comando === "dueloayuda" || comando === "ayudaduelo") {
    await sock.sendMessage(chat, {
      text:
`⚔️ ━━━ GUÍA DE DUELOS TITAN ━━━ ⚔️

🎯 INICIAR
.duelo @usuario

✅ ACEPTAR
.aceptar
.aceptarduelo

❌ RECHAZAR
.rechazar
.rechazarduelo

🎮 ACCIONES (solo en tu turno)
.atacar — daño básico
.defender — reduce el próximo golpe
.habilidad — ataque de 25 energía
.especial — ataque fuerte de 50 energía
.curar — recupera vida (máximo 2 usos)
.cargar — recupera energía
.riesgo — ataque potente con posibilidad de fallar

📊 CONSULTAS
.estadisticasduelo
.rankingduelo
.historialduelo

🛑 CANCELAR
.cancelarduelo (solo quien creó el reto)

❤️ Vida: ${HP_MAX} | ⚡ Energía: ${ENERGIA_MAX}
⏳ El reto dura 60 segundos.`
    });
    return true;
  }

  if (comando === "estadisticasduelo" || comando === "misduelos") {
    const db = cargarDatabase();
    const jugador = db.jugadores[id];
    if (!jugador) {
      await sock.sendMessage(chat, {
        text: "📊 Todavía no tienes estadísticas. Participa en un duelo para comenzar."
      });
      return true;
    }
    await sock.sendMessage(chat, {
      text:
`📊 ━━━ TUS ESTADÍSTICAS ━━━ 📊

👤 ${jugador.nombre || obtenerNombre(msg, id)}
⚔️ Duelos: ${jugador.duelos || 0}
🏆 Victorias: ${jugador.victorias || 0}
💀 Derrotas: ${jugador.derrotas || 0}
🔥 Racha actual: ${jugador.racha || 0}
👑 Mejor racha: ${jugador.mejorRacha || 0}
⭐ XP de duelo: ${jugador.xp || 0}`
    });
    return true;
  }

  if (comando === "rankingduelo") {
    const db = cargarDatabase();
    const ranking = Object.values(db.jugadores || {})
      .sort((a, b) => (b.victorias || 0) - (a.victorias || 0) ||
        (b.xp || 0) - (a.xp || 0))
      .slice(0, 10);
    const textoRanking = ranking.length
      ? ranking.map((j, i) =>
          `${i + 1}. ${j.nombre || "Jugador"} — 🏆 ${j.victorias || 0} | 🔥 ${j.racha || 0}`
        ).join("\\n")
      : "Aún no hay jugadores en el ranking.";
    await sock.sendMessage(chat, {
      text: `🏆 ━━━ TOP 10 DUELOS TITAN ━━━ 🏆\\n\\n${textoRanking}`
    });
    return true;
  }

  if (comando === "historialduelo") {
    const db = cargarDatabase();
    const recientes = (db.historial || []).slice(-5).reverse();
    const textoHistorial = recientes.length
      ? recientes.map((d, i) =>
          `${i + 1}. ${d.ganador?.nombre || "Ganador"} venció a ${d.perdedor?.nombre || "Rival"}\\n   🏟️ ${d.arena || "Arena"} · 🔢 ${d.turnos || 0} turnos`
        ).join("\\n\\n")
      : "Todavía no hay duelos finalizados.";
    await sock.sendMessage(chat, {
      text: `📜 ━━━ ÚLTIMOS DUELOS ━━━ 📜\\n\\n${textoHistorial}`
    });
    return true;
  }

  if (comando === "cancelarduelo") {
    const pendiente = duelos.get(chat);
    if (!pendiente || pendiente.tipo !== "reto") {
      await sock.sendMessage(chat, {
        text: "❌ No hay ningún desafío pendiente para cancelar."
      });
      return true;
    }
    if (pendiente.jugador1.id !== id) {
      await sock.sendMessage(chat, {
        text: "❌ Solo quien creó el desafío puede cancelarlo."
      });
      return true;
    }
    duelos.delete(chat);
    await sock.sendMessage(chat, {
      text: `🛑 ${pendiente.jugador1.nombre} canceló el desafío.`
    });
    return true;
  }

  // =========================================
  // ⚔️ CREAR RETO
  // =========================================

  if (comando === "duelo") {

    if (!msg?.key?.remoteJid || !msg.key.remoteJid.endsWith("@g.us")) {
      await sock.sendMessage(chat, {
        text: "❌ Los duelos solamente funcionan en grupos."
      });
      return true;
    }

    if (duelos.has(chat)) {
      await sock.sendMessage(chat, {
        text: "⚔️ Ya existe un duelo o reto activo en este grupo."
      });
      return true;
    }

    const contexto =
      msg?.message?.extendedTextMessage?.contextInfo;

    const objetivo =
      await normalizarId(sock, contexto?.mentionedJid?.[0]);

    if (!objetivo) {
      await sock.sendMessage(chat, {
        text:
`⚔️ ━━━ DESAFÍO TITAN ━━━ ⚔️

Debes mencionar al usuario que quieres retar.

📌 Ejemplo:
.duelo @usuario`
      });

      return true;
    }

    if (objetivo === id) {
      await sock.sendMessage(chat, {
        text: "😂 No puedes retarte a ti mismo."
      });

      return true;
    }

    const nombreRetador =
      msg?.pushName ||
      msg?.name ||
      id.split("@")[0];

    const reto = {

      tipo: "reto",

      chat,

      jugador1: crearJugador(
        id,
        nombreRetador
      ),

      jugador2: crearJugador(
        objetivo,
        "Rival"
      ),

      creado: Date.now()
    };

    duelos.set(chat, reto);

    await sock.sendMessage(chat, {

      text:
`⚔️ ━━━ DESAFÍO TITAN ━━━ ⚔️

👤 ${nombreRetador}

🆚

👤 @${objetivo.split("@")[0]}

🔥 ¡Has sido retado a un duelo!

⏳ Tienes 60 segundos para responder.

✅ .aceptar  o  .aceptarduelo
❌ .rechazar  o  .rechazarduelo`,

      mentions: [
        id,
        objetivo
      ]
    });

    // ⏰ EXPIRACIÓN DEL RETO

    setTimeout(() => {

      const actual =
        duelos.get(chat);

      if (
        actual &&
        actual.tipo === "reto" &&
        actual.creado === reto.creado
      ) {

        duelos.delete(chat);

        sock.sendMessage(chat, {

          text:
`⏰ El reto de ${nombreRetador} expiró.

⚔️ Nadie aceptó el duelo a tiempo.`,

          mentions: [id]

        }).catch(() => {});

      }

    }, TIEMPO_RETO);

    return true;
  }


  // =========================================
  // ✅ ACEPTAR DUELO
  // =========================================

  // Los comandos generales .aceptar/.rechazar se comparten con MATRIMONIO.
  // El módulo de duelo solo los consume si quien escribe es el usuario retado.
  if (comando === "aceptar" || comando === "rechazar") {
    const pendiente = duelos.get(chat);
    if (
      !pendiente ||
      pendiente.tipo !== "reto" ||
      pendiente.jugador2.id !== id
    ) {
      return false;
    }
    comando = comando === "aceptar" ? "aceptarduelo" : "rechazarduelo";
  }

  if (comando === "aceptarduelo") {

    const dueloActual =
      duelos.get(chat);

    if (
      !dueloActual ||
      dueloActual.tipo !== "reto"
    ) {

      await sock.sendMessage(chat, {
        text:
          "❌ No hay ningún reto pendiente. Usa *.duelo @usuario* para iniciar uno."
      });

      return true;
    }

    if (Date.now() - dueloActual.creado > TIEMPO_RETO) {
      duelos.delete(chat);
      await sock.sendMessage(chat, {
        text: "⏰ Este desafío ya expiró. Si quieren jugar, envíen un nuevo *.duelo @usuario*."
      });
      return true;
    }

    if (
      dueloActual.jugador2.id !== id
    ) {

      await sock.sendMessage(chat, {
        text:
          "❌ Solo el usuario retado puede aceptar."
      });

      return true;
    }

    dueloActual.jugador2.nombre =
      obtenerNombre(msg, id);

    dueloActual.tipo = "combate";

    dueloActual.arena =
      elegirArena();

    dueloActual.turnos = 1;

    dueloActual.turno =
      Math.random() < 0.5
        ? dueloActual.jugador1.id
        : dueloActual.jugador2.id;

    // Registrar jugadores

    obtenerJugadorDB(
      dueloActual.jugador1.id,
      dueloActual.jugador1.nombre
    );

    obtenerJugadorDB(
      dueloActual.jugador2.id,
      dueloActual.jugador2.nombre
    );

    await sock.sendMessage(chat, {

      text:
`⚔️ ━━━ DUELO INICIADO ━━━ ⚔️

👤 ${dueloActual.jugador1.nombre}
❤️ ${HP_MAX} HP

🆚

👤 ${dueloActual.jugador2.nombre}
❤️ ${HP_MAX} HP

${dueloActual.arena.icono} Arena:
${dueloActual.arena.nombre}

🎲 ¡El primer turno será para
${jugadorPorId(
  dueloActual,
  dueloActual.turno
).nombre}!`

    });

    await sock.sendMessage(chat, {

      text:
        mensajeTurno(dueloActual),

      mentions: [
        dueloActual.jugador1.id,
        dueloActual.jugador2.id
      ]

    });

    return true;
  }


  // =========================================
  // ❌ RECHAZAR DUELO
  // =========================================

  if (comando === "rechazardduelo" || comando === "rechazarduelo") {

    const dueloActual =
      duelos.get(chat);

    if (
      !dueloActual ||
      dueloActual.tipo !== "reto"
    ) {

      await sock.sendMessage(chat, {
        text:
          "❌ No hay ningún reto pendiente."
      });

      return true;
    }

    if (
      dueloActual.jugador2.id !== id
    ) {

      await sock.sendMessage(chat, {
        text:
          "❌ Solo el usuario retado puede rechazar."
      });

      return true;
    }

    duelos.delete(chat);

    await sock.sendMessage(chat, {

      text:
`❌ ${dueloActual.jugador2.nombre}
rechazó el desafío.

⚔️ El duelo ha sido cancelado.`

    });

    return true;
  }


  // =========================================
  // 🎮 ACCIONES DEL COMBATE
  // =========================================

  const acciones = [

    "atacar",
    "defender",
    "habilidad",
    "especial",
    "curar",
    "cargar",
    "riesgo"

  ];

  if (acciones.includes(comando)) {

    return await procesarAccion(
      sock,
      chat,
      comando,
      id
    );

  }

  return false;
}


// =========================================
// 📦 EXPORTAR COMANDO
// =========================================

module.exports = duelo;
