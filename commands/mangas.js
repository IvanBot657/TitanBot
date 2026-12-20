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
  "mangaquitar",
  "mangaspdf",
  "mangapdf"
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

// Control global de consultas para evitar superar el límite de AniList.
const CACHE_ANIList = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;
const INTERVALO_MINIMO_MS = 2200;
let ultimaConsultaAniList = 0;
let bloqueoAniListHasta = 0;
let colaAniList = Promise.resolve();

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, Math.max(0, ms)));
}

function tiempoRetryAfter(respuesta) {
  const valor = respuesta.headers?.get?.("retry-after");
  if (!valor) return 0;

  const segundos = Number(valor);
  if (Number.isFinite(segundos) && segundos > 0) return segundos * 1000;

  const fecha = Date.parse(valor);
  return Number.isFinite(fecha) ? Math.max(0, fecha - Date.now()) : 0;
}

async function consultar(query, variables = {}) {
  const claveCache = JSON.stringify({ query, variables });
  const cacheado = CACHE_ANIList.get(claveCache);

  if (cacheado && cacheado.expira > Date.now()) {
    return cacheado.data;
  }
  if (cacheado) CACHE_ANIList.delete(claveCache);

  const tarea = colaAniList.then(async () => {
    // Otra ejecución pudo llenar la caché mientras esta consulta esperaba.
    const disponible = CACHE_ANIList.get(claveCache);
    if (disponible && disponible.expira > Date.now()) return disponible.data;

    let ultimoError;

    for (let intento = 0; intento < 3; intento++) {
      const esperaGlobal = Math.max(
        bloqueoAniListHasta - Date.now(),
        ultimaConsultaAniList + INTERVALO_MINIMO_MS - Date.now()
      );
      if (esperaGlobal > 0) await esperar(esperaGlobal);

      ultimaConsultaAniList = Date.now();

      try {
        const respuesta = await fetch(API, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "TITANBOT/1.0"
          },
          body: JSON.stringify({ query, variables }),
          signal: AbortSignal.timeout(20000)
        });

        if (respuesta.status === 429) {
          const esperaServidor = tiempoRetryAfter(respuesta);
          const esperaReintento = esperaServidor || (15000 * (2 ** intento));
          bloqueoAniListHasta = Date.now() + esperaReintento;
          ultimoError = new Error("AniList está limitando las consultas (HTTP 429).");
          console.warn(`📚 AniList HTTP 429. Reintento ${intento + 1}/3 en ${Math.ceil(esperaReintento / 1000)} segundos.`);

          if (intento < 2) continue;
          throw ultimoError;
        }

        if (!respuesta.ok) {
          throw new Error(`AniList respondió HTTP ${respuesta.status}`);
        }

        const datos = await respuesta.json();
        if (datos.errors?.length) {
          throw new Error(datos.errors[0].message || "Error de AniList");
        }

        const resultado = datos.data;
        CACHE_ANIList.set(claveCache, {
          data: resultado,
          expira: Date.now() + CACHE_TTL_MS
        });

        // Mantener la caché acotada para no consumir memoria indefinidamente.
        if (CACHE_ANIList.size > 150) {
          const primeraClave = CACHE_ANIList.keys().next().value;
          CACHE_ANIList.delete(primeraClave);
        }

        return resultado;
      } catch (error) {
        ultimoError = error;
        if (intento >= 2 || /HTTP 429/.test(error.message)) throw error;
        if (/AbortError|TimeoutError|fetch failed|network/i.test(error.message)) {
          await esperar(2000 * (intento + 1));
          continue;
        }
        throw error;
      }
    }

    throw ultimoError || new Error("No fue posible consultar AniList.");
  });

  // La cola continúa funcionando aunque una consulta individual falle.
  colaAniList = tarea.catch(() => {});
  return tarea;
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

    // Capítulos PDF guardados localmente en la carpeta /mangas del proyecto.
    if (comando === "mangaspdf") {
      const carpetaMangas = path.join(__dirname, "..", "mangas");
      if (!fs.existsSync(carpetaMangas)) {
        await sock.sendMessage(chat, {
          text: "📂 No existe la carpeta *mangas/*. Créala en la raíz de TITANBOT y coloca allí los capítulos en PDF."
        }, { quoted: msg });
        return true;
      }

      const archivos = fs.readdirSync(carpetaMangas, { withFileTypes: true })
        .filter(item => item.isFile() && item.name.toLowerCase().endsWith(".pdf"))
        .map(item => item.name)
        .sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base", numeric: true }));

      if (!archivos.length) {
        await sock.sendMessage(chat, {
          text: "📚 Todavía no hay capítulos PDF. Coloca los archivos .pdf dentro de la carpeta *mangas/*."
        }, { quoted: msg });
        return true;
      }

      const lista = archivos.map((nombre, i) => `${i + 1}. ${nombre.replace(/\.pdf$/i, "")}`).join("\n");
      await sock.sendMessage(chat, {
        text: `📚 *CAPÍTULOS DISPONIBLES*\n\n${lista}\n\nPara recibir uno, escribe:\n*.mangapdf nombre del capítulo*`
      }, { quoted: msg });
      return true;
    }

    if (comando === "mangapdf") {
      if (!consulta) {
        await sock.sendMessage(chat, {
          text: "📄 *ENVIAR CAPÍTULO PDF*\n\nUso: .mangapdf nombre\nEjemplo: .mangapdf One Piece 01\n\nConsulta .mangaspdf para ver los archivos disponibles."
        }, { quoted: msg });
        return true;
      }

      const carpetaMangas = path.join(__dirname, "..", "mangas");
      if (!fs.existsSync(carpetaMangas)) {
        await sock.sendMessage(chat, { text: "📂 No encuentro la carpeta *mangas/* en la raíz de TITANBOT." }, { quoted: msg });
        return true;
      }

      const normalizarNombre = valor => String(valor)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\.pdf$/i, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

      const objetivo = normalizarNombre(consulta);
      const archivos = fs.readdirSync(carpetaMangas, { withFileTypes: true })
        .filter(item => item.isFile() && item.name.toLowerCase().endsWith(".pdf"))
        .map(item => item.name);
      const coincidencias = archivos.filter(nombre => {
        const nombreNormalizado = normalizarNombre(nombre);
        return nombreNormalizado === objetivo || nombreNormalizado.includes(objetivo);
      });

      if (!coincidencias.length) {
        await sock.sendMessage(chat, {
          text: `😕 No encontré un PDF que coincida con *${consulta}*.\nUsa .mangaspdf para ver los capítulos disponibles.`
        }, { quoted: msg });
        return true;
      }

      if (coincidencias.length > 1) {
        const lista = coincidencias.slice(0, 15).map((nombre, i) => `${i + 1}. ${nombre.replace(/\.pdf$/i, "")}`).join("\n");
        await sock.sendMessage(chat, {
          text: `🔎 Encontré varios archivos. Escribe el nombre más completo:\n\n${lista}`
        }, { quoted: msg });
        return true;
      }

      const nombreArchivo = coincidencias[0];
      const rutaArchivo = path.join(carpetaMangas, nombreArchivo);
      const contenido = fs.readFileSync(rutaArchivo);
      await sock.sendMessage(chat, {
        document: contenido,
        mimetype: "application/pdf",
        fileName: nombreArchivo,
        caption: `📚 *CAPÍTULO DE MANGA*\n${nombreArchivo.replace(/\.pdf$/i, "")}`
      }, { quoted: msg });
      return true;
    }

    return false;
  } catch (error) {
    console.error("📚 Error en módulo de mangas:", error);

    const limitado = /429|limitando las consultas/i.test(error.message || "");
    const textoError = limitado
      ? "⏳ AniList está recibiendo demasiadas consultas en este momento. TITANBOT esperó y volvió a intentarlo, pero el servicio sigue limitando las solicitudes. Espera un minuto y vuelve a intentarlo."
      : "⚠️ No pude consultar AniList en este momento. Inténtalo de nuevo más tarde.";

    await sock.sendMessage(chat, { text: textoError }, { quoted: msg });
    return true;
  }
}

ejecutar.comandos = comandos;
module.exports = ejecutar;
