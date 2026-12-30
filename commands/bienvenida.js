const grupos = require("./grupos");

function normalizarJid(valor) {
  let jid = typeof valor === "string"
    ? valor
    : valor?.phoneNumber || valor?.jid || valor?.participant || valor?.id;

  if (typeof jid !== "string" || !jid.trim()) return null;
  jid = jid.trim().replace(/:\d+(?=@)/, "");

  if (/^\+?\d+$/.test(jid)) {
    jid = jid.replace(/^\+/, "") + "@s.whatsapp.net";
  }
  return jid;
}

async function resolverJid(sock, valor) {
  let jid = normalizarJid(valor);
  if (!jid) return null;

  if (jid.endsWith("@lid")) {
    try {
      const numero = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
      if (typeof numero === "string" && numero.trim()) {
        jid = normalizarJid(numero) || jid;
      }
    } catch (error) {
      console.log("⚠️ No se pudo resolver el LID del participante:", error?.message || error);
    }
  }
  return jid;
}

async function enviarEvento(sock, chat, participante, nombre, plantilla, nombreGrupo, miembros) {
  const texto = String(plantilla || "")
    .replace(/\{nombre\}/gi, nombre)
    .replace(/\{grupo\}/gi, nombreGrupo)
    .replace(/\{miembros\}/gi, String(miembros));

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

  if (foto) {
    await sock.sendMessage(chat, {
      image: foto,
      caption: texto,
      mentions: [participante]
    });
  } else {
    await sock.sendMessage(chat, {
      text: texto,
      mentions: [participante]
    });
  }
}

// Este módulo únicamente envía bienvenida y despedida.
// La activación y los textos se configuran desde grupos.js.
async function procesarEvento(sock, update) {
  const chat = update?.id;
  const accion = update?.action;

  if (!chat || !chat.endsWith("@g.us")) return;
  if (accion !== "add" && accion !== "remove") return;

  const configuracion = grupos.obtenerGrupo(chat);
  if (accion === "add" && !configuracion.bienvenida) return;
  if (accion === "remove" && !configuracion.despedida) return;

  let metadata = null;
  let nombreGrupo = "el grupo";

  // Da tiempo a que WhatsApp actualice la lista de participantes.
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

    // Una salida hecha por un administrador no se anuncia como despedida.
    // Solo se publica cuando el propio participante sale voluntariamente.
    if (accion === "remove" && autor !== participante) continue;

    let nombre = participante.split("@")[0];
    try {
      if (typeof sock.getName === "function") {
        nombre = (await sock.getName(participante)) || nombre;
      }
    } catch {}

    const miembros = Array.isArray(metadata?.participants)
      ? metadata.participants.length
      : "No disponible";

    const plantilla = accion === "add"
      ? configuracion.textoBienvenida
      : configuracion.textoDespedida;

    try {
      await enviarEvento(
        sock,
        chat,
        participante,
        nombre,
        plantilla,
        nombreGrupo,
        miembros
      );
    } catch (error) {
      console.log("❌ Error enviando bienvenida/despedida:", error?.message || error);
    }
  }
}

module.exports = { procesarEvento };
