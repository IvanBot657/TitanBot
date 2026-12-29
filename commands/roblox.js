// =====================================================
// 🎮 ROBLOX - TITANBOT
// Consulta información pública mediante APIs oficiales.
// Node.js 18+ (recomendado Node 22).
// =====================================================

const API = {
  users: "https://users.roblox.com",
  thumbnails: "https://thumbnails.roblox.com",
  friends: "https://friends.roblox.com",
  games: "https://games.roblox.com",
  groups: "https://groups.roblox.com"
};

async function pedirJSON(url, opciones = {}) {
  const respuesta = await fetch(url, {
    ...opciones,
    headers: {
      "Accept": "application/json",
      ...(opciones.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });

  if (!respuesta.ok) {
    const error = new Error(`Roblox respondió HTTP ${respuesta.status}`);
    error.status = respuesta.status;
    throw error;
  }
  return respuesta.json();
}

function limpiar(valor) {
  return String(valor ?? "").replace(/[<>]/g, "").trim();
}

function numero(valor) {
  return Number(valor || 0).toLocaleString("es-CO");
}

async function buscarUsuario(nombre) {
  const data = await pedirJSON(`${API.users}/v1/usernames/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      usernames: [nombre],
      excludeBannedUsers: false
    })
  });
  return data?.data?.[0] || null;
}

async function obtenerAvatar(userId) {
  const data = await pedirJSON(
    `${API.thumbnails}/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`
  );
  return data?.data?.[0]?.imageUrl || null;
}

async function enviarAvatar(sock, chat, userId, caption) {
  const url = await obtenerAvatar(userId);
  if (!url) {
    await sock.sendMessage(chat, { text: caption });
    return;
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("No se pudo descargar el avatar");
    const buffer = Buffer.from(await response.arrayBuffer());
    await sock.sendMessage(chat, { image: buffer, caption });
  } catch {
    await sock.sendMessage(chat, { text: caption });
  }
}

async function ejecutar(sock, chat, comando, args) {
  const cmd = String(comando || "").toLowerCase();
  const entrada = limpiar(Array.isArray(args) ? args.join(" ") : args);
  const aliasPerfil = ["roblox", "robloxavatar", "robloxid", "robloxamigos", "robloxjuegos"];

  if (aliasPerfil.includes(cmd)) {
    if (!entrada) {
      await sock.sendMessage(chat, {
        text:
          "╭━━━〔 🎮 ROBLOX TITAN 〕━━━╮\n\n" +
          "Escribe el nombre de usuario de Roblox.\n\n" +
          "🎮 .roblox Builderman\n" +
          "🆔 .robloxid Builderman\n" +
          "🖼️ .robloxavatar Builderman\n" +
          "👥 .robloxamigos Builderman\n" +
          "⭐ .robloxjuegos Builderman\n\n" +
          "╰━━━━━━━━━━━━━━━━━━━━╯"
      });
      return true;
    }

    const encontrado = await buscarUsuario(entrada);
    if (!encontrado) {
      await sock.sendMessage(chat, { text: `❌ No encontré el usuario "${entrada}" en Roblox.` });
      return true;
    }

    const userId = encontrado.id;
    const nombre = encontrado.name || entrada;
    const display = encontrado.displayName || nombre;
    const perfil = `https://www.roblox.com/users/${userId}/profile`;

    if (cmd === "robloxid") {
      await sock.sendMessage(chat, {
        text: `🆔 ID DE ROBLOX\n\n👤 Usuario: ${nombre}\n✨ Nombre visible: ${display}\n🔢 ID: ${userId}\n🔗 ${perfil}`
      });
      return true;
    }

    if (cmd === "robloxavatar") {
      await enviarAvatar(sock, chat, userId, `🖼️ AVATAR DE ROBLOX\n\n👤 ${display} (@${nombre})\n🔗 ${perfil}`);
      return true;
    }

    if (cmd === "robloxamigos") {
      const data = await pedirJSON(`${API.friends}/v1/users/${userId}/friends/count`);
      await sock.sendMessage(chat, {
        text: `👥 AMIGOS DE ROBLOX\n\n👤 ${display} (@${nombre})\n🤝 Amigos: ${numero(data.count)}\n🔗 ${perfil}`
      });
      return true;
    }

    if (cmd === "robloxjuegos") {
      const data = await pedirJSON(`${API.games}/v2/users/${userId}/favorite/games?accessFilter=Public&limit=10&sortOrder=Desc`);
      const juegos = (data.data || []).slice(0, 10);
      const lista = juegos.length
        ? juegos.map((j, i) => `${i + 1}. ${limpiar(j.name)}\n   👥 Visitas: ${numero(j.placeVisits)}`).join("\n")
        : "No hay juegos favoritos públicos disponibles.";
      await sock.sendMessage(chat, {
        text: `⭐ JUEGOS FAVORITOS\n\n👤 ${display} (@${nombre})\n\n${lista}\n\n🔗 ${perfil}`
      });
      return true;
    }

    let descripcion = "Sin descripción pública.";
    let creado = "No disponible";
    let prohibido = "No";
    try {
      const detalle = await pedirJSON(`${API.users}/v1/users/${userId}`);
      descripcion = limpiar(detalle.description || "") || "Sin descripción pública.";
      creado = detalle.created ? new Date(detalle.created).toLocaleDateString("es-CO") : creado;
      prohibido = detalle.isBanned ? "Sí" : "No";
    } catch {}

    let amigos = "No disponible";
    try {
      const dataAmigos = await pedirJSON(`${API.friends}/v1/users/${userId}/friends/count`);
      amigos = numero(dataAmigos.count);
    } catch {}

    const texto =
      `╭━━━〔 🎮 PERFIL ROBLOX 〕━━━╮\n\n` +
      `👤 Usuario: ${nombre}\n` +
      `✨ Nombre visible: ${display}\n` +
      `🆔 ID: ${userId}\n` +
      `🤝 Amigos: ${amigos}\n` +
      `📅 Cuenta creada: ${creado}\n` +
      `🚫 Cuenta baneada: ${prohibido}\n\n` +
      `📝 Descripción:\n${descripcion.slice(0, 500)}\n\n` +
      `🔗 ${perfil}\n\n` +
      `╰━━━━━━━━━━━━━━━━━━━━╯`;
    await enviarAvatar(sock, chat, userId, texto);
    return true;
  }

  if (cmd === "robloxgrupo") {
    if (!/^\d+$/.test(entrada)) {
      await sock.sendMessage(chat, { text: "Uso: .robloxgrupo ID_DEL_GRUPO\nEjemplo: .robloxgrupo 1" });
      return true;
    }
    const grupo = await pedirJSON(`${API.groups}/v1/groups/${entrada}`);
    const texto =
      `╭━━━〔 🏰 GRUPO ROBLOX 〕━━━╮\n\n` +
      `🏷️ Nombre: ${limpiar(grupo.name)}\n` +
      `🆔 ID: ${grupo.id}\n` +
      `👑 Propietario: ${limpiar(grupo.owner?.username || "Sin propietario")}\n` +
      `👥 Miembros: ${numero(grupo.memberCount)}\n` +
      `🔒 Público: ${grupo.publicEntryAllowed ? "Sí" : "No"}\n` +
      `📝 ${limpiar(grupo.description || "Sin descripción").slice(0, 400)}\n\n` +
      `🔗 https://www.roblox.com/communities/${grupo.id}\n` +
      `╰━━━━━━━━━━━━━━━━━━━━╯`;
    await sock.sendMessage(chat, { text: texto });
    return true;
  }

  if (cmd === "robloxjuego") {
    if (!/^\d+$/.test(entrada)) {
      await sock.sendMessage(chat, { text: "Uso: .robloxjuego ID_UNIVERSE\nEnvía el ID de universo del juego." });
      return true;
    }
    const data = await pedirJSON(`${API.games}/v1/games?universeIds=${entrada}`);
    const juego = data.data?.[0];
    if (!juego) {
      await sock.sendMessage(chat, { text: "❌ No encontré un juego con ese ID de universo." });
      return true;
    }
    const texto =
      `╭━━━〔 🕹️ JUEGO ROBLOX 〕━━━╮\n\n` +
      `🎮 ${limpiar(juego.name)}\n` +
      `🆔 Universo: ${juego.id}\n` +
      `👥 Jugando ahora: ${numero(juego.playing)}\n` +
      `👁️ Visitas: ${numero(juego.visits)}\n` +
      `👍 Me gusta: ${numero(juego.voteCount ? juego.upVotes : 0)}\n` +
      `📅 Creado: ${juego.created ? new Date(juego.created).toLocaleDateString("es-CO") : "No disponible"}\n\n` +
      `📝 ${limpiar(juego.description || "Sin descripción").slice(0, 450)}\n\n` +
      `🔗 https://www.roblox.com/games/${juego.rootPlaceId}\n` +
      `╰━━━━━━━━━━━━━━━━━━━━╯`;
    await sock.sendMessage(chat, { text: texto });
    return true;
  }

  return false;
}

module.exports = ejecutar;
module.exports.ejecutar = ejecutar;
