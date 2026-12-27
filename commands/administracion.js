const fs = require("fs");
const path = require("path");

const DB_DIR = path.join(__dirname, "..", "database");
const DB_FILE = path.join(DB_DIR, "administracion-grupos.json");
const WARN_FILE = path.join(DB_DIR, "advertencias.json");
const CALLS_FILE = path.join(DB_DIR, "antillamadas.json");

const REGLAS_PREDETERMINADAS = [
  "No enviar spam, flood ni mensajes repetidos.",
  "Respetar a todos los miembros; no insultar ni acosar.",
  "No enviar contenido inapropiado o que incumpla la ley.",
  "No hacer publicidad sin autorización de los administradores.",
  "No compartir enlaces sospechosos ni intentar estafas."
];

function asegurarArchivo(archivo) {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(archivo)) fs.writeFileSync(archivo, "{}");
}

function leer(archivo) {
  asegurarArchivo(archivo);
  try {
    const data = JSON.parse(fs.readFileSync(archivo, "utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (error) {
    console.error(`[ADMIN] No se pudo leer ${path.basename(archivo)}:`, error.message);
    return {};
  }
}

function guardar(archivo, data) {
  asegurarArchivo(archivo);
  fs.writeFileSync(archivo, JSON.stringify(data, null, 2));
}

function configGrupo(grupo) {
  const db = leer(DB_FILE);
  if (!db[grupo]) {
    db[grupo] = {
      alertasAdministradores: false,
      botActivo: true,
      antispamActivo: true,
      antilinkActivo: true,
      reglas: [...REGLAS_PREDETERMINADAS],
      bloqueados: {}
    };
    guardar(DB_FILE, db);
  } else {
    let cambio = false;
    if (typeof db[grupo].alertasAdministradores !== "boolean") {
      db[grupo].alertasAdministradores = false;
      cambio = true;
    }
    if (typeof db[grupo].botActivo !== "boolean") {
      db[grupo].botActivo = true;
      cambio = true;
    }
    if (typeof db[grupo].antispamActivo !== "boolean") {
      db[grupo].antispamActivo = true;
      cambio = true;
    }
    // Al migrar grupos antiguos, conservar el comportamiento previo:
    // si el antispam estaba activo, el antilink también queda activo.
    if (typeof db[grupo].antilinkActivo !== "boolean") {
      db[grupo].antilinkActivo = db[grupo].antispamActivo !== false;
      cambio = true;
    }
    if (!Array.isArray(db[grupo].reglas)) {
      db[grupo].reglas = [...REGLAS_PREDETERMINADAS];
      cambio = true;
    }
    if (!db[grupo].bloqueados || typeof db[grupo].bloqueados !== "object" || Array.isArray(db[grupo].bloqueados)) {
      db[grupo].bloqueados = {};
      cambio = true;
    }
    if (cambio) guardar(DB_FILE, db);
  }
  return db[grupo];
}

function guardarConfig(grupo, config) {
  const db = leer(DB_FILE);
  db[grupo] = config;
  guardar(DB_FILE, db);
}

function botActivo(grupo) {
  if (!grupo || !grupo.endsWith("@g.us")) return true;
  return configGrupo(grupo).botActivo !== false;
}

function normalizarJid(jid) {
  // Baileys puede entregar el participante como JID o como objeto.
  // Extraemos el identificador antes de convertirlo a texto.
  const identificador = jid && typeof jid === "object"
    ? (jid.id || jid.jid || jid.lid || jid.phoneNumber || jid.participant || jid.user?.id)
    : jid;

  return String(identificador || "").trim().replace(/:\d+@/, "@");
}

function obtenerObjetivo(args, msg) {
  const contexto = msg?.message?.extendedTextMessage?.contextInfo ||
    msg?.message?.imageMessage?.contextInfo ||
    msg?.message?.videoMessage?.contextInfo || {};
  const mencionado = contexto.mentionedJid?.[0];
  if (mencionado) return normalizarJid(mencionado);

  const valor = String(args?.[0] || "").replace(/[<>,]/g, "").trim();
  if (!valor) return null;
  if (valor.includes("@")) return normalizarJid(valor);
  const numero = valor.replace(/\D/g, "");
  return numero.length >= 7 ? `${numero}@s.whatsapp.net` : null;
}

function esComandoAdmin(comando) {
  return [
    "alerts", "alertas", "bot",
    "advertir", "warn", "advertencias", "warnings",
    "delwarn", "quitarwarn", "reglas", "antispam", "antilink", "antienlace", "antillamadas",
    "bloqueo", "desbloqueo"
  ].includes(comando);
}

// =====================================================
// 🛡️ ANTISPAM + SANCIONES PROGRESIVAS
// 1.ª infracción: advertencia.
// 2.ª infracción: borrar el mensaje (si el bot es administrador).
// 3.ª infracción: expulsar (si el bot es administrador).
// =====================================================
const historialMensajes = new Map();
const alertasAntispam = new Map();
const VENTANA_HISTORIAL_MS = 20000;
const ENFRIAMIENTO_SANCION_MS = 15000;

function textoComparable(texto) {
  return String(texto || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " [enlace] ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

function detectarEnlace(texto) {
  const enlaces = String(texto || "").match(/(?:https?:\/\/|www\.)[^\s<>]+/gi) || [];
  if (!enlaces.length) return null;

  const enlace = enlaces[0].replace(/[),.!?;]+$/, "");
  let host = "enlace";
  try {
    const url = new URL(/^www\./i.test(enlace) ? `https://${enlace}` : enlace);
    host = url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {}
  return { host, motivo: "envío de enlaces no permitido" };
}

function buscarParticipante(metadata, jid) {
  const objetivo = normalizarJid(jid);
  return (metadata?.participants || []).find(p => normalizarJid(p.id) === objetivo);
}

function buscarClaveAdvertencias(dbGrupo, jid) {
  const normalizado = normalizarJid(jid);
  return Object.keys(dbGrupo || {}).find(clave => normalizarJid(clave) === normalizado) || normalizado;
}

function botEsAdministrador(sock, metadata) {
  const botJid = normalizarJid(sock.user?.id || sock.user?.jid || "");
  const bot = buscarParticipante(metadata, botJid);
  return bot?.admin === "admin" || bot?.admin === "superadmin";
}

async function eliminarMensaje(sock, grupo, msg) {
  if (!msg?.key) return false;
  try {
    await sock.sendMessage(grupo, { delete: msg.key });
    return true;
  } catch (error) {
    console.error("[ANTISPAM] No se pudo eliminar el mensaje:", error?.message || error);
    return false;
  }
}

async function aplicarSancionAutomatica(sock, grupo, autor, motivo, msg, metadata) {
  const db = leer(WARN_FILE);
  if (!db[grupo]) db[grupo] = {};
  if (!Array.isArray(db[grupo][autor])) db[grupo][autor] = [];

  const regla = /enlace/i.test(motivo) ? 5 : 1;
  db[grupo][autor].push({
    regla,
    motivo: `Automática: ${motivo}`,
    admin: "TITANBOT",
    tipo: "automatica",
    fecha: new Date().toISOString()
  });
  guardar(WARN_FILE, db);

  const total = db[grupo][autor].length;
  const admins = (metadata.participants || [])
    .filter(p => p.admin === "admin" || p.admin === "superadmin")
    .map(p => normalizarJid(p.id))
    .filter(Boolean);
  const menciones = [...new Set([autor, ...admins])];

  // WhatsApp solo permite moderar a otros miembros cuando el bot tiene
  // permisos de administrador en el grupo.
  const botAdmin = botEsAdministrador(sock, metadata);

  let mensajeEliminado = false;
  if (total >= 2 && botAdmin) {
    mensajeEliminado = await eliminarMensaje(sock, grupo, msg);
  }

  let expulsado = false;
  let errorExpulsion = "";
  if (total >= 3) {
    // No dependemos de comparar sock.user.id con los participantes:
    // WhatsApp puede entregar el identificador del bot en formato LID.
    // La propia API confirma si el bot tiene permiso para expulsar.
    try {
      await sock.groupParticipantsUpdate(grupo, [autor], "remove");
      expulsado = true;
    } catch (error) {
      errorExpulsion = error?.message || "WhatsApp no permitió expulsar al usuario.";
      console.error("[ANTISPAM] No se pudo expulsar al usuario:", errorExpulsion);
    }
  }

  let estado;
  if (expulsado) {
    estado = "🚫 *USUARIO EXPULSADO*\nSe alcanzaron 3 advertencias.";
  } else if (total >= 3) {
    estado = `⚠️ *TERCERA ADVERTENCIA*\nNo se pudo completar la expulsión. ${errorExpulsion}`;
  } else if (total === 2) {
    estado = mensajeEliminado
      ? "🗑️ *SEGUNDA ADVERTENCIA*\nEl mensaje fue eliminado."
      : "⚠️ *SEGUNDA ADVERTENCIA*\nNo se pudo eliminar el mensaje; revisa que TITANBOT sea administrador.";
  } else {
    estado = "⚠️ *PRIMERA ADVERTENCIA*\nEvita repetir esta conducta.";
  }

  await sock.sendMessage(grupo, {
    text: `🛡️ *SANCIONES DE TITANBOT*\n\n👤 Usuario: @${autor.split("@")[0]}\n📌 Motivo: ${motivo}\n🔢 Advertencias: ${total}/3\n\n${estado}`,
    mentions: menciones
  });
}

async function analizarMensaje(sock, grupo, remitente, texto, msg) {
  if (!grupo || !grupo.endsWith("@g.us") || !remitente) return;
  const ahora = Date.now();
  const autor = normalizarJid(remitente);
  if (!autor || autor.endsWith("@g.us")) return;

  try {
    const cfg = configGrupo(grupo);
    const metadata = await sock.groupMetadata(grupo);
    const participante = buscarParticipante(metadata, autor);
    if (!participante) return;
    if (participante.admin === "admin" || participante.admin === "superadmin") return;

    // Bloqueo individual de 5 minutos: se mantiene independiente de ambos filtros.
    const hasta = Number(cfg.bloqueados?.[autor] || 0);
    if (hasta > ahora) {
      if (botEsAdministrador(sock, metadata)) await eliminarMensaje(sock, grupo, msg);
      return;
    } else if (hasta) {
      delete cfg.bloqueados[autor];
      guardarConfig(grupo, cfg);
    }

    const razones = [];
    const enlace = cfg.antilinkActivo ? detectarEnlace(texto) : null;

    // ANTILINK funciona aunque el antispam esté apagado.
    if (enlace) {
      razones.push(`enlace (${enlace.host}: ${enlace.motivo})`);
      if (botEsAdministrador(sock, metadata)) {
        await eliminarMensaje(sock, grupo, msg);
      }
    }

    // El antispam solo controla mensajes repetidos y flood.
    let mensajesDiezSegundos = 0;
    if (cfg.antispamActivo) {
      const claveHistorial = `${grupo}:${autor}`;
      const anteriores = (historialMensajes.get(claveHistorial) || [])
        .filter(item => ahora - item.fecha <= VENTANA_HISTORIAL_MS);
      const comparable = textoComparable(texto);
      anteriores.push({ fecha: ahora, texto: comparable });
      historialMensajes.set(claveHistorial, anteriores);

      if (historialMensajes.size > 3000) {
        const primeraClave = historialMensajes.keys().next().value;
        if (primeraClave) historialMensajes.delete(primeraClave);
      }

      const repetidos = comparable
        ? anteriores.filter(item => item.texto && item.texto === comparable && ahora - item.fecha <= 20000).length
        : 0;
      mensajesDiezSegundos = anteriores.filter(item => ahora - item.fecha <= 10000).length;
      if (repetidos >= 3) razones.push(`spam: repitió el mismo mensaje ${repetidos} veces en 20 segundos`);
      if (mensajesDiezSegundos >= 6) razones.push(`flood: envió ${mensajesDiezSegundos} mensajes en 10 segundos`);
    }

    if (!razones.length) return;

    const claveSancion = `${grupo}:${autor}`;
    const tipoPrincipal = enlace
      ? "enlace"
      : (mensajesDiezSegundos >= 6 ? "flood" : "repetidos");
    const llaveSancion = `${claveSancion}:${tipoPrincipal}`;
    const ultimaSancion = alertasAntispam.get(llaveSancion) || 0;
    if (!enlace && ahora - ultimaSancion < ENFRIAMIENTO_SANCION_MS) return;
    alertasAntispam.set(llaveSancion, ahora);

    await aplicarSancionAutomatica(
      sock, grupo, autor, razones.join("; "), enlace ? null : msg, metadata
    );
  } catch (error) {
    console.error("[ANTISPAM] Error analizando mensaje:", error?.message || error);
  }
}

function llamadasActivas() {
  const db = leer(CALLS_FILE);
  return db.activo === true;
}

function guardarEstadoLlamadas(activo) {
  guardar(CALLS_FILE, { activo: Boolean(activo), actualizado: new Date().toISOString() });
}

async function rechazarLlamadas(sock, eventos) {
  if (!llamadasActivas()) return;
  const lista = Array.isArray(eventos) ? eventos : [eventos];
  for (const llamada of lista) {
    if (!llamada || llamada.status !== "offer" || !llamada.id || !llamada.from) continue;
    try {
      if (typeof sock.rejectCall !== "function") {
        console.error("[ANTILLAMADAS] Esta versión de Baileys no ofrece rejectCall().");
        return;
      }
      await sock.rejectCall(llamada.id, llamada.from);
      console.log(`[ANTILLAMADAS] Llamada rechazada: ${normalizarJid(llamada.from)}`);
    } catch (error) {
      console.error("[ANTILLAMADAS] No se pudo rechazar la llamada:", error?.message || error);
    }
  }
}

async function administrar(sock, chat, comando, args, id, esGrupo, esAdmin, msg) {
  if (!esGrupo) return false;

  const enviar = (text, mentions = []) =>
    sock.sendMessage(chat, { text, mentions });

  const cfg = configGrupo(chat);

  if (comando === "bloqueo" || comando === "desbloqueo") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden aplicar o retirar bloqueos temporales.");
      return true;
    }
    const objetivo = obtenerObjetivo(args, msg);
    if (!objetivo) {
      await enviar("Uso: .bloqueo @usuario (5 minutos)\nPara retirar el bloqueo: .desbloqueo @usuario");
      return true;
    }
    const objetivoNormalizado = normalizarJid(objetivo);
    if (objetivoNormalizado === normalizarJid(id)) {
      await enviar("⚠️ No puedes bloquearte a ti mismo.");
      return true;
    }
    let metadata;
    try {
      metadata = await sock.groupMetadata(chat);
    } catch {
      await enviar("⚠️ No pude consultar los miembros del grupo.");
      return true;
    }
    const miembro = buscarParticipante(metadata, objetivoNormalizado);
    if (!miembro) {
      await enviar("⚠️ Ese usuario no está en este grupo.");
      return true;
    }
    if (miembro.admin === "admin" || miembro.admin === "superadmin") {
      await enviar("⚠️ No se puede aplicar el bloqueo temporal a otro administrador.");
      return true;
    }
    if (comando === "bloqueo") {
      cfg.bloqueados = cfg.bloqueados || {};
      const fin = Date.now() + 5 * 60 * 1000;
      cfg.bloqueados[objetivoNormalizado] = fin;
      guardarConfig(chat, cfg);
      await enviar(`🔇 *BLOQUEO TEMPORAL ACTIVADO*\n\n👤 Usuario: @${objetivoNormalizado.split("@")[0]}\n⏱️ Duración: 5 minutos.\n\nDurante ese tiempo, TITANBOT eliminará sus mensajes. El usuario todavía podrá intentar escribir.`, [objetivoNormalizado]);
    } else {
      if (cfg.bloqueados) delete cfg.bloqueados[objetivoNormalizado];
      guardarConfig(chat, cfg);
      await enviar(`✅ Se retiró el bloqueo temporal de @${objetivoNormalizado.split("@")[0]}.`, [objetivoNormalizado]);
    }
    return true;
  }

  if (comando === "antillamadas") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden cambiar esta configuración global.");
      return true;
    }
    const estado = String(args[0] || "estado").toLowerCase();
    if (!["on", "off", "estado"].includes(estado)) {
      await enviar("📵 *ANTILLAMADAS DE TITANBOT*\n\n.antillamadas on — Rechazar automáticamente las llamadas entrantes al número del bot.\n.antillamadas off — Desactivar el rechazo automático.\n.antillamadas estado — Consultar el estado.\n\n⚠️ Es una configuración GLOBAL: afecta al número de TITANBOT, no solo a este grupo.");
      return true;
    }
    if (estado !== "estado") guardarEstadoLlamadas(estado === "on");
    await enviar(llamadasActivas()
      ? "🟢 ANTILLAMADAS ACTIVADO GLOBALMENTE. TITANBOT rechazará las llamadas entrantes cuando WhatsApp y Baileys permitan procesarlas."
      : "🔴 ANTILLAMADAS DESACTIVADO GLOBALMENTE.");
    return true;
  }

  if (comando === "antilink" || comando === "antienlace") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden configurar el antilink.");
      return true;
    }
    const estado = String(args[0] || "estado").toLowerCase();
    if (!["on", "off", "estado"].includes(estado)) {
      await enviar("🔗 *ANTILINK DE TITANBOT*\n\n.antienlace on/off/estado o .antilink on/off/estado — Configurar bloqueo de enlaces\n\nEl antilink es independiente del antispam. TITANBOT debe ser administrador para eliminar mensajes.");
      return true;
    }
    if (estado !== "estado") {
      cfg.antilinkActivo = estado === "on";
      guardarConfig(chat, cfg);
    }
    await enviar(cfg.antilinkActivo
      ? "🟢 Antilink ACTIVADO en este grupo."
      : "🔴 Antilink DESACTIVADO en este grupo.");
    return true;
  }

  if (comando === "antispam") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden configurar el antispam.");
      return true;
    }
    const estado = String(args[0] || "estado").toLowerCase();
    if (!["on", "off", "estado"].includes(estado)) {
      await enviar("🛡️ *ANTISPAM DE TITANBOT*\n\n.antispam on — Activar detección\n.antispam off — Desactivar detección\n.antispam estado — Consultar estado\n\nDetecta mensajes repetidos y flood. El bloqueo de enlaces se configura por separado con .antilink on/off. Al acumular 3 advertencias intenta expulsar al usuario. TITANBOT debe ser administrador para eliminar mensajes y expulsar.");
      return true;
    }
    if (estado !== "estado") {
      cfg.antispamActivo = estado === "on";
      guardarConfig(chat, cfg);
    }
    await enviar(cfg.antispamActivo
      ? "🟢 Antispam ACTIVADO en este grupo."
      : "🔴 Antispam DESACTIVADO en este grupo.");
    return true;
  }

  if (comando === "bot") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden activar o desactivar TITANBOT.");
      return true;
    }
    const estado = String(args[0] || "").toLowerCase();
    if (!["on", "off"].includes(estado)) {
      await enviar("🤖 *TITANBOT EN EL GRUPO*\n\n.bot on — Activar el bot\n.bot off — Desactivar sus comandos\n\nSolo administradores.");
      return true;
    }
    cfg.botActivo = estado === "on";
    guardarConfig(chat, cfg);
    await enviar(estado === "on"
      ? "🟢 TITANBOT ha sido activado en este grupo."
      : "🔴 TITANBOT ha sido desactivado en este grupo.\nLos administradores todavía pueden usar .bot on para reactivarlo.");
    return true;
  }

  // Cuando el bot está apagado, bloquea el resto de comandos del grupo.
  // Este módulo sigue aceptando .bot on para reactivarlo.
  if (!botActivo(chat)) {
    return true;
  }

  if (!esComandoAdmin(comando)) return false;

  if (comando === "alerts" || comando === "alertas") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden configurar las alertas.");
      return true;
    }
    const estado = String(args[0] || "").toLowerCase();
    if (!["on", "off"].includes(estado)) {
      await enviar("🔔 *ALERTAS DE ADMINISTRADORES*\n\n.alerts on — Avisar cuando alguien sea promovido o degradado.\n.alerts off — Desactivar las alertas.");
      return true;
    }
    cfg.alertasAdministradores = estado === "on";
    guardarConfig(chat, cfg);
    await enviar(estado === "on"
      ? "🔔 Alertas de cambios de administrador ACTIVADAS."
      : "🔕 Alertas de cambios de administrador DESACTIVADAS.");
    return true;
  }

  if (comando === "reglas") {
    if (!args.length) {
      const lista = cfg.reglas.map((regla, i) => `${i + 1}. ${regla}`).join("\n");
      await enviar(`📜 *REGLAS DEL GRUPO*\n\n${lista}\n\nUn administrador puede agregar una regla con:\n.reglas agregar texto de la regla`);
      return true;
    }
    if (String(args[0]).toLowerCase() === "agregar") {
      if (!esAdmin) {
        await enviar("⛔ Solo los administradores pueden modificar las reglas.");
        return true;
      }
      const nueva = args.slice(1).join(" ").trim();
      if (!nueva) {
        await enviar("Uso: .reglas agregar texto de la regla");
        return true;
      }
      if (cfg.reglas.length >= 20) {
        await enviar("⚠️ El grupo ya tiene el máximo de 20 reglas.");
        return true;
      }
      cfg.reglas.push(nueva);
      guardarConfig(chat, cfg);
      await enviar(`✅ Regla ${cfg.reglas.length} agregada:\n${nueva}`);
      return true;
    }
    await enviar("Uso:\n.reglas — Ver reglas\n.reglas agregar texto — Agregar una regla (administradores)");
    return true;
  }

  if (comando === "advertir" || comando === "warn") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden emitir advertencias.");
      return true;
    }
    const objetivo = obtenerObjetivo(args, msg);
    const numeroRegla = Number(args.find((a, i) => i > 0 && /^\d+$/.test(a)));
    if (!objetivo || !Number.isInteger(numeroRegla) || numeroRegla < 1 || numeroRegla > cfg.reglas.length) {
      await enviar(`⚠️ Uso: .advertir @usuario número_de_regla\nEjemplo: .advertir @usuario 1\n\nConsulta las reglas con .reglas.`);
      return true;
    }
    if (normalizarJid(objetivo) === normalizarJid(id)) {
      await enviar("⚠️ No puedes advertirte a ti mismo.");
      return true;
    }
    const objetivoNormalizado = normalizarJid(objetivo);
    const db = leer(WARN_FILE);
    if (!db[chat]) db[chat] = {};
    const claveObjetivo = buscarClaveAdvertencias(db[chat], objetivoNormalizado);
    if (!Array.isArray(db[chat][claveObjetivo])) db[chat][claveObjetivo] = [];
    const registro = {
      regla: numeroRegla,
      motivo: cfg.reglas[numeroRegla - 1],
      admin: id,
      tipo: "manual",
      fecha: new Date().toISOString()
    };
    db[chat][claveObjetivo].push(registro);
    guardar(WARN_FILE, db);
    const total = db[chat][claveObjetivo].length;

    let resultado = "Respeta las reglas del grupo para evitar nuevas advertencias.";
    if (total >= 3) {
      try {
        const metadata = await sock.groupMetadata(chat);
        const objetivoEnGrupo = buscarParticipante(metadata, objetivoNormalizado);
        const objetivoEsAdmin = objetivoEnGrupo?.admin === "admin" || objetivoEnGrupo?.admin === "superadmin";
        if (!objetivoEnGrupo) {
          resultado = "El usuario ya no está en el grupo.";
        } else if (objetivoEsAdmin) {
          resultado = "Tiene 3 advertencias, pero no se expulsa porque también es administrador.";
        } else {
          // Intentar la expulsión directamente evita falsos negativos
          // cuando WhatsApp identifica al bot mediante un LID.
          await sock.groupParticipantsUpdate(chat, [objetivoNormalizado], "remove");
          resultado = "🚫 Alcanzó 3 advertencias y fue expulsado del grupo.";
        }
      } catch (error) {
        console.error("[ADMIN] No se pudo expulsar tras la tercera advertencia:", error?.message || error);
        resultado = `Llegó a 3 advertencias, pero WhatsApp no permitió expulsarlo.
Detalle: ${String(error?.message || error).slice(0, 220)}`;
      }
    }

    await enviar(
      `⚠️ *ADVERTENCIA REGISTRADA*\n\n👤 Usuario: @${objetivoNormalizado.split("@")[0]}\n📜 Regla ${numeroRegla}: ${registro.motivo}\n🔢 Total de advertencias: ${total}/3\n\n${resultado}`,
      [objetivoNormalizado]
    );
    return true;
  }

  if (comando === "advertencias" || comando === "warnings") {
    const objetivo = obtenerObjetivo(args, msg) || id;
    const db = leer(WARN_FILE);
    const claveObjetivo = buscarClaveAdvertencias(db[chat], objetivo);
    const registros = db[chat]?.[claveObjetivo] || [];
    if (!registros.length) {
      await enviar(`✅ @${objetivo.split("@")[0]} no tiene advertencias registradas.`, [objetivo]);
      return true;
    }
    const detalle = registros.map((w, i) =>
      `${i + 1}. Regla ${w.regla}: ${w.motivo}\n   Fecha: ${new Date(w.fecha).toLocaleString("es-CO")}`
    ).join("\n\n");
    await enviar(`📋 *ADVERTENCIAS DE @${objetivo.split("@")[0]}*\n\n${detalle}\n\nTotal: ${registros.length}`, [objetivo]);
    return true;
  }

  if (comando === "delwarn" || comando === "quitarwarn") {
    if (!esAdmin) {
      await enviar("⛔ Solo los administradores pueden eliminar advertencias.");
      return true;
    }
    const objetivo = obtenerObjetivo(args, msg);
    if (!objetivo) {
      await enviar("Uso: .delwarn @usuario [número]\nSin número elimina todas sus advertencias.");
      return true;
    }
    const db = leer(WARN_FILE);
    const claveObjetivo = buscarClaveAdvertencias(db[chat], objetivo);
    const registros = db[chat]?.[claveObjetivo] || [];
    if (!registros.length) {
      await enviar("ℹ️ Ese usuario no tiene advertencias registradas.");
      return true;
    }
    const indice = Number(args.find((a, i) => i > 0 && /^\d+$/.test(a)));
    if (Number.isInteger(indice) && indice > 0) {
      if (indice > registros.length) {
        await enviar(`⚠️ Solo tiene ${registros.length} advertencia(s).`);
        return true;
      }
      registros.splice(indice - 1, 1);
      if (registros.length) db[chat][claveObjetivo] = registros;
      else delete db[chat][claveObjetivo];
      guardar(WARN_FILE, db);
      await enviar(`🗑️ Se eliminó la advertencia ${indice} de @${objetivo.split("@")[0]}.`, [objetivo]);
    } else {
      delete db[chat][claveObjetivo];
      guardar(WARN_FILE, db);
      await enviar(`🗑️ Se eliminaron todas las advertencias de @${objetivo.split("@")[0]}.`, [objetivo]);
    }
    return true;
  }

  return false;
}

async function alertarCambioAdmin(sock, grupo, participantes, accion) {
  if (!grupo || !grupo.endsWith("@g.us") || !["promote", "demote"].includes(accion)) return;
  const cfg = configGrupo(grupo);
  if (!cfg.alertasAdministradores) return;

  try {
    const afectados = (participantes || []).map(normalizarJid).filter(Boolean);
    if (!afectados.length) return;
    const menciones = [...new Set(afectados)];
    const lista = afectados.map(jid => `@${jid.split("@")[0]}`).join(", ");
    const texto = accion === "promote"
      ? `🔔 *ALERTA DE ADMINISTRADORES*\n\n👑 ${lista} ${afectados.length > 1 ? "han sido promovidos" : "ha sido promovido"} a administrador.\n\nTITANBOT informa este cambio al grupo.`
      : `🔔 *ALERTA DE ADMINISTRADORES*\n\n⚠️ ${lista} ${afectados.length > 1 ? "han perdido" : "ha perdido"} los permisos de administrador.\n\nTITANBOT informa este cambio al grupo.`;
    await sock.sendMessage(grupo, { text: texto, mentions: menciones });
  } catch (error) {
    console.error("[ADMIN] Error enviando alerta de administrador:", error?.message || error);
  }
}

module.exports = {
  administrar,
  botActivo,
  alertarCambioAdmin,
  analizarMensaje,
  rechazarLlamadas,
  llamadasActivas
};
