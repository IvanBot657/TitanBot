// ============================================
// TITANBOT - PLAY CON EVOGB / DEEZER
// Busca canciones en Deezer y envía el audio MP3.
// Requiere las variables EVOGB_URL y EVOGB_KEY.
// Node.js 18+
// ============================================

const MAX_AUDIO_MB = 25;

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .trim();
}

function formatoDuracion(valor) {
  if (typeof valor === "string" && /^\d+:\d{2}$/.test(valor)) return valor;

  const total = Number(valor);
  if (!Number.isFinite(total) || total <= 0) return "Desconocida";

  return `${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, "0")}`;
}

function obtenerConfiguracion() {
  const base = (process.env.EVOGB_URL || "https://api.evogb.org").replace(/\/+$/, "");
  const key = process.env.EVOGB_KEY;

  if (!key) {
    throw new Error("Falta configurar EVOGB_KEY en las variables de entorno.");
  }

  return { base, key };
}

async function buscarTrack(query) {
  const { base, key } = obtenerConfiguracion();
  const url = new URL(`${base}/search/deezer`);
  url.searchParams.set("key", key);
  url.searchParams.set("query", query);
  url.searchParams.set("limit", "10");

  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(25000)
  });

  if (!response.ok) {
    throw new Error(`EvoGB Search respondió HTTP ${response.status}.`);
  }

  const json = await response.json();

  if (json.status !== true || Number(json.code) !== 200) {
    throw new Error(json.message || "EvoGB no pudo buscar la canción.");
  }

  const tracks = Array.isArray(json.data) ? json.data : [];
  if (!tracks.length) return null;

  // Deezer Search devuelve title, artist, album, duration, preview, url e id.
  const palabras = normalizar(query).split(/\s+/).filter(Boolean);

  tracks.sort((a, b) => {
    const textoA = normalizar(`${a.title || ""} ${a.artist || ""}`);
    const textoB = normalizar(`${b.title || ""} ${b.artist || ""}`);
    const scoreA = palabras.filter(p => textoA.includes(p)).length;
    const scoreB = palabras.filter(p => textoB.includes(p)).length;
    return scoreB - scoreA;
  });

  return tracks[0];
}

function crearCaption(track) {
  const titulo = track.title || "Desconocido";
  const artista = track.artist || "Desconocido";
  const album = track.album || "Desconocido";
  const duracion = formatoDuracion(track.duration);
  const enlace = track.url || (track.id ? `https://www.deezer.com/track/${track.id}` : "No disponible");

  return (
    `*𖹭.╭╭ִ╼ׅ࣪ﮩ٨ـﮩ𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧-𝗣𝗟𝗔𝗬ﮩ٨ـﮩׅ╾࣪╮╮.𖹭*\n` +
    `> ♡ *Título:* ${titulo}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Artista › ${artista}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Álbum › ${album}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Duración › ${duracion}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Enlace › ${enlace}\n` +
    `*⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ*`
  );
}

async function descargarAudio(track) {
  if (!track.id && !track.url) {
    throw new Error("Deezer no devolvió el identificador ni el enlace de la canción.");
  }

  const { base, key } = obtenerConfiguracion();
  const trackUrl = track.url || `https://www.deezer.com/track/${track.id}`;

  const endpoint = new URL(`${base}/dl/deezer`);
  endpoint.searchParams.set("key", key);
  endpoint.searchParams.set("url", trackUrl);

  const response = await fetch(endpoint, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(60000)
  });

  if (!response.ok) {
    throw new Error(`EvoGB Downloader respondió HTTP ${response.status}.`);
  }

  const json = await response.json();

  if (json.status !== true || Number(json.code) !== 200 || !json.data?.dl) {
    throw new Error(json.message || "EvoGB no devolvió el enlace de descarga.");
  }

  const audioResponse = await fetch(json.data.dl, {
    redirect: "follow",
    signal: AbortSignal.timeout(90000)
  });

  if (!audioResponse.ok) {
    throw new Error(`No se pudo obtener el archivo de audio: HTTP ${audioResponse.status}.`);
  }

  const tipo = audioResponse.headers.get("content-type") || "";
  if (
    tipo.includes("text/html") ||
    tipo.includes("application/json")
  ) {
    throw new Error("El enlace de EvoGB no devolvió un archivo de audio.");
  }

  const buffer = Buffer.from(await audioResponse.arrayBuffer());

  if (!buffer.length) throw new Error("El audio llegó vacío.");
  if (buffer.length > MAX_AUDIO_MB * 1024 * 1024) {
    throw new Error(`El audio supera ${MAX_AUDIO_MB} MB.`);
  }

  return buffer;
}

async function play(sock, chat, comando, args, id, msg) {
  try {
    const query = Array.isArray(args) ? args.join(" ").trim() : String(args || "").trim();

    if (!query) {
      await sock.sendMessage(chat, {
        text: "🎵 *TITANBOT PLAY*\n\nEscribe el nombre de una canción y su artista.\n\nEjemplo: .play Shakira - Dai Dai"
      }, { quoted: msg });
      return true;
    }

    await sock.sendMessage(chat, {
      text: `🔎 Buscando en Deezer: ${query}...`
    }, { quoted: msg });

    const track = await buscarTrack(query);

    if (!track) {
      await sock.sendMessage(chat, {
        text: "❌ No encontré canciones para esa búsqueda."
      }, { quoted: msg });
      return true;
    }

    const caption = crearCaption(track);
    const portada = track.image || track.cover || track.album_image || null;

    if (portada && /^https?:\/\//i.test(portada)) {
      await sock.sendMessage(chat, {
        image: { url: portada },
        caption
      }, { quoted: msg });
    } else {
      await sock.sendMessage(chat, { text: caption }, { quoted: msg });
    }

    const audio = await descargarAudio(track);
    const nombre = String(track.title || "titanbot-audio")
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "")
      .slice(0, 80);

    await sock.sendMessage(chat, {
      audio,
      mimetype: "audio/mpeg",
      ptt: false,
      fileName: `${nombre || "titanbot-audio"}.mp3`
    }, { quoted: msg });

    return true;
  } catch (error) {
    console.error("[TITANBOT PLAY EVOGB ERROR]", error);

    await sock.sendMessage(chat, {
      text: `❌ No pude procesar la canción.\n_${String(error.message || error).slice(0, 250)}_`
    }, { quoted: msg }).catch(() => {});

    return true;
  }
}

module.exports = play;
