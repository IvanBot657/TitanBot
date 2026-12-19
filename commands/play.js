// ============================================
// TITANBOT - PLAY CON AUDIUS REST
// Busca canciones, muestra portada y envía audio
// solo cuando la licencia y descarga lo permiten.
// Node.js 18+
// ============================================

const MAX_AUDIO_MB = 25;
const AUDIUS_API = "https://api.audius.co/v1";

function headersAudius() {
  const headers = { accept: "application/json" };
  if (process.env.AUDIUS_API_KEY) headers["x-api-key"] = process.env.AUDIUS_API_KEY;
  if (process.env.AUDIUS_BEARER_TOKEN) headers.Authorization = `Bearer ${process.env.AUDIUS_BEARER_TOKEN}`;
  return headers;
}

function normalizar(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim();
}

function formatoDuracion(segundos) {
  const total = Number(segundos);
  if (!Number.isFinite(total) || total <= 0) return "Desconocida";
  return `${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, "0")}`;
}

function licenciaPermitida(track) {
  if (track.is_downloadable !== true) return false;
  const licencia = normalizar(track.license).replace(/\s+/g, " ");
  return ["cc0", "cc by", "cc by sa", "cc-by", "cc-by-sa"].includes(licencia);
}

function obtenerArtista(track) {
  return track.user?.name || track.artists?.[0]?.name || "Desconocido";
}

function obtenerPortada(track) {
  if (typeof track.artwork === "string") return track.artwork;
  return track.artwork?.["480x480"] || track.artwork?.["150x150"] || track.artwork?.["1000x1000"] || track.cover_art || null;
}

function obtenerEnlace(track) {
  if (track.permalink?.startsWith("http")) return track.permalink;
  if (track.permalink) return `https://audius.co${track.permalink}`;
  return "No disponible";
}

function puntuacion(track, query) {
  const palabras = normalizar(query).split(/\s+/).filter(Boolean);
  if (!palabras.length) return 0;
  const contenido = `${normalizar(track.title)} ${normalizar(obtenerArtista(track))}`;
  return palabras.filter(p => contenido.includes(p)).length / palabras.length;
}

async function buscarTrack(query) {
  const params = new URLSearchParams({ query, limit: "20", sort_method: "relevant" });
  const response = await fetch(`${AUDIUS_API}/tracks/search?${params}`, {
    headers: headersAudius(), signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Audius respondió HTTP ${response.status}`);
  const json = await response.json();
  const tracks = Array.isArray(json.data) ? json.data : [];
  if (!tracks.length) return null;
  tracks.sort((a, b) => puntuacion(b, query) - puntuacion(a, query));
  return tracks[0];
}

function crearCaption(track) {
  const titulo = track.title || "Desconocido";
  const artista = obtenerArtista(track);
  const duracion = formatoDuracion(track.duration);
  const vistas = Number(track.play_count || 0).toLocaleString("es-CO");
  const fecha = track.release_date || track.created_at || "Desconocido";
  const enlace = obtenerEnlace(track);
  return (
    `*𖹭.╭╭ִ╼ׅ࣪ﮩ٨ـﮩ𝗮𝗎𝖽𝗂𝗎𝗌-𝗉꯭𝗅꯭𝖺꯭𝗒ﮩ٨ـﮩׅ╾࣪╮╮.𖹭*\n` +
    `> ♡ *Título:* ${titulo}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Canal › ${artista}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Duración › ${duracion}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Vistas › ${vistas}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ *Publicado:* ${fecha}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Enlace › ${enlace}\n` +
    `*⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ׄۛ۫۫۫۫۫۫ۜ*`
  );
}

async function descargarAudio(track) {
  const response = await fetch(`${AUDIUS_API}/tracks/${encodeURIComponent(track.id)}/download`, {
    headers: headersAudius(), redirect: "follow", signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error(`Error descargando audio: HTTP ${response.status}`);
  const tipo = response.headers.get("content-type") || "";
  if (!tipo.includes("audio") && !tipo.includes("octet-stream")) throw new Error("Audius no devolvió un archivo de audio.");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new Error("El audio llegó vacío.");
  if (buffer.length > MAX_AUDIO_MB * 1024 * 1024) throw new Error(`El audio supera ${MAX_AUDIO_MB} MB.`);
  return buffer;
}

async function play(sock, chat, comando, args, id, msg) {
  try {
    const query = Array.isArray(args) ? args.join(" ").trim() : String(args || "").trim();
    if (!query) {
      await sock.sendMessage(chat, { text: "🎵 *TITANBOT PLAY*\n\nEscribe el nombre de una canción y su artista.\n\nEjemplo: .play nombre artista" }, { quoted: msg });
      return true;
    }

    await sock.sendMessage(chat, { text: `🔎 Buscando en Audius: ${query}...` }, { quoted: msg });
    const track = await buscarTrack(query);
    if (!track) {
      await sock.sendMessage(chat, { text: "❌ No encontré canciones para esa búsqueda." }, { quoted: msg });
      return true;
    }

    const caption = crearCaption(track);
    const portada = obtenerPortada(track);
    if (portada) {
      await sock.sendMessage(chat, { image: { url: portada }, caption }, { quoted: msg });
    } else {
      await sock.sendMessage(chat, { text: caption }, { quoted: msg });
    }

    if (!licenciaPermitida(track)) {
      await sock.sendMessage(chat, { text: "ℹ️ Esta pista no tiene una licencia compatible confirmada para enviar una copia como archivo. Puedes escucharla desde el enlace de Audius." }, { quoted: msg });
      return true;
    }

    const audio = await descargarAudio(track);
    const nombre = String(track.title || "titanbot-audio").replace(/[\\/:*?"<>|\u0000-\u001F]/g, "").slice(0, 80);
    await sock.sendMessage(chat, { audio, mimetype: "audio/mpeg", ptt: false, fileName: `${nombre || "titanbot-audio"}.mp3` }, { quoted: msg });
    return true;
  } catch (error) {
    console.error("[TITANBOT PLAY ERROR]", error);
    await sock.sendMessage(chat, { text: `❌ No pude procesar la canción.\n_${String(error.message || error).slice(0, 250)}_` }, { quoted: msg }).catch(() => {});
    return true;
  }
}

module.exports = play;
