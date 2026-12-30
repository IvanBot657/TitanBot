const fs = require("fs");

// Expulsiones solicitadas explícitamente mediante .kick.
// La marca se consume cuando llega el evento de Baileys.
const expulsionesKickPendientes = new Map();
const TIEMPO_EXPULSION_KICK_MS = 30000;

function normalizarUsuarioKick(usuario) {
  if (usuario && typeof usuario === "object") {
    usuario = usuario.phoneNumber || usuario.jid || usuario.participant || usuario.id;
  }
  if (typeof usuario !== "string" || !usuario.trim()) return null;
  let jid = usuario.trim().toLowerCase();
  // Quita el identificador de dispositivo: 123:4@s.whatsapp.net.
  jid = jid.replace(/:\\d+(?=@)/, "");
  // Un número sin sufijo y el mismo número con @s.whatsapp.net
  // deben producir la misma clave.
  if (/^\\+?\\d+$/.test(jid)) jid = jid.replace(/^\\+/, "") + "@s.whatsapp.net";
  return jid;
}

function claveExpulsion(chat, usuario) {
  const normalizado = normalizarUsuarioKick(usuario);
  return normalizado ? `${chat}:${normalizado}` : null;
}

function registrarExpulsionKick(chat, usuario) {
  if (!chat || !usuario) return;
  const clave = claveExpulsion(chat, usuario);
  if (!clave) return;
  expulsionesKickPendientes.set(clave, Date.now() + TIEMPO_EXPULSION_KICK_MS);
}

function cancelarExpulsionKick(chat, usuario) {
  if (!chat || !usuario) return;
  expulsionesKickPendientes.delete(claveExpulsion(chat, usuario));
}

function consumirExpulsionKick(chat, usuario) {
  if (!chat || !usuario) return false;
  const clave = claveExpulsion(chat, usuario);
  if (!clave) return false;
  const vence = expulsionesKickPendientes.get(clave);
  expulsionesKickPendientes.delete(clave);
  return Boolean(vence && vence >= Date.now());
}

const path = require("path");

// ==============================
// BASE DE DATOS
// ==============================

const DB_PATH = path.join(__dirname, "../database/groups.json");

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

function cargarGrupos() {
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, "{}");
    }

    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (error) {
    console.error("Error cargando grupos:", error);
    return {};
  }
}

function guardarGrupos(grupos) {
  try {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify(grupos, null, 2)
    );
  } catch (error) {
    console.error("Error guardando grupos:", error);
  }
}

function obtenerGrupo(chat) {
  const grupos = cargarGrupos();

  if (!grupos[chat] || typeof grupos[chat] !== "object") {
    grupos[chat] = {
      bienvenida: false,
      despedida: false,
      textoBienvenida: TEXTO_BIENVENIDA,
      textoDespedida: TEXTO_DESPEDIDA,
      antilink: false,
      antispam: false,
      reglas: "No hay reglas configuradas.",
      advertencias: {}
    };
  }

  if (typeof grupos[chat].bienvenida !== "boolean") grupos[chat].bienvenida = false;
  if (typeof grupos[chat].despedida !== "boolean") grupos[chat].despedida = false;
  if (!grupos[chat].textoBienvenida) grupos[chat].textoBienvenida = TEXTO_BIENVENIDA;
  if (!grupos[chat].textoDespedida) grupos[chat].textoDespedida = TEXTO_DESPEDIDA;

  guardarGrupos(grupos);
  return grupos[chat];
}

// ==============================
// COMPROBAR ADMIN DEL BOT
// ==============================

async function botEsAdmin(sock, chat) {
  try {
    const metadata = await sock.groupMetadata(chat);

    const botId = sock.user?.id;

    if (!botId) {
      console.log("❌ No se pudo obtener el ID del bot.");
      return false;
    }

    const limpiarId = (id) => {
      if (!id) return null;

      return String(id)
        .split(":")[0]
        .split("@")[0];
    };

    const botNumero = limpiarId(botId);
    const botLid = limpiarId(sock.user?.lid);

    console.log("🤖 ID bot:", botId);
    console.log("📱 Número bot:", botNumero);
    console.log("🆔 LID bot:", botLid);

    const bot = metadata.participants.find((participante) => {
      const participanteId =
        limpiarId(participante.id);

      const participanteLid =
        limpiarId(participante.lid);

      return (
        participanteId === botNumero ||
        participanteId === botLid ||
        participanteLid === botNumero ||
        participanteLid === botLid
      );
    });

    if (!bot) {
      console.log(
        "❌ No se encontró al bot entre los participantes."
      );

      return false;
    }

    console.log(
      "🤖 Estado administrativo:",
      bot.admin
    );

    return (
      bot.admin === "admin" ||
      bot.admin === "superadmin"
    );

  } catch (error) {
    console.error(
      "❌ Error comprobando admin del bot:",
      error
    );

    return false;
  }
}

// ==============================
// OBTENER MENCIÓN
// ==============================

function obtenerMencion(msg) {
  try {
    const mensaje =
      msg?.message?.extendedTextMessage ||
      msg?.message?.imageMessage ||
      msg?.message?.videoMessage ||
      msg?.message?.documentMessage;

    const contexto =
      mensaje?.contextInfo;

    if (
      contexto?.mentionedJid &&
      contexto.mentionedJid.length > 0
    ) {
      return contexto.mentionedJid[0];
    }

    return null;

  } catch {
    return null;
  }
}

// ==============================
// GRUPOS
// ==============================

async function grupos(
  sock,
  chat,
  comando,
  args,
  id,
  esGrupo,
  esAdmin,
  msg
) {
  const cmd =
    String(comando || "").toLowerCase();

  const comandosGrupo = [
    "admins",
    "tagall",
    "hidetag",
    "reglas",
    "bienvenida",
    "despedida",
    "textobienvenida",
    "textodespedida",
    "antilink",
    "antispam",
    "promote",
    "demote",
    "kick",
    "add",
    "mute",
    "unmute",
    "linkgrupo",
    "setnombre",
    "setdescripcion",
    "grupo",
    "cerrar",
    "abrir",
    "warn"
  ];

  // ==============================
  // SOLO GRUPOS
  // ==============================

  if (
    comandosGrupo.includes(cmd) &&
    !esGrupo
  ) {
    await sock.sendMessage(chat, {
      text:
        "❌ Este comando solo funciona dentro de un grupo."
    });

    return true;
  }

  const grupo =
    obtenerGrupo(chat);

  // ==============================
  // ADMINS
  // ==============================

  if (cmd === "admins") {
    const metadata =
      await sock.groupMetadata(chat);

    const admins =
      metadata.participants.filter(
        p =>
          p.admin === "admin" ||
          p.admin === "superadmin"
      );

    let texto =
      "👑 *ADMINISTRADORES DEL GRUPO*\n\n";

    admins.forEach((admin, index) => {
      texto +=
        `${index + 1}. @${admin.id.split("@")[0]}\n`;
    });

    await sock.sendMessage(chat, {
      text: texto,
      mentions: admins.map(a => a.id)
    });

    return true;
  }

  // ==============================
  // TAGALL
  // ==============================

  if (cmd === "tagall") {
    const metadata =
      await sock.groupMetadata(chat);

    const mentions =
      metadata.participants.map(
        p => p.id
      );

    let texto =
      "📢 *TODOS LOS MIEMBROS*\n\n";

    metadata.participants.forEach(
      (participante, index) => {
        texto +=
          `${index + 1}. @${participante.id.split("@")[0]}\n`;
      }
    );

    await sock.sendMessage(chat, {
      text: texto,
      mentions
    });

    return true;
  }

  // ==============================
  // HIDETAG
  // ==============================

  if (cmd === "hidetag") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar este comando."
      });

      return true;
    }

    const metadata =
      await sock.groupMetadata(chat);

    const mentions =
      metadata.participants.map(
        p => p.id
      );

    const texto =
      args.length > 0
        ? args.join(" ")
        : "📢 Mensaje para todos.";

    await sock.sendMessage(chat, {
      text,
      mentions
    });

    return true;
  }

  // ==============================
  // REGLAS OFICIALES DE TITANBOT
  // ==============================

  if (cmd === "reglas") {
    const reglasOficiales = `⚡🤖 *REGLAS OFICIALES DE TITANBOT* 🤖⚡

📌 *1. Respeto:* Trata bien a todos los integrantes.

🚫 *2. Nada de spam:* Evita enviar mensajes repetidos o molestar con comandos.

🎮 *3. Uso responsable:* Utiliza los comandos del bot correctamente.

🔒 *4. Privacidad:* No compartas información personal de otros participantes.

👑 *5. Respeta a los administradores:* Algunos comandos son exclusivos del dueño o de los administradores.

💡 *6. Nuevas ideas:* Puedes proponer comandos para que el dueño los revise.

⚠️ *7. No abuses del bot:* No intentes aprovechar errores ni afectar su funcionamiento.

📢 *8. Cumple las normas:* Si no se respetan, los administradores podrán tomar medidas.

⚡ *TITANBOT — Evolucionando con su comunidad.*`;

    await sock.sendMessage(chat, {
      text: reglasOficiales
    });

    return true;
  }

  // ==============================
  // BIENVENIDA / DESPEDIDA
  // Los textos se configuran aquí; bienvenida.js solo envía los eventos.
  // ==============================

  if (cmd === "bienvenida" || cmd === "despedida") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text: `❌ Solo los administradores pueden configurar ${cmd}.`
      });
      return true;
    }

    const opcion = String(args[0] || "estado").toLowerCase();
    if (opcion === "on" || opcion === "off") {
      grupo[cmd] = opcion === "on";
      const db = cargarGrupos();
      db[chat] = grupo;
      guardarGrupos(db);
      await sock.sendMessage(chat, {
        text: opcion === "on"
          ? `✅ ${cmd === "bienvenida" ? "Bienvenida" : "Despedida"} activada para este grupo.`
          : `🔕 ${cmd === "bienvenida" ? "Bienvenida" : "Despedida"} desactivada para este grupo.`
      });
      return true;
    }

    if (opcion === "estado" || opcion === "ayuda") {
      await sock.sendMessage(chat, {
        text:
          `⚙️ *CONFIGURACIÓN ${cmd.toUpperCase()}*\n\n` +
          `Estado: ${grupo[cmd] ? "🟢 Activada" : "🔴 Desactivada"}\n\n` +
          `.${cmd} on\n.${cmd} off\n.${cmd} estado`
      });
      return true;
    }

    await sock.sendMessage(chat, {
      text: `Uso:\n.${cmd} on\n.${cmd} off\n.${cmd} estado`
    });
    return true;
  }

  if (cmd === "textobienvenida" || cmd === "textodespedida") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text: "❌ Solo los administradores pueden cambiar estos mensajes."
      });
      return true;
    }

    const campo = cmd === "textobienvenida" ? "textoBienvenida" : "textoDespedida";
    const predeterminado = cmd === "textobienvenida" ? TEXTO_BIENVENIDA : TEXTO_DESPEDIDA;
    const nuevoTexto = args.join(" ").trim();

    if (nuevoTexto) {
      grupo[campo] = nuevoTexto;
      const db = cargarGrupos();
      db[chat] = grupo;
      guardarGrupos(db);
      await sock.sendMessage(chat, {
        text: `✅ Texto de ${cmd === "textobienvenida" ? "bienvenida" : "despedida"} actualizado.\n\nVariables disponibles: {nombre}, {grupo} y {miembros}.`
      });
    } else {
      await sock.sendMessage(chat, {
        text:
          `📝 *TEXTO ACTUAL*\n\n${grupo[campo] || predeterminado}\n\n` +
          `Para cambiarlo:\n.${cmd} tu nuevo mensaje\n\n` +
          `Variables: {nombre}, {grupo} y {miembros}.`
      });
    }
    return true;
  }

  // ==============================
  // ANTILINK
  // ==============================

  if (cmd === "antilink") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden configurar AntiLink."
      });

      return true;
    }

    const opcion =
      String(args[0] || "").toLowerCase();

    if (
      opcion !== "on" &&
      opcion !== "off"
    ) {
      await sock.sendMessage(chat, {
        text:
`🔗 *ANTILINK*

.antilink on
.antilink off`
      });

      return true;
    }

    grupo.antilink =
      opcion === "on";

    const gruposDB =
      cargarGrupos();

    gruposDB[chat] =
      grupo;

    guardarGrupos(
      gruposDB
    );

    await sock.sendMessage(chat, {
      text: grupo.antilink
        ? "🔗 AntiLink activado."
        : "🔓 AntiLink desactivado."
    });

    return true;
  }

  // ==============================
  // ANTISPAM
  // ==============================

  if (cmd === "antispam") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden configurar AntiSpam."
      });

      return true;
    }

    const opcion =
      String(args[0] || "").toLowerCase();

    if (
      opcion !== "on" &&
      opcion !== "off"
    ) {
      await sock.sendMessage(chat, {
        text:
`🛡️ *ANTISPAM*

.antispam on
.antispam off`
      });

      return true;
    }

    grupo.antispam =
      opcion === "on";

    const gruposDB =
      cargarGrupos();

    gruposDB[chat] =
      grupo;

    guardarGrupos(
      gruposDB
    );

    await sock.sendMessage(chat, {
      text: grupo.antispam
        ? "🛡️ AntiSpam activado."
        : "🔓 AntiSpam desactivado."
    });

    return true;
  }

  // ==============================
  // PROMOTE
  // ==============================

  if (cmd === "promote") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar este comando."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador para hacer esto."
      });

      return true;
    }

    const usuario =
      obtenerMencion(msg);

    if (!usuario) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Menciona al usuario.\n\nEjemplo:\n.promote @usuario"
      });

      return true;
    }

    await sock.groupParticipantsUpdate(
      chat,
      [usuario],
      "promote"
    );

    await sock.sendMessage(chat, {
      text:
        `✅ @${usuario.split("@")[0]} ahora es administrador.`,
      mentions: [usuario]
    });

    return true;
  }

  // ==============================
  // DEMOTE
  // ==============================

  if (cmd === "demote") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar este comando."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador para hacer esto."
      });

      return true;
    }

    const usuario =
      obtenerMencion(msg);

    if (!usuario) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Menciona al administrador.\n\nEjemplo:\n.demote @usuario"
      });

      return true;
    }

    await sock.groupParticipantsUpdate(
      chat,
      [usuario],
      "demote"
    );

    await sock.sendMessage(chat, {
      text:
        `✅ @${usuario.split("@")[0]} dejó de ser administrador.`,
      mentions: [usuario]
    });

    return true;
  }

  // ==============================
  // KICK
  // ==============================

  if (cmd === "kick") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar este comando."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador para expulsar usuarios."
      });

      return true;
    }

    const usuario =
      obtenerMencion(msg);

    if (!usuario) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Menciona al usuario.\n\nEjemplo:\n.kick @usuario"
      });

      return true;
    }

    // Registrar primero la intención de .kick para que el evento
    // group-participants.update pueda distinguirlo de otras expulsiones.
    module.exports.registrarExpulsionKick(chat, usuario);

    try {
      await sock.groupParticipantsUpdate(
        chat,
        [usuario],
        "remove"
      );
    } catch (error) {
      module.exports.cancelarExpulsionKick(chat, usuario);
      throw error;
    }

    await sock.sendMessage(chat, {
      text:
        `🚫 @${usuario.split("@")[0]} fue eliminado del grupo.`,
      mentions: [usuario]
    });

    return true;
  }

  // ==============================
  // ADD
  // ==============================

  if (cmd === "add") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar este comando."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador para agregar usuarios."
      });

      return true;
    }

    let numero =
      args.join("").replace(/\D/g, "");

    if (!numero) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Escribe un número.\n\nEjemplo:\n.add 573001234567"
      });

      return true;
    }

    if (!numero.startsWith("57")) {
      numero = "57" + numero;
    }

    const usuario =
      `${numero}@s.whatsapp.net`;

    await sock.groupParticipantsUpdate(
      chat,
      [usuario],
      "add"
    );

    await sock.sendMessage(chat, {
      text:
        `✅ Se intentó agregar a +${numero}.`
    });

    return true;
  }

  // ==============================
  // MUTE
  // ==============================

  if (cmd === "mute") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden cerrar el grupo."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    await sock.groupSettingUpdate(
      chat,
      "announcement"
    );

    await sock.sendMessage(chat, {
      text:
        "🔇 *GRUPO SILENCIADO*\n\nSolo los administradores pueden escribir."
    });

    return true;
  }

  // ==============================
  // UNMUTE
  // ==============================

  if (cmd === "unmute") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden abrir el grupo."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    await sock.groupSettingUpdate(
      chat,
      "not_announcement"
    );

    await sock.sendMessage(chat, {
      text:
        "🔊 *GRUPO ACTIVADO*\n\nTodos pueden escribir nuevamente."
    });

    return true;
  }

  // ==============================
  // LINKGRUPO
  // ==============================

  if (cmd === "linkgrupo") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden obtener el enlace."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    const codigo =
      await sock.groupInviteCode(chat);

    await sock.sendMessage(chat, {
      text:
`🔗 *ENLACE DEL GRUPO*

https://chat.whatsapp.com/${codigo}`
    });

    return true;
  }

  // ==============================
  // SETNOMBRE
  // ==============================

  if (cmd === "setnombre") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden cambiar el nombre."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    const nombre =
      args.join(" ").trim();

    if (!nombre) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Ejemplo:\n.setnombre Nuevo Nombre"
      });

      return true;
    }

    await sock.groupUpdateSubject(
      chat,
      nombre
    );

    await sock.sendMessage(chat, {
      text:
        `✅ Nombre cambiado a:\n*${nombre}*`
    });

    return true;
  }

  // ==============================
  // SETDESCRIPCION
  // ==============================

  if (cmd === "setdescripcion") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden cambiar la descripción."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    const descripcion =
      args.join(" ").trim();

    if (!descripcion) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Ejemplo:\n.setdescripcion Descripción del grupo"
      });

      return true;
    }

    await sock.groupUpdateDescription(
      chat,
      descripcion
    );

    await sock.sendMessage(chat, {
      text:
        "✅ Descripción actualizada."
    });

    return true;
  }

  // ==============================
  // GRUPO
  // ==============================

  if (cmd === "grupo") {
    const metadata =
      await sock.groupMetadata(chat);

    const admins =
      metadata.participants.filter(
        p =>
          p.admin === "admin" ||
          p.admin === "superadmin"
      );

    await sock.sendMessage(chat, {
      text:
`👥 *INFORMACIÓN DEL GRUPO*

📛 Nombre: ${metadata.subject}
👤 Miembros: ${metadata.participants.length}
👑 Administradores: ${admins.length}

🆔 ID:
${chat}`
    });

    return true;
  }

  // ==============================
  // CERRAR
  // ==============================

  if (cmd === "cerrar") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden cerrar el grupo."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    await sock.groupSettingUpdate(
      chat,
      "announcement"
    );

    await sock.sendMessage(chat, {
      text:
        "🔒 *GRUPO CERRADO*\n\nSolo los administradores pueden escribir."
    });

    return true;
  }

  // ==============================
  // ABRIR
  // ==============================

  if (cmd === "abrir") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden abrir el grupo."
      });

      return true;
    }

    if (!(await botEsAdmin(sock, chat))) {
      await sock.sendMessage(chat, {
        text:
          "❌ Necesito ser administrador."
      });

      return true;
    }

    await sock.groupSettingUpdate(
      chat,
      "not_announcement"
    );

    await sock.sendMessage(chat, {
      text:
        "🔓 *GRUPO ABIERTO*\n\nTodos pueden escribir nuevamente."
    });

    return true;
  }

  // ==============================
  // WARN
  // ==============================

  if (cmd === "warn") {
    if (!esAdmin) {
      await sock.sendMessage(chat, {
        text:
          "❌ Solo los administradores pueden usar warn."
      });

      return true;
    }

    const usuario =
      obtenerMencion(msg);

    if (!usuario) {
      await sock.sendMessage(chat, {
        text:
          "⚠️ Menciona al usuario.\n\nEjemplo:\n.warn @usuario"
      });

      return true;
    }

    const numero =
      usuario.split("@")[0];

    if (!grupo.advertencias) {
      grupo.advertencias = {};
    }

    if (!grupo.advertencias[numero]) {
      grupo.advertencias[numero] = 0;
    }

    grupo.advertencias[numero]++;

    const gruposDB =
      cargarGrupos();

    gruposDB[chat] =
      grupo;

    guardarGrupos(
      gruposDB
    );

    const cantidad =
      grupo.advertencias[numero];

    await sock.sendMessage(chat, {
      text:
`⚠️ *ADVERTENCIA*

👤 Usuario: @${numero}
📊 Advertencias: ${cantidad}/3`,
      mentions: [usuario]
    });

    return true;
  }

  return false;
}

// ==============================
// EXPORTACIÓN
// ==============================

module.exports = grupos;
module.exports.grupos = grupos;
module.exports.cargarGrupos = cargarGrupos;
module.exports.guardarGrupos = guardarGrupos;
module.exports.obtenerGrupo = obtenerGrupo;

module.exports.registrarExpulsionKick = registrarExpulsionKick;
module.exports.cancelarExpulsionKick = cancelarExpulsionKick;
module.exports.consumirExpulsionKick = consumirExpulsionKick;
