const axios = require("axios");
const { sendText } = require("./_util");

module.exports = async (sock, chat, comando, args) => {
  if (comando !== "meme") return false;

  const busqueda = (args.join(" ").trim() || "memes graciosos").slice(0, 120);
  const urlGoogle = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(busqueda + " meme")}`;

  try {
    const { data: html } = await axios.get(urlGoogle, {
      timeout: 15000,
      responseType: "text",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8"
      }
    });

    // Extrae direcciones de imágenes incluidas en los resultados de Google Imágenes.
    const candidatas = [...html.matchAll(/https?:\\?\/\\?\/[^"'\\\s<>]+?\.(?:jpg|jpeg|png|webp)(?:\?[^"'\\\s<>]*)?/gi)]
      .map(m => m[0].replace(/\\u003d/g, "=").replace(/\\u0026/g, "&").replace(/\\\//g, "/"))
      .filter(url =>
        /^https?:\/\//i.test(url) &&
        !/google\.com\/(images|logos)|gstatic\.com|googleusercontent\.com\/.*logo/i.test(url)
      );

    let imagen = null;
    let origen = null;

    for (const candidata of [...new Set(candidatas)].slice(0, 12)) {
      try {
        const respuesta = await axios.get(candidata, {
          responseType: "arraybuffer",
          timeout: 10000,
          maxContentLength: 8 * 1024 * 1024,
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        const tipo = respuesta.headers["content-type"] || "";
        if (tipo.startsWith("image/") && respuesta.data?.length > 5000) {
          imagen = Buffer.from(respuesta.data);
          origen = candidata;
          break;
        }
      } catch (_) {}
    }

    if (!imagen) {
      await sock.sendMessage(chat, {
        text: `🔎 No pude obtener una imagen de los resultados de Google para: *${busqueda}*.\nInténtalo con otra búsqueda.`
      });
      return true;
    }

    await sock.sendMessage(chat, {
      image: imagen,
      caption: `😂 *MEME ENCONTRADO EN GOOGLE*\n🔎 Búsqueda: ${busqueda}\n🌐 Fuente de imagen: ${origen}`
    });
  } catch (error) {
    await sock.sendMessage(chat, {
      text: "⚠️ No pude consultar Google Imágenes en este momento. Inténtalo más tarde."
    });
  }

  return true;
};
