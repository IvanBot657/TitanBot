const fs = require("fs");
const path = require("path");
const grupos = require("./grupos");

const DB_DIR = path.join(__dirname, "..", "database");
const DB_FILE = path.join(DB_DIR, "groups.json");

const comandos = new Set([
  "bienvenida",
  "despedida",
  "textobienvenida",
  "textodespedida"
]);

const TEXTO_BIENVENIDA =
  "╭━━━「 𝗡𝗨𝗘𝗩𝗢 𝗜𝗡𝗧𝗘𝗚𝗥𝗔𝗡𝗧𝗘 」━━━\n\n" +
  "│ 𖦹 𝗨𝘀𝘂𝗮𝗿𝗶𝗼: @{nombre}\n" +
  "│ 𖦹 𝗚𝗿𝘂𝗽𝗼: {grupo}\n" +
  "│ 𖦹 𝗠𝗶𝗲𝗺𝗯𝗿𝗼 𝗡.º: {miembros}\n\n" +
  "✦ ¡𝗨𝗻𝗮 𝗻𝘂𝗲𝘃𝗮 𝗰𝗮𝗿𝗮 𝗹𝗹𝗲𝗴𝗮 𝗮 𝗹𝗮 𝗰𝗼𝗺𝘂𝗻𝗶𝗱𝗮𝗱!\n\n" +
  "Nos alegra que ahora formes parte de este espacio. Esperamos que disfrutes, compartas y crees buenos momentos junto a todos.\n\n" +
  "𝗘𝘀𝘁𝗮 𝗰𝗮𝘀𝗮 𝘁𝗮𝗺𝗯𝗶é𝗻 𝗲𝘀 𝘁𝘂𝘆𝗮. ¡𝗕𝗶𝗲𝗻𝘃𝗲𝗻𝗶𝗱𝗼!\n\n" +
  "╰━━━━━━「 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 ⚡ 」━━━━━━";

const TEXTO_DESPEDIDA =
  "╭━━━「 𝗨𝗡 𝗠𝗜𝗘𝗠𝗕𝗥𝗢 𝗦𝗘 𝗗𝗘𝗦𝗣𝗜𝗗𝗘 」━━━\n\n" +
  "│ 𖦹 𝗨𝘀𝘂𝗮𝗿𝗶𝗼: @{nombre}\n" +
  "│ 𖦹 𝗚𝗿𝘂𝗽𝗼: {grupo}\n\n" +
  "✦ ¡𝗛𝗮 𝗹𝗹𝗲𝗴𝗮𝗱𝗼 𝗲𝗹 𝗺𝗼𝗺𝗲𝗻𝘁𝗼 𝗱𝗲 𝗱𝗲𝗰𝗶𝗿 𝗵𝗮𝘀𝘁𝗮 𝗽𝗿𝗼𝗻𝘁𝗼!\n\n" +
  "Gracias por haber formado parte de esta comunidad y por los momentos compartidos. Cada persona deja una pequeña huella en este espacio.\n\n" +
  "Te deseamos lo mejor en tu camino. ¡Las puertas siempre estarán abiertas!\n\n" +
  "╰━━━━━━「 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 ⚡ 」━━━━━━";

const TEXTO_EXPULSION =
  "╭━━━━━━━━━━━━━━━━━━━━╮\n" +
  "   ⚠️ 𝗘𝗫𝗣𝗨𝗟𝗦𝗜Ó𝗡 𝗥𝗘𝗚𝗜𝗦𝗧𝗥𝗔𝗗𝗔\n" +
  "╰━━━━━━━━━━━━━━━━━━━━╯\n\n" +
  "┃ 👤 Usuario: @{nombre}\n" +
  "┃ 🛡️ Motivo: Decisión de la administración\n" +
  "┃ ⚖️ Estado: Acceso revocado\n\n" +
  "━━━━━━━━━━━━━━━━━━\n\n" +
  "Las normas de esta comunidad deben respetarse. La administración ha tomado su decisión y el acceso al grupo ha sido revocado.\n\n" +
  "━━━━━━━━━━━━━━━━━━\n" +
  "       ⚡ TITANBOT\n" +
  "   El orden no es negociable.\n" +
  "━━━━━━━━━━━━━━━━━━";

function asegurarDB() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "{}", "utf8");
}

function cargarDB() {
  asegurarDB();
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

function guardarDB(db) {
  asegurarDB();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function obtenerGrupo(db, chat) {
  if (!db[chat] || typeof db[chat] !== "object") {
    db[chat] = {
      bienvenida: false,
      despedida: false,
      reglas: "No hay reglas configuradas."
    };
  }
  if (typeof db[chat].bienvenida !== "boolean") db[chat].bienvenida = false;
  if (typeof db[chat].despedida !== "boolean") db[chat].despedida = false;
  return db[chat];
}

function reemplazarPlantillas(texto, nombre, grupo) {
  return String(texto || "")
    .replace(/\{nombre\}/gi, nombre)
    .replace(/\{grupo\}/gi, grupo);
}

async function enviarConFoto(sock, chat, participante, nombre, texto, despedida = false) {
  const mensaje = String(texto || "").replace(/\{nombre\}/gi, nombre);
  const menciones = participante ? [participante] : [];
  let foto = null;

  try {
    const url = await sock.profilePictureUrl(participante, "image");
    if (url) {
      const respuesta = await fetch(url);
      if (respuesta.ok) foto = Buffer.from(await respuesta.arrayBuffer());
    }
  } catch (error) {
    console.log("⚠️ No se pudo obtener la foto de perfil:", error?.message || error);
  }

  if (foto) {
    await sock.sendMessage(chat, {
      image: foto,
      caption: mensaje,
      mentions: menciones
    });
  } else {
    await sock.sendMessage(chat, {
      text: mensaje,
      mentions: menciones
    });
  }
}

async function ejecutar(sock, chat, comando, args, id, esGrupo, esAdmin, msg) {
  if (!esGrupo) {
    await sock.sendMessage(chat, { text: "❌ Este comando solo funciona en grupos." }, { quoted: msg });
    return true;
  }
  if (!esAdmin) {
    await sock.sendMessage(chat, { text: "⛔ Solo los administradores del grupo pueden configurar bienvenida y despedida." }, { quoted: msg });
    return true;
  }

  const db = cargarDB();
  const grupo = obtenerGrupo(db, chat);
  const accion = (args[0] || "ayuda").toLowerCase();

  if (comando === "bienvenida" || comando === "despedida") {
    if (!["on", "off", "estado", "ayuda"].includes(accion)) {
      await sock.sendMessage(chat, {
        text: `Uso:\n.${comando} on\n.${comando} off\n.${comando} estado`
      }, { quoted: msg });
      return true;
    }
    if (accion === "on" || accion === "off") {
      grupo[comando] = accion === "on";
      guardarDB(db);
      await sock.sendMessage(chat, {
        text: `${accion === "on" ? "✅ Activado" : "🔕 Desactivado"}: *${comando}* para este grupo.`
      }, { quoted: msg });
      return true;
    }
    await sock.sendMessage(chat, {
      text: `⚙️ *CONFIGURACIÓN ${comando.toUpperCase()}*\n\nEstado: ${grupo[comando] ? "🟢 Activada" : "🔴 Desactivada"}`
    }, { quoted: msg });
    return true;
  }

  const campo = comando === "textobienvenida" ? "textoBienvenida" : "textoDespedida";
  const predeterminado = comando === "textobienvenida" ? TEXTO_BIENVENIDA : TEXTO_DESPEDIDA;
  const nuevoTexto = args.join(" ").trim();
  if (nuevoTexto) {
    grupo[campo] = nuevoTexto;
    guardarDB(db);
    await sock.sendMessage(chat, {
      text: `✅ Texto de ${comando === "textobienvenida" ? "bienvenida" : "despedida"} actualizado.\n\nVariables disponibles: {nombre} y {grupo}.`
    }, { quoted: msg });
  } else {
    const actual = grupo[campo] || predeterminado;
    await sock.sendMessage(chat, {
      text: `📝 *TEXTO ACTUAL*\n\n${actual}\n\nPara cambiarlo, escribe:\n.${comando} tu nuevo mensaje\n\nVariables: {nombre} y {grupo}.`
    }, { quoted: msg });
  }
  return true;
}

async function normalizarJidEvento(sock, valor) {
  let jid = typeof valor === "string"
    ? valor
    : valor?.phoneNumber || valor?.jid || valor?.participant || valor?.id;

  if (typeof jid !== "string" || !jid.trim()) return null;
  jid = jid.trim();

  if (jid.endsWith("@lid")) {
    try {
      const numero = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
      if (typeof numero === "string" && numero.trim()) jid = numero.trim();
    } catch {}
  }

  if (/^\\+?\\d+$/.test(jid)) {
    jid = jid.replace(/^\\+/, "") + "@s.whatsapp.net";
  }

  return jid;
}

async function procesarEvento(sock, update) {
  const chat = update?.id;
  const accion = update?.action;
  if (!chat || !chat.endsWith("@g.us")) return;
  if (accion !== "add" && accion !== "remove") return;

  const db = cargarDB();
  const grupo = obtenerGrupo(db, chat);
  guardarDB(db);

  // Las expulsiones hechas con .kick deben avisarse aunque la despedida
  // voluntaria esté desactivada. La bienvenida sí depende de su ajuste.
  if (accion === "add" && !grupo.bienvenida) return;
  if (accion === "remove" && !grupo.despedida &&
      typeof update.esExpulsionKick !== "function") return;

  let nombreGrupo = "el grupo";
  let metadata = null;

  // WhatsApp puede emitir el evento antes de que la lista de miembros
  // quede actualizada. Esperamos brevemente y consultamos de nuevo.
  await new Promise(resolve => setTimeout(resolve, 1200));

  try {
    metadata = await sock.groupMetadata(chat);
    nombreGrupo = metadata?.subject || nombreGrupo;
  } catch (error) {
    console.log("⚠️ No se pudo obtener la información del grupo:", error?.message || error);
  }

  for (const datoParticipante of update.participants || []) {
    // Baileys puede entregar el participante como JID (string) o como objeto.
    // En versiones recientes de Baileys, el evento puede traer un LID
    // (@lid) y también el número real en phoneNumber. Prioriza siempre
    // phoneNumber para evitar mostrar el identificador largo.
    let participante = typeof datoParticipante === "string"
      ? datoParticipante
      : datoParticipante?.phoneNumber ||
        datoParticipante?.jid ||
        datoParticipante?.participant ||
        datoParticipante?.id;

    if (typeof participante !== "string" || !participante.trim()) continue;
    participante = participante.trim();

    // Si solo llegó un LID, intenta resolverlo con el mapeo de Baileys.
    if (participante.endsWith("@lid")) {
      try {
        const numeroReal = await sock.signalRepository?.lidMapping?.getPNForLID?.(participante);
        if (typeof numeroReal === "string" && numeroReal.trim()) {
          participante = numeroReal.trim();
        }
      } catch (error) {
        console.log("⚠️ No se pudo resolver el LID a número:", error?.message || error);
      }
    }

    // Normaliza números que lleguen sin sufijo JID.
    if (/^\+?\d+$/.test(participante)) {
      participante = participante.replace(/^\+/, "") + "@s.whatsapp.net";
    }

    // Solo se muestra el aviso de expulsión cuando el evento corresponde
    // a una expulsión registrada por el comando .kick de TITANBOT.
    // Una salida voluntaria nunca se etiqueta como expulsión.
    const esExpulsion = accion === "remove" &&
      typeof update.esExpulsionKick === "function" &&
      update.esExpulsionKick(participante);

    // Si quien ejecutó el cambio fue otra persona y no fue nuestro .kick,
    // se trata de una expulsión externa: no mostrar despedida ni expulsión.
    const autorEvento = await normalizarJidEvento(sock, update.author);
    const salidaVoluntaria = accion === "remove" &&
      (!autorEvento || autorEvento === participante);
    if (accion === "remove" && !esExpulsion && (!grupo.despedida || !salidaVoluntaria)) continue;

    let nombre = participante.split("@")[0];
    try {
      if (typeof sock.getName === "function") {
        nombre = (await sock.getName(participante)) || nombre;
      }
    } catch {}

    let cantidadMiembros = Array.isArray(metadata?.participants)
      ? metadata.participants.length
      : null;

    // Respaldo: si la consulta de metadata falla, conserva una cifra
    // aproximada basada en el evento recibido y el total conocido si existe.
    if (!Number.isFinite(cantidadMiembros)) {
      cantidadMiembros = "No disponible";
    }

    const plantilla = accion === "add"
      ? (grupo.textoBienvenida || TEXTO_BIENVENIDA)
      : esExpulsion
        ? TEXTO_EXPULSION
        : (grupo.textoDespedida || TEXTO_DESPEDIDA);

    const texto = plantilla
      .replace(/\{grupo\}/gi, nombreGrupo)
      .replace(/\{miembros\}/gi, String(cantidadMiembros));
    await enviarConFoto(sock, chat, participante, nombre, texto, accion === "remove");
  }
}

module.exports = { comandos, ejecutar, procesarEvento };
