// ============================================
// TITANBOT - COLECCION DE VARITAS HARRY POTTER
// Varitas basadas en los datos reales de personajes entregados por HP-API.
// Sin IA. Sistema independiente de Cartas/Duelos/Casar.
// ============================================

const fs = require("fs");
const path = require("path");

const DB_DIR = path.join(__dirname, "..", "database");
const DB_FILE = path.join(DB_DIR, "varitas.json");
const CACHE_FILE = path.join(DB_DIR, "varitas_cache.json");
const API_URL = "https://hp-api.onrender.com/api/characters";
const CACHE_MS = 10 * 60 * 1000;

// Solo se entregan varitas asociadas a personajes que la API devuelve con datos.
// Si la API falla, se permite usar una copia previamente guardada de esa misma API.

let cachePersonajes = null;
let cacheFecha = 0;

function asegurarDB() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ usuarios: {} }, null, 2));
  }
}

function cargarDB() {
  asegurarDB();
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    if (!data.usuarios || typeof data.usuarios !== "object") data.usuarios = {};
    return data;
  } catch (error) {
    console.error("[VARITAS] Error leyendo varitas.json:", error);
    return { usuarios: {} };
  }
}

function guardarDB(data) {
  asegurarDB();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function cargarCachePersonajes() {
  try {
    if (!fs.existsSync(CACHE_FILE)) return null;
    const guardado = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
    if (!Array.isArray(guardado.personajes) || !guardado.personajes.length) return null;
    return guardado.personajes;
  } catch (error) {
    console.error("[VARITAS] No se pudo leer la caché:", error.message);
    return null;
  }
}

function guardarCachePersonajes(personajes) {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    const temporal = `${CACHE_FILE}.tmp`;
    fs.writeFileSync(temporal, JSON.stringify({
      actualizado: new Date().toISOString(),
      personajes
    }, null, 2));
    fs.renameSync(temporal, CACHE_FILE);
  } catch (error) {
    // La caché es una mejora de respaldo; no debe impedir entregar una varita.
    console.error("[VARITAS] No se pudo guardar la caché:", error.message);
  }
}

async function obtenerPersonajes() {
  if (cachePersonajes && Date.now() - cacheFecha < CACHE_MS) {
    return cachePersonajes;
  }

  try {
    const respuesta = await fetch(API_URL, {
      signal: AbortSignal.timeout(20000),
      headers: { "User-Agent": "TITANBOT/2.0" }
    });

    if (!respuesta.ok) {
      throw new Error(`HP-API respondió con estado ${respuesta.status}`);
    }

    const datos = await respuesta.json();
    if (!Array.isArray(datos)) {
      throw new Error("La API devolvió un formato inesperado.");
    }

    const personajes = datos.map((p) => {
      const wand = p.wand && typeof p.wand === "object" ? p.wand : {};
      return {
        id: String(p.id || normalizar(p.name || "personaje").replace(/\s+/g, "-")),
        nombre: p.name || p.nombre || "",
        madera: wand.wood || p.wand_wood || p.wandWood || "",
        nucleo: wand.core || p.wand_core || p.wandCore || "",
        longitud: wand.length ?? p.wand_length_inches ?? p.wandLength ?? null,
        imagen: p.image || p.image_url || null
      };
    }).filter((p) => p.nombre && p.madera && p.nucleo);

    if (!personajes.length) {
      throw new Error("La API respondió, pero no entregó personajes con madera y núcleo de varita.");
    }

    cachePersonajes = personajes;
    cacheFecha = Date.now();
    guardarCachePersonajes(personajes);
    return personajes;
  } catch (error) {
    const respaldo = cachePersonajes || cargarCachePersonajes();
    if (respaldo && respaldo.length) {
      cachePersonajes = respaldo;
      cacheFecha = Date.now();
      console.warn(`[VARITAS] HP-API no disponible (${error.message}). Usando ${respaldo.length} registros guardados de la API.`);
      return respaldo;
    }

    throw new Error(`No fue posible consultar HP-API (${error.message}). No hay datos de API guardados; inténtalo más tarde.`);
  }
}

// Evita entregar dos veces la varita del mismo personaje al mismo coleccionista.
function elegirVaritaDisponible(usuario, personajes) {
  const obtenidas = new Set(
    usuario.varitas
      .filter((v) => String(v.id || "").startsWith("hp-api-"))
      .map((v) => String(v.id))
  );
  const disponibles = personajes.filter((p) => !obtenidas.has(`hp-api-${p.id}`));
  if (!disponibles.length) return null;

  const elegido = disponibles[Math.floor(Math.random() * disponibles.length)];
  return {
    id: `hp-api-${elegido.id}`,
    nombre: `Varita de ${elegido.nombre}`,
    personaje: elegido.nombre,
    madera: elegido.madera,
    nucleo: elegido.nucleo,
    longitud: elegido.longitud,
    imagen: elegido.imagen,
    fuente: "HP-API"
  };
}

// Estas probabilidades son propias de TITANBOT; no son rarezas oficiales.
function obtenerRareza() {
  const n = Math.random() * 100;
  if (n < 1) return "Mítica";
  if (n < 7) return "Legendaria";
  if (n < 20) return "Épica";
  if (n < 45) return "Rara";
  return "Común";
}

const ICONOS = {
  "Mítica": "🌌",
  "Legendaria": "👑",
  "Épica": "💜",
  "Rara": "💎",
  "Común": "🪄"
};

function obtenerUsuario(db, id) {
  if (!db.usuarios[id]) db.usuarios[id] = { varitas: [] };
  if (!Array.isArray(db.usuarios[id].varitas)) db.usuarios[id].varitas = [];
  return db.usuarios[id];
}

const VALORES_RAREZA = {
  "Común": 500,
  "Rara": 1500,
  "Épica": 3500,
  "Legendaria": 7500,
  "Mítica": 15000
};

function textoVarita(v, numero) {
  const icono = ICONOS[v.rareza] || "🪄";
  const valor = VALORES_RAREZA[v.rareza] || VALORES_RAREZA["Común"];
  const nombre = v.nombre || "Varita desconocida";
  return (
    `🎄╔══════════════════════╗🎄\n` +
    `❄️       *TITANBOT MÁGICO*       ❄️\n` +
    `╠══════════════════════╣\n` +
    `║ ${icono} *${nombre}*\n` +
    `║ ├ Madera: ${v.madera}\n` +
    `║ ├ Núcleo: ${v.nucleo}\n` +
    `║ ├ Longitud: ${v.longitud != null && v.longitud !== "" ? `${v.longitud} pulgadas` : "No registrada"}\n` +
    (v.personaje ? `║ ├ Personaje: ${v.personaje}\n` : "") +
    `║ ├ Rareza: *${v.rareza || "Sin clasificar"}*\n` +
    `║ └ Valor: *${valor.toLocaleString("es-CO")} TitanCoins*\n` +
    `╚══════════════════════╝🎄`
  );
}

async function varitas(sock, chat, comando, args, id, msg) {
  const permitidos = varitas.comandos;
  if (!permitidos.has(comando)) return false;

  try {
    if (comando === "varita") {
      const db = cargarDB();
      const usuario = obtenerUsuario(db, id);
      const personajes = await obtenerPersonajes();
      const personaje = elegirVaritaDisponible(usuario, personajes);

      if (!personaje) {
        await sock.sendMessage(chat, {
          text: "🪄 *¡YA TIENES TODAS LAS VARITAS DISPONIBLES!*\n\nYa coleccionaste las varitas de todos los personajes que la API entrega con madera y núcleo registrados."
        }, { quoted: msg });
        return true;
      }

      const nueva = {
        ...personaje,
        rareza: obtenerRareza(),
        fecha: new Date().toISOString()
      };

      usuario.varitas.push(nueva);
      guardarDB(db);

      const caption =
        `🎅❄️ *¡NUEVA VARITA OBTENIDA!* ❄️🎁\n\n` +
        `${textoVarita(nueva)}\n\n` +
        `📚 Colección: *${usuario.varitas.length} varita(s)*\n` +
        `📡 Datos: *HP-API*\n` +
        `🎄⚡ *TITANBOT* ⚡🎄`;

      if (nueva.imagen && /^https?:\/\//i.test(nueva.imagen)) {
        try {
          await sock.sendMessage(chat, {
            image: { url: nueva.imagen },
            caption
          }, { quoted: msg });
        } catch (imageError) {
          await sock.sendMessage(chat, { text: caption }, { quoted: msg });
        }
      } else {
        await sock.sendMessage(chat, { text: caption }, { quoted: msg });
      }
      return true;
    }

    if (comando === "misvaritas") {
      const db = cargarDB();
      const usuario = obtenerUsuario(db, id);
      const lista = usuario.varitas;
      if (!lista.length) {
        await sock.sendMessage(chat, {
          text: "🪄 Todavía no tienes varitas.\n\nUsa *.varita* para conseguir tu primera varita."
        }, { quoted: msg });
        return true;
      }

      const porPagina = 10;
      const totalPaginas = Math.ceil(lista.length / porPagina);
      const paginaSolicitada = Number.parseInt(args[0], 10);
      const pagina = Number.isFinite(paginaSolicitada)
        ? Math.min(Math.max(paginaSolicitada, 1), totalPaginas)
        : 1;
      const inicio = (pagina - 1) * porPagina;
      const visibles = lista.slice(inicio, inicio + porPagina);

      const cuerpo = visibles
        .map((v, i) => textoVarita(v, inicio + i + 1))
        .join("\n\n");

      await sock.sendMessage(chat, {
        text:
          `🪄 *COLECCIÓN DE VARITAS*\n` +
          `👤 Coleccionista: ${id.split("@")[0]}\n` +
          `📦 Total: ${lista.length}\n\n` +
          `${cuerpo}\n\n` +
          `📄 Página ${pagina}/${totalPaginas}\n` +
          `Usa *.misvaritas 2* para cambiar de página.`
      }, { quoted: msg });
      return true;
    }

    if (comando === "varitainfo") {
      const busqueda = normalizar(args.join(" "));
      if (!busqueda) {
        await sock.sendMessage(chat, {
          text: "Indica el nombre de tu varita. Ejemplo: *.varitainfo Varita #000001*"
        }, { quoted: msg });
        return true;
      }

      const db = cargarDB();
      const usuario = obtenerUsuario(db, id);
      const encontrada = usuario.varitas.find((v) =>
        normalizar(v.nombre).includes(busqueda)
      );

      if (!encontrada) {
        await sock.sendMessage(chat, {
          text: "❌ No tienes una varita con ese nombre en tu colección."
        }, { quoted: msg });
        return true;
      }

      const caption = `🔎 *DETALLES DE TU VARITA*\n\n${textoVarita(encontrada)}\n\n⚡ TITANBOT`;
      if (encontrada.imagen && /^https?:\/\//i.test(encontrada.imagen)) {
        try {
          await sock.sendMessage(chat, {
            image: { url: encontrada.imagen },
            caption
          }, { quoted: msg });
        } catch (e) {
          await sock.sendMessage(chat, { text: caption }, { quoted: msg });
        }
      } else {
        await sock.sendMessage(chat, { text: caption }, { quoted: msg });
      }
      return true;
    }

    if (comando === "topvaritas") {
      const db = cargarDB();
      const ranking = Object.entries(db.usuarios)
        .map(([usuarioId, datos]) => ({
          id: usuarioId,
          total: Array.isArray(datos.varitas) ? datos.varitas.length : 0
        }))
        .filter((u) => u.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 10);

      if (!ranking.length) {
        await sock.sendMessage(chat, {
          text: "🏆 Todavía no hay coleccionistas en el ranking."
        }, { quoted: msg });
        return true;
      }

      const medallas = ["🥇", "🥈", "🥉"];
      const lineas = ranking.map((u, i) =>
        `${medallas[i] || `${i + 1}.`} @${u.id.split("@")[0]} — *${u.total}* varita(s)`
      );

      await sock.sendMessage(chat, {
        text: `🏆 *RANKING DE COLECCIONISTAS*\n\n${lineas.join("\n")}\n\n⚡ TITANBOT`,
        mentions: ranking.map((u) => u.id)
      }, { quoted: msg });
      return true;
    }

    return false;
  } catch (error) {
    console.error("[VARITAS] Error:", error);
    await sock.sendMessage(chat, {
      text:
        "❌ No pude completar el comando de varitas.\n" +
        "La API está temporalmente fuera de servicio y no hay datos guardados suficientes para continuar. Inténtalo más tarde."
    }, { quoted: msg });
    return true;
  }
}

varitas.comandos = new Set([
  "varita",
  "misvaritas",
  "varitainfo",
  "topvaritas"
]);

module.exports = varitas;
