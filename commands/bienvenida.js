const grupos = require("./grupos");
const path = require("path");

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

function obtenerConfiguracion(chat) {
  const grupo = grupos.obtenerGrupo(chat);
  if (typeof grupo.bienvenida !== "boolean") grupo.bienvenida = false;
  if (typeof grupo.despedida !== "boolean") grupo.despedida = false;
  if (!grupo.textoBienvenida) grupo.textoBienvenida = TEXTO_BIENVENIDA;
  if (!grupo.textoDespedida) grupo.textoDespedida = TEXTO_DESPEDIDA;
  return grupo;
}

function guardarConfiguracion(chat, grupo) {
  const db = grupos.cargarGrupos();
  db[chat] = grupo;
  grupos.guardarGrupos(db);
}

async function procesarComando(sock, chat, comando, args, esAdmin) {
  const cmd = String(comando || "").toLowerCase();
  if (!["bienvenida", "despedida", "textobienvenida", "textodespedida"].includes(cmd)) return false;
  if (!chat || !chat.endsWith("@g.us")) return false;
  if (!esAdmin) {
    await sock.sendMessage(chat, { text: "❌ Solo los administradores pueden configurar estos mensajes." });
    return true;
  }

  const grupo = obtenerConfiguracion(chat);
  if (cmd === "bienvenida" || cmd === "despedida") {
    const opcion = String(args[0] || "estado").toLowerCase();
    if (opcion === "on" || opcion === "off") {
      grupo[cmd] = opcion === "on";
      guardarConfiguracion(chat, grupo);
      await sock.sendMessage(chat, { text: opcion === "on" ? `✅ ${cmd === "bienvenida" ? "Bienvenida" : "Despedida"} activada para este grupo.` : `🔕 ${cmd === "bienvenida" ? "Bienvenida" : "Despedida"} desactivada para este grupo.` });
    } else {
      await sock.sendMessage(chat, { text: `⚙️ *CONFIGURACIÓN ${cmd.toUpperCase()}*\n\nEstado: ${grupo[cmd] ? "🟢 Activada" : "🔴 Desactivada"}\n\n.${cmd} on\n.${cmd} off\n.${cmd} estado` });
    }
    return true;
  }

  const campo = cmd === "textobienvenida" ? "textoBienvenida" : "textoDespedida";
  const predeterminado = cmd === "textobienvenida" ? TEXTO_BIENVENIDA : TEXTO_DESPEDIDA;
  const nuevoTexto = args.join(" ").trim();
  if (nuevoTexto) {
    grupo[campo] = nuevoTexto;
    guardarConfiguracion(chat, grupo);
    await sock.sendMessage(chat, { text: `✅ Texto de ${cmd === "textobienvenida" ? "bienvenida" : "despedida"} actualizado.\n\nVariables disponibles: {nombre}, {grupo} y {miembros}.` });
  } else {
    await sock.sendMessage(chat, { text: `📝 *TEXTO ACTUAL*\n\n${grupo[campo] || predeterminado}\n\nPara cambiarlo:\n.${cmd} tu nuevo mensaje\n\nVariables: {nombre}, {grupo} y {miembros}.` });
  }
  return true;
}

function normalizarJid(valor) {
  let jid = typeof valor === "string" ? valor : valor?.phoneNumber || valor?.jid || valor?.participant || valor?.id;
  if (typeof jid !== "string" || !jid.trim()) return null;
  jid = jid.trim().replace(/:\d+(?=@)/, "");
  if (/^\+?\d+$/.test(jid)) jid = jid.replace(/^\+/, "") + "@s.whatsapp.net";
  return jid;
}

async function resolverJid(sock, valor) {
  let jid = normalizarJid(valor);
  if (!jid) return null;
  if (jid.endsWith("@lid")) {
    try {
      const numero = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
      if (typeof numero === "string" && numero.trim()) jid = normalizarJid(numero) || jid;
    } catch (error) {
      console.log("⚠️ No se pudo resolver el LID del participante:", error?.message || error);
    }
  }
  return jid;
}

async function enviarEvento(sock, chat, participante, nombre, plantilla, nombreGrupo, miembros) {
  const texto = String(plantilla || "").replace(/\{nombre\}/gi, nombre).replace(/\{grupo\}/gi, nombreGrupo).replace(/\{miembros\}/gi, String(miembros));
  let foto = null;
  try {
    if (typeof sock.profilePictureUrl === "function") {
      const url = await sock.profilePictureUrl(participante, "image");
      if (url) {
        const respuesta = await fetch(url);
        if (respuesta.ok) foto = Buffer.from(await respuesta.arrayBuffer());
      }
    }
  } catch (error) {
    console.log("⚠️ No se pudo obtener la foto de perfil:", error?.message || error);
  }
  if (foto) await sock.sendMessage(chat, { image: foto, caption: texto, mentions: [participante] });
  else await sock.sendMessage(chat, { text: texto, mentions: [participante] });
}

async function procesarEvento(sock, update) {
  const chat = update?.id;
  const accion = update?.action;
  if (!chat || !chat.endsWith("@g.us")) return;
  if (accion !== "add" && accion !== "remove") return;

  const configuracion = obtenerConfiguracion(chat);
  if (accion === "add" && !configuracion.bienvenida) return;
  if (accion === "remove" && !configuracion.despedida) return;

  let metadata = null;
  let nombreGrupo = "el grupo";
  await new Promise(resolve => setTimeout(resolve, 1000));
  try {
    metadata = await sock.groupMetadata(chat);
    nombreGrupo = metadata?.subject || nombreGrupo;
  } catch (error) {
    console.log("⚠️ No se pudo obtener la información del grupo:", error?.message || error);
  }
  const autor = await resolverJid(sock, update.author);
  for (const dato of update.participants || []) {
    const participante = await resolverJid(sock, dato);
    if (!participante) continue;
    // Una expulsión por administrador no es una despedida voluntaria.
    if (accion === "remove" && autor && autor !== participante) continue;
    let nombre = participante.split("@")[0];
    try { if (typeof sock.getName === "function") nombre = (await sock.getName(participante)) || nombre; } catch {}
    const miembros = Array.isArray(metadata?.participants) ? metadata.participants.length : "No disponible";
    const plantilla = accion === "add" ? configuracion.textoBienvenida : configuracion.textoDespedida;
    try { await enviarEvento(sock, chat, participante, nombre, plantilla, nombreGrupo, miembros); }
    catch (error) { console.log("❌ Error enviando bienvenida/despedida:", error?.message || error); }
  }
}

module.exports = { procesarComando, procesarEvento };
