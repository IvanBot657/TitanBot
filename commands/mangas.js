const fs = require("fs");
const path = require("path");

const API = "https://graphql.anilist.co";
const DB_DIR = path.join(__dirname, "..", "database");
const DB_FILE = path.join(DB_DIR, "mangas.json");

const comandos = new Set([
  "manga",
  "mangainfo",
  "mangapopular",
  "mangarandom",
  "mangasfavoritos",
  "mangaguardar",
  "mangaquitar"
]);

function cargarDB() {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "{}", "utf8");
    const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (error) {
    console.error("📚 Error leyendo mangas.json:", error.message);
    return {};
  }
}

function guardarDB(db) {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function limpiar(texto = "") {
  return String(texto)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function titulo(manga) {
  return manga?.title?.english ||
    manga?.title?.romaji ||
    manga?.title?.native ||
    "Sin título";
}

async function consultar(query, variables = {}) {
  const respuesta = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "TITANBOT/1.0"
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000)
  });

  if (!respuesta.ok) {
    throw new Error(`AniList respondió HTTP ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  if (datos.errors?.length) {
    throw new Error(datos.errors[0].message || "Error de AniList");
  }
  return datos.data;
}

const CAMPOS = `
  id
  title { romaji english native }
  description(asHtml: false)
  type
  format
  status
  chapters
  volumes
  averageScore
  genres
  siteUrl
  coverImage { large }
  startDate { year month day }
  staff(perPage: 3, sort: RELEVANCE) {
    edges { role node { name { full } } }
  }
`;

function estadoTexto(status) {
  const estados = {
    FINISHED: "Finalizado",
    RELEASING: "Publicándose",
    NOT_YET_RELEASED: "Próximamente",
    CANCELLED: "Cancelado",
    HIATUS: "En pausa"
  };
  return estados[status] || "No especificado";
}

function ficha(m, incluirId = true) {
  const autor = (m.staff?.edges || [])
    .filter(e => /story|art|writer|author/i.test(e.role || ""))
    .map(e => e.node?.name?.full)
    .filter(Boolean)
    .slice(0, 2)
    .join(", ") || "No disponible";

  const descripcion = limpiar(m.description || "Sin descripción disponible.")
    .slice(0, 650);

  return [
    `📚 *${titulo(m)}*`,
    incluirId ? `🆔 ID: ${m.id}` : null,
    m.title?.native ? `🇯🇵 ${m.title.native}` : null,
    `📖 Formato: ${m.format || "No disponible"}`,
    `📌 Estado: ${estadoTexto(m.status)}`,
    `✍️ Autor/equipo: ${autor}`,
    `📚 Capítulos: ${m.chapters ?? "No disponible"}`,
    `📦 Volúmenes: ${m.volumes ?? "No disponible"}`,
    `⭐ Puntuación: ${m.averageScore ? `${m.averageScore}/100` : "Sin puntuación"}`,
    `🏷️ Géneros: ${(m.genres || []).join(", ") || "No disponibles"}`,
    "",
    `📝 ${descripcion}`,
    m.siteUrl ? `\n🔗 ${m.siteUrl}` : null
  ].filter(Boolean).join("\n");
}

async function enviarFicha(sock, chat, m, msg) {
  const texto = ficha(m);
  const imagen = m.coverImage?.large;
  if (imagen) {
    try {
      await sock.sendMessage(chat, {
        image: { url: imagen },
        caption: texto
      }, { quoted: msg });
      return;
    } catch (error) {
      console.log("📚 No se pudo enviar portada; se envía texto:", error.message);
    }
  }
  await sock.sendMessage(chat, { text: texto }, { quoted: msg });
}

async function buscarManga(termino, cantidad = 5) {
  const query = `
    query ($search: String, $perPage: Int) {
      Page(perPage: $perPage) {
        media(search: $search, type: MANGA, sort: SEARCH_MATCH) {
          ${CAMPOS}
        }
      }
    }
  `;
  const data = await consultar(query, { search: termino, perPage: cantidad });
  return data.Page.media || [];
}

async function obtenerPorId(id) {
  const query = `query ($id: Int) { Media(id: $id, type: MANGA) { ${CAMPOS} } }`;
  const data = await consultar(query, { id: Number(id) });
  return data.Media;
}

async function ejecutar(sock, chat, comando, args, idUsuario, msg) {
  const consulta = args.join(" ").trim();

  try {
    if (comando === "manga") {
      if (!consulta) {
        await sock.sendMessage(chat, {
          text: "📚 *BUSCADOR DE MANGAS*\n\nUso: .manga nombre\nEjemplo: .manga One Piece\n\nOtros: .mangapopular | .mangarandom | .mangainfo ID"
        }, { quoted: msg });
        return true;
      }

      const resultados = await buscarManga(consulta, 5);
      if (!resultados.length) {
        await sock.sendMessage(chat, { text: `😕 No encontré mangas para: ${consulta}` }, { quoted: msg });
        return true;
      }

      const lista = resultados.map((m, i) =>
        `${i + 1}. *${titulo(m)}*\n🆔 ID: ${m.id} · ${m.format || "Formato no disponible"} · ${estadoTexto(m.status)}`
      ).join("\n\n");

      await sock.sendMessage(chat, {
        text: `📚 *RESULTADOS DE MANGA*\n\n${lista}\n\nUsa *.mangainfo ID* para ver la ficha completa o *.mangaguardar ID* para guardarlo en favoritos.`
      }, { quoted: msg });
      return true;
    }

    if (comando === "mangainfo") {
      if (!consulta) {
        await sock.sendMessage(chat, { text: "Uso: .mangainfo ID\nEjemplo: .mangainfo 30013" }, { quoted: msg });
        return true;
      }
      let manga;
      if (/^\d+$/.test(consulta)) {
        manga = await obtenerPorId(consulta);
      } else {
        const encontrados = await buscarManga(consulta, 1);
        manga = encontrados[0];
      }
      if (!manga) {
        await sock.sendMessage(chat, { text: "😕 No encontré ese manga." }, { quoted: msg });
        return true;
      }
      await enviarFicha(sock, chat, manga, msg);
      return true;
    }

    if (comando === "mangapopular" || comando === "mangarandom") {
      const pagina = comando === "mangarandom"
        ? 1 + Math.floor(Math.random() * 15)
        : 1;
      const query = `
        query ($page: Int) {
          Page(page: $page, perPage: 10) {
            media(type: MANGA, sort: POPULARITY_DESC) {
              ${CAMPOS}
            }
          }
        }
      `;
      const data = await consultar(query, { page: pagina });
      const mangas = data.Page.media || [];
      if (!mangas.length) {
        await sock.sendMessage(chat, { text: "No encontré mangas en este momento." }, { quoted: msg });
        return true;
      }
      if (comando === "mangarandom") {
        await enviarFicha(sock, chat, mangas[Math.floor(Math.random() * mangas.length)], msg);
      } else {
        const lista = mangas.slice(0, 10).map((m, i) =>
          `${i + 1}. *${titulo(m)}*\n🆔 ${m.id} · ${m.format || "Manga"}`
        ).join("\n\n");
        await sock.sendMessage(chat, {
          text: `🔥 *MANGAS POPULARES EN ANILIST*\n\n${lista}\n\nUsa .mangainfo ID para ver detalles.`
        }, { quoted: msg });
      }
      return true;
    }

    if (comando === "mangaguardar") {
      if (!/^\d+$/.test(consulta)) {
        await sock.sendMessage(chat, { text: "Uso: .mangaguardar ID\nPrimero busca con .manga y copia el ID." }, { quoted: msg });
        return true;
      }
      const manga = await obtenerPorId(consulta);
      if (!manga) {
        await sock.sendMessage(chat, { text: "No encontré ese manga en AniList." }, { quoted: msg });
        return true;
      }
      const db = cargarDB();
      const usuario = db[idUsuario] || [];
      if (usuario.some(item => Number(item.id) === Number(manga.id))) {
        await sock.sendMessage(chat, { text: "Ese manga ya está en tus favoritos. ❤️" }, { quoted: msg });
        return true;
      }
      usuario.push({
        id: manga.id,
        title: titulo(manga),
        cover: manga.coverImage?.large || "",
        url: manga.siteUrl || ""
      });
      db[idUsuario] = usuario;
      guardarDB(db);
      await sock.sendMessage(chat, {
        text: `❤️ *MANGA GUARDADO*\n\n${titulo(manga)}\n🆔 ${manga.id}\n\nUsa .mangasfavoritos para ver tu colección.`
      }, { quoted: msg });
      return true;
    }

    if (comando === "mangasfavoritos") {
      const db = cargarDB();
      const lista = db[idUsuario] || [];
      if (!lista.length) {
        await sock.sendMessage(chat, { text: "📚 Todavía no tienes mangas favoritos.\nUsa .manga nombre y luego .mangaguardar ID." }, { quoted: msg });
        return true;
      }
      const texto = lista.map((m, i) =>
        `${i + 1}. *${m.title}*\n🆔 ${m.id}${m.url ? `\n🔗 ${m.url}` : ""}`
      ).join("\n\n");
      await sock.sendMessage(chat, { text: `❤️ *TUS MANGAS FAVORITOS*\n\n${texto}` }, { quoted: msg });
      return true;
    }

    if (comando === "mangaquitar") {
      if (!/^\d+$/.test(consulta)) {
        await sock.sendMessage(chat, { text: "Uso: .mangaquitar ID" }, { quoted: msg });
        return true;
      }
      const db = cargarDB();
      const lista = db[idUsuario] || [];
      const nueva = lista.filter(m => Number(m.id) !== Number(consulta));
      if (nueva.length === lista.length) {
        await sock.sendMessage(chat, { text: "Ese manga no está en tus favoritos." }, { quoted: msg });
        return true;
      }
      db[idUsuario] = nueva;
      guardarDB(db);
      await sock.sendMessage(chat, { text: "🗑️ Manga eliminado de tus favoritos." }, { quoted: msg });
      return true;
    }

    return false;
  } catch (error) {
    console.error("📚 Error en módulo de mangas:", error);
    await sock.sendMessage(chat, {
      text: "⚠️ No pude consultar AniList en este momento. Inténtalo de nuevo más tarde."
    }, { quoted: msg });
    return true;
  }
}

ejecutar.comandos = comandos;
module.exports = ejecutar;
