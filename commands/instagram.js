// =====================================================
// 📸 INSTAGRAM DOWNLOADER — TITANBOT
// Comandos: .instagram, .ig, .reel
// Requiere Node.js 18+ (fetch global). No requiere paquetes extra.
// =====================================================

const { execFile } = require("child_process");
const { promisify } = require("util");
const execFileAsync = promisify(execFile);

const URL_API = "https://api.vkrdownloader.com/api/instagram?url=";
const MAX_MEDIA_BYTES = 64 * 1024 * 1024;

function esEnlaceInstagram(url) {
  try {
    const parsed = new URL(url);
    return (
      ["instagram.com", "www.instagram.com", "m.instagram.com"].includes(parsed.hostname) &&
      /^\/(p|reel|reels|tv|share)\//i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function extraerResultado(data) {
  const posibles = [
    data?.data?.[0],
    data?.result?.media?.[0],
    data?.result,
    data?.data,
    data
  ];

  for (const item of posibles) {
    if (!item) continue;
    const url = item.url || item.download || item.download_url || item.video_url;
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) continue;

    const esVideo =
      item.isVideo === true ||
      item.is_video === true ||
      item.type === "video" ||
      /\.mp4(?:$|\?)/i.test(url);

    return {
      url,
      type: esVideo ? "video" : "image",
      username: item.username || item.author || data?.result?.metadata?.author || null,
      caption: item.caption || item.description || null,
      thumbnail: item.thumbnail || null
    };
  }

  return null;
}

async function obtenerMedia(url) {
  // Primero intenta el servicio público de descarga.
  try {
    const response = await fetch(URL_API + encodeURIComponent(url), {
      signal: AbortSignal.timeout(25000),
      headers: { "user-agent": "Mozilla/5.0 TITANBOT/1.0" }
    });
    if (response.ok) {
      const data = await response.json();
      const resultado = extraerResultado(data);
      if (resultado) return resultado;
    }
  } catch (error) {
    console.log("[INSTAGRAM] API principal:", error.message);
  }

  // Alternativa local si el servidor tiene yt-dlp instalado.
  try {
    const { stdout } = await execFileAsync(
      "yt-dlp",
      ["--no-warnings", "--no-playlist", "-g", url],
      { timeout: 30000, maxBuffer: 1024 * 1024 }
    );
    const mediaUrl = stdout.trim().split(/\r?\n/)[0];
    if (/^https?:\/\//i.test(mediaUrl)) {
      return { url: mediaUrl, type: /\.jpe?g|\.png|\.webp/i.test(mediaUrl) ? "image" : "video" };
    }
  } catch (error) {
    console.log("[INSTAGRAM] yt-dlp no disponible o falló:", error.message);
  }

  return null;
}

async function descargarBuffer(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(60000),
    headers: { "user-agent": "Mozilla/5.0 TITANBOT/1.0" }
  });
  if (!response.ok) throw new Error(`El servidor multimedia respondió ${response.status}.`);

  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > MAX_MEDIA_BYTES) {
    throw new Error("El archivo supera el límite de 64 MB.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new Error("El archivo descargado está vacío.");
  if (buffer.length > MAX_MEDIA_BYTES) {
    throw new Error("El archivo supera el límite de 64 MB.");
  }
  return buffer;
}

module.exports = async function instagram(sock, chat, comando, args, id, msg) {
  if (!["instagram", "ig", "reel"].includes(String(comando || "").toLowerCase())) {
    return false;
  }

  const enlace = String(args?.[0] || "").trim();
  if (!enlace) {
    await sock.sendMessage(chat, {
      text:
        "╭━━〔 📸 INSTAGRAM · TITANBOT 〕━━╮\n\n" +
        "Envía un enlace público de Instagram.\n\n" +
        "Ejemplo:\n.instagram https://www.instagram.com/reel/...\n\n" +
        "También puedes usar .ig o .reel.\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯"
    }, { quoted: msg });
    return true;
  }

  if (!esEnlaceInstagram(enlace)) {
    await sock.sendMessage(chat, {
      text: "❌ Ese enlace no parece ser una publicación, reel o video válido de Instagram."
    }, { quoted: msg });
    return true;
  }

  await sock.sendMessage(chat, { text: "⏳ TITANBOT está obteniendo el contenido de Instagram..." }, { quoted: msg });

  try {
    const media = await obtenerMedia(enlace);
    if (!media?.url) {
      await sock.sendMessage(chat, {
        text: "❌ No se pudo obtener el contenido. Puede ser privado, estar eliminado o Instagram puede estar bloqueando la descarga. Prueba con un enlace público."
      }, { quoted: msg });
      return true;
    }

    const buffer = await descargarBuffer(media.url);
    const caption =
      "📸 *INSTAGRAM · TITANBOT*\n\n" +
      (media.username ? `👤 Usuario: ${media.username}\n` : "") +
      (media.caption ? `📝 Descripción: ${String(media.caption).slice(0, 700)}\n` : "") +
      `🔗 Enlace: ${enlace}`;

    if (media.type === "image") {
      await sock.sendMessage(chat, {
        image: buffer,
        caption,
        mimetype: "image/jpeg"
      }, { quoted: msg });
    } else {
      await sock.sendMessage(chat, {
        video: buffer,
        caption,
        mimetype: "video/mp4",
        fileName: "instagram.mp4"
      }, { quoted: msg });
    }
  } catch (error) {
    console.error("[INSTAGRAM TITANBOT]", error);
    await sock.sendMessage(chat, {
      text: `❌ No se pudo enviar el contenido de Instagram.\n\nDetalle: ${String(error.message || error).slice(0, 250)}`
    }, { quoted: msg });
  }

  return true;
};
