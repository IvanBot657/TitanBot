require("dotenv").config();

const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
  normalizeMessageContent
} = require("@whiskeysockets/baileys");

const P = require("pino");
const http = require("http");
const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");

const config = require("./config");


// =====================================================
// REACCIONES AUTOMÁTICAS POR COMANDO
// Cada comando obtiene una reacción estable. Los comandos
// nuevos también reciben una reacción automáticamente.
// =====================================================
const REACCIONES_COMANDOS = {
  menu: "📜", menú: "📜", ayuda: "🆘", help: "🆘",
  ping: "🏓", info: "ℹ️", infobot: "🤖", bot: "🤖", antivirus: "🛡️",
  runtime: "⏱️", version: "🏷️", owner: "👑",
  play: "🎵", noche: "🌙", pelicula: "🎬", películas: "🎬", peliculas: "🎬", coraline: "🖤",
  casar: "💍", aceptar: "💞", rechazar: "💔", divorcio: "💔", matrimonio: "💍", pareja: "❤️",
  duelo: "⚔️", aceptarduelo: "🤝", rechazarduelo: "🛡️", atacar: "🗡️", defender: "🛡️", habilidad: "✨", curar: "🩹",
  isla: "🏝️", explorar: "🧭", construir: "🏗️", mascota: "🐾", adoptar: "🐶",
  cartas: "🃏", carta: "🎴", coleccion: "📚", favorito: "⭐", intercambio: "🔄",
  gacha: "🎰", buscarwaifu: "💖", claim: "🎁", harem: "💗",
  anime: "🌸", manga: "📖", mangas: "📚", libro: "📕", hechizo: "🪄", ritual: "🔮",
  pokemon: "⚡", pokedex: "📗", onepiece: "🏴‍☠️", criatura: "🐉", magicka: "🌑",
  sticker: "✨", stickertexto: "📝", toimg: "🖼️", take: "🏷️",
  clanes: "🏰", clan: "🏰", batallas: "⚔️", combate: "🥊", guerra: "🔥",
  economia: "💰", balance: "💵", saldo: "💳", trabajar: "🧰", daily: "🎁", semanal: "📆",
  ruleta: "🎡", azar: "🎲", moneda: "🪙", adivina: "🧩", adivinanumero: "🔢", piedrapapeltijera: "✊",
  ranking: "🏆", rankingpremium: "💎", nivel: "📈", xp: "✨", racha: "🔥", titulos: "🎖️",
  grupo: "👥", creagrupo: "➕", link: "🔗", admins: "🛡️", bienvenida: "👋", despedida: "🚪",
  reglas: "📋", encuesta: "📊", evento: "🎉", eventos: "🎉",
  ajustes: "⚙️", config: "⚙️", reportar: "🚨", soporte: "🆘",
  tiktokstalk: "📱", terminos: "⚖️", terms: "⚖️", licencia: "⚖️",
  roblox: "🎮", robloxavatar: "🖼️", robloxid: "🆔", robloxamigos: "👥",
  robloxjuegos: "⭐", robloxgrupo: "🏰", robloxjuego: "🕹️", crperfil: "👤", crcopas: "🏆",
  crcartas: "🃏", crmazo: "🎴", crbatallas: "⚔️", crclan: "🏰", crmiembros: "👥", crestadisticas: "📊", crranking: "🌍", crcomparar: "🥊", buscar: "🔎", google: "🌐", clima: "🌤️", traducir: "🌍",
  boss: "👹", bossestado: "👁️", bossfin: "🛑", vidapropia: "🧠", ia: "🤖"
};

const REACCIONES_FALLBACK = [
  "✨", "🎯", "🌟", "💫", "🔹", "🎮", "🪄", "🧩", "📌", "⚡",
  "🌈", "🦋", "🔥", "💠", "🎊", "🌀", "🌻", "💎", "🛸", "🎀"
];

function obtenerReaccionComando(nombreComando) {
  const nombre = String(nombreComando || "").toLowerCase();
  if (REACCIONES_COMANDOS[nombre]) return REACCIONES_COMANDOS[nombre];

  // Reacción temática para comandos que incluyan palabras conocidas.
  const reglas = [
    [/duel|atac|defend|combate|batalla|guerra/, "⚔️"],
    [/cas|matrimonio|pareja|amor|boda/, "💍"],
    [/isla|explor|barco|viaje/, "🏝️"],
    [/mascot|animal|adopt|aliment/, "🐾"],
    [/carta|coleccion|personaje|waifu|gacha/, "🎴"],
    [/anime|manga|otaku/, "🌸"],
    [/musica|musical|audio|cancion|play|song/, "🎵"],
    [/video|pelicul|cine|coraline/, "🎬"],
    [/dinero|moneda|saldo|banco|compr|venta|econom|trabaj/, "💰"],
    [/grupo|clan|admin|bienvenida|despedida|regla/, "👥"],
    [/nivel|xp|racha|ranking|titulo|temporada/, "🏆"],
    [/sticker|imagen|foto|meme/, "🖼️"],
    [/magia|hechizo|ritual|varita|magick/, "🪄"],
    [/boss|jefe|criatura|dragon|pokemon/, "🐉"],
    [/config|ajuste|activar|desactivar/, "⚙️"],
    [/buscar|consulta|info|wiki|google|traduc/, "🔎"]
  ];
  for (const [patron, emoji] of reglas) {
    if (patron.test(nombre)) return emoji;
  }

  // Fallback determinista: también cubre automáticamente futuros comandos.
  let hash = 0;
  for (let i = 0; i < nombre.length; i++) {
    hash = (hash * 31 + nombre.charCodeAt(i)) >>> 0;
  }
  return REACCIONES_FALLBACK[hash % REACCIONES_FALLBACK.length];
}

async function reaccionarAlComando(sock, chat, msg, comando) {
  try {
    if (!msg?.key?.id || !msg?.key?.remoteJid) return;
    await sock.sendMessage(chat, {
      react: {
        text: obtenerReaccionComando(comando),
        key: msg.key
      }
    });
  } catch (error) {
    // Un fallo de reacción nunca debe interrumpir la ejecución del comando.
    console.log("⚠️ No se pudo reaccionar al comando:", error?.message || error);
  }
}

const inicio = require("./commands/inicio");
const antivirus = require("./commands/antivirus");
const terminos = require("./commands/terminos");
const roblox = require("./commands/roblox");
const clashroyale = require("./commands/Clash Royale/clashroyale");
const usuario = require("./commands/usuario");
const economia = require("./commands/economia");
const misiones = require("./commands/misiones");
const juegos = require("./commands/juegos");
const ruleta = require("./commands/ruleta");
const roleplay = require("./commands/roleplay");
const batallas = require("./commands/batallas");
const ejercito = require("./commands/ejercito");
const diversion = require("./commands/diversion");
const personalidad = require("./commands/especiales/personalidad");
const casar = require("./commands/casar");
const anime = require("./commands/anime");
const mangas = require("./commands/mangas");
const grupos = require("./commands/grupos");
const eventos = require("./commands/eventos");
const sticker = require("./commands/sticker");
const historia = require("./commands/historia");
const rankingpremium = require("./commands/rankingpremium");
const racha = require("./commands/racha");
const titulos = require("./commands/titulos");
const cartas = require("./commands/cartas");
const varitas = require("./commands/varitas");
const gacha = require("./commands/gacha/gacha");
const nsfw = require("./commands/nsfw/nsfw");
const pokemon = require("./commands/pokemon");
const onepiece = require("./commands/onepiece");
const criatura = require("./commands/criatura");
const herramientas = require("./commands/herramientas");
const ajustes = require("./commands/ajustes");
const owner = require("./commands/owner");
const  mascotaCommand = require ( "./commands/mascota" ) ;
const  isla = require ( "./commands/isla" ) ;
const  duelo = require ( "./commands/duelo" ) ;
const  boss = require ( "./commands/Juegos/boss" ) ;
const ia = require("./commands/ia");
const temporada = require("./commands/temporada");
const play = require("./commands/play");
const tiktokstalk = require("./commands/tiktokstalk");
const adivinaMusical = require("./commands/adivina");
const piedraPapelTijera = require("./commands/piedrapapeltijera");
const adivinaNumero = require("./commands/adivinanumero");
const reto = require("./commands/reto");
const halloween = require("./commands/halloween");
const libro = require("./commands/libro");
const magicka = require("./commands/magicka");
const clanes = require("./commands/clanes");
const vidaPropia = require("./commands/vidaPropia");
const multimedia = require("./multimedia");
const administracion = require("./commands/administracion");
const bienvenida = require("./commands/bienvenida");
const especiales = require("./commands/especiales");

const PORT = process.env.PORT || 10000;

let  qrActual = null ;
let codigoVinculacion = null;
let  sockActual = null ;
let  generandoCodigo = false ;
let  authStateActual = null ;
let  conexionActual = "close" ;
let  socketListoParaVincular = false ;

// Mensajes recientes necesarios para que Baileys pueda descifrar/agrupar
// las respuestas de las encuestas del sistema de EVENTOS.
const  messageStore = new  Map ( ) ;
const  MAX_STORED_MESSAGES = 5000 ;

function guardarMensajeEnMemoria(msg) {
  const id = msg?.key?.id;
  const chat = msg?.key?.remoteJid;

  if (!id || !chat) return;

  const key = `${chat}:${id}`;
  messageStore.set ( key , msg ) ;

  if (messageStore.size > MAX_STORED_MESSAGES) {
    const primero = messageStore.keys().next().value;
    if (primero) messageStore.delete(primero);
  }
}

let  estado = "🟡 Iniciando..." ;
let  iniciando = false ;

// Control de reconexión para evitar múltiples enchufes simultáneos.
let  reconectando = false ;
let  reconnectTimer = null ;
let  reconnectAttempts = 0 ;
let  socketGeneration = 0 ;

const  RECONNECT_BASE_MS = 3000 ;
const  RECONNECT_MAX_MS = 30000 ;

function obtenerCodigoDesconexion(lastDisconnect) {
  return (
    lastDisconnect?.error?.output?.statusCode ??
    lastDisconnect?.error?.data?.statusCode ??
    null
  ) ;
}

function esSesionInvalida(codigo, error = null) {
  const  texto = String (
    error?.message ||
    error ||
    ""
  ) .toLowerCase ( ) ;

  return (
    codigo === DisconnectReason.loggedOut ||
    codigo === 401 ||
    String(codigo).toLowerCase() === "device_removed" ||
    texto.includes("device_removed") ||
    texto.includes("device removed")
  );
}

function programarReconexión(motivo = "desconexión") {
  if (reconectando || reconnectTimer) return;

  reconectando = true;
  reconnectAttempts++;

  const espera = Math.min(
    RECONNECT_BASE_MS * Math.pow(2, reconnectAttempts - 1),
    RECONNECT_MAX_MS
  );

  estado = `🟡 Reconectando en ${Math.ceil(espera / 1000)}s...`;

  console.log(
    `🔄 Reconexión programada (${motivo}) en ${espera} ms. Intento #${reconnectAttempts}`
  );

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    reconectando = false;

    iniciarBot().catch(error => {
      console.log("❌ Error durante la reconexión:", error);
    });
  }, espera);
}

function cerrarSocketActual(motivo = "reemplazo") {
  const socket = sockActual;

  if (!socket) return;

  console.log(`🧹 Cerrando socket anterior: ${motivo}`);

  try {
    if (typeof socket.end === "function") {
      socket.end(new Error(`Socket cerrado: ${motivo}`));
    } else if (socket.ws && typeof socket.ws.close === "function") {
      socket.ws.close();
    }
  } catch (error) {
    console.log("⚠️ Error cerrando socket anterior:", error?.message || error);
  }

  if (sockActual === socket) {
    sockActual = null;
  }
}


// =====================================================
// DATABASE DE GRUPOS
// =====================================================

const DATABASE_DIR = path.join(__dirname, "database");

if (!fs.existsSync(DATABASE_DIR)) {
  fs.mkdirSync(DATABASE_DIR, { recursive: true });
}

const GROUPS_DB = path.join(DATABASE_DIR, "groups.json");

function cargarGrupos() {
  if (!fs.existsSync(GROUPS_DB)) {
    fs.writeFileSync(GROUPS_DB, "{}");
  }

  try {
    return JSON.parse(
      fs.readFileSync(GROUPS_DB, "utf8")
    );
  } catch {
    return {};
  }
}

function guardarGrupos(db) {
  fs.writeFileSync(
    GROUPS_DB,
    JSON.stringify(db, null, 2)
  );
}

function registrarGrupo(chat) {

  if (!chat || !chat.endsWith("@g.us")) {
    return;
  }

  const db = cargarGrupos();

  if (!db[chat]) {

    db[chat] = {
      bienvenida: false,
      despedida: false,
      reglas: "No hay reglas configuradas."
    };

    guardarGrupos(db);

    console.log(
      "👥 Grupo registrado:",
      chat
    );
  }
}


// =====================================================
// SERVIDOR WEB
// =====================================================

const server = http.createServer(async (req, res) => {

  // ===================================================
  // PÁGINA PRINCIPAL
  // ===================================================

  if (req.url === "/") {

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });

    res.end(`
<!DOCTYPE html>
<html lang="es">

<head>

<meta charset="UTF-8">

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0"
>

<title>${config.nombre}</title>

<style>

body {
  margin: 0;
  padding: 20px;
  background: #111;
  color: white;
  font-family: Arial, sans-serif;
  text-align: center;
}

.container {
  max-width: 500px;
  margin: auto;
}

h1 {
  margin-bottom: 5px;
}

.estado {
  margin: 15px;
  padding: 10px;
  border-radius: 10px;
  background: #222;
}

img {
  width: 280px;
  max-width: 90%;
  margin-top: 15px;
}

input {
  width: 90%;
  padding: 12px;
  margin-top: 10px;
  border-radius: 8px;
  border: none;
  font-size: 16px;
}

button {
  margin-top: 10px;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  cursor: pointer;
}

.codigo {
  margin-top: 15px;
  padding: 15px;
  background: #222;
  border-radius: 10px;
  font-size: 24px;
  font-weight: bold;
  letter-spacing: 4px;
}

</style>

</head>

<body>

<div class="container">

<h1>🤖 ${config.nombre}</h1>

<p>📦 Versión ${config.version}</p>

<div class="estado" id="estado">
${estado}
</div>

<h2>📱 Conectar por QR</h2>

<img id="qr" src="" alt="QR">

<hr>

<h2>🔢 Conectar con número</h2>

<p>Escribe tu número con código de país.</p>

<p>Ejemplo: 573001234567</p>

<input
  id="numero"
  type="text"
  placeholder="573001234567"
>

<br>

<button onclick="vincular()">
🔗 Obtener código
</button>

<div id="codigo"></div>

</div>

<script>

async function actualizar() {

  try {

    const respuesta =
      await fetch("/qr-data");

    const data =
      await respuesta.json();

    document.getElementById("estado").innerText =
      data.estado || "🟡 Esperando...";

    if (data.qr) {

      document.getElementById("qr").src =
        data.qr;

    } else {

      document.getElementById("qr").src =
        "";

    }

    if (data.codigo) {

      document.getElementById("codigo").innerHTML =
        '<div class="codigo">' +
        data.codigo +
        '</div>';

    }

  } catch (error) {

    console.log(error);

  }

}


async function vincular() {

  const numero =
    document
      .getElementById("numero")
      .value
      .trim();

  if (!numero) {

    alert("Escribe tu número.");

    return;
  }

  document.getElementById("codigo").innerHTML =
    "⏳ Generando código...";

  try {

    const respuesta =
      await fetch(
        "/pairing?numero=" +
        encodeURIComponent(numero)
      );

    const data =
      await respuesta.json();

    if (data.codigo) {

      document.getElementById("codigo").innerHTML =
        '<div class="codigo">' +
        data.codigo +
        '</div>';

    } else {

      document.getElementById("codigo").innerHTML =
        "❌ " +
        (
          data.error ||
          "No se pudo generar."
        );

    }

  } catch (error) {

    document.getElementById("codigo").innerHTML =
      "❌ Error de conexión.";

  }

}


actualizar();

setInterval(
  actualizar,
  3000
);

</script>

</body>

</html>
`);

    return;
  }

  // ===================================================
// DATOS DEL QR
// ===================================================

if (req.url === "/qr-data") {

  res.writeHead(200, {
    "Content-Type": "application/json"
  });

  res.end(JSON.stringify({
    qr: qrActual || null,
    codigo: codigoVinculacion || null,
    estado: estado || "🟡 Esperando..."
  }));

  return;
}

    // ===================================================
// 🏝️ ISLA WEB
// ===================================================

if (req.url.startsWith("/isla")) {

  const fs = require("fs");
  const path = require("path");

  const usuariosPath = path.join(
    __dirname,
    "database",
    "usuarios_isla.json"
  );

  const islasPath = path.join(
    __dirname,
    "database",
    "islas.json"
  );

  // =========================================
  // 🔎 LEER ID DE LA URL
  // =========================================

  const urlActual = new URL(
    req.url,
    `http://${req.headers.host || "localhost"}`
  );

  const usuarioId = urlActual.searchParams.get("id");

  // =========================================
  // 📖 CARGAR DATOS
  // =========================================

  let usuarios = {};
  let islas = [];

  try {
    if (fs.existsSync(usuariosPath)) {
      usuarios = JSON.parse(
        fs.readFileSync(usuariosPath, "utf8")
      );
    }

    if (fs.existsSync(islasPath)) {
      islas = JSON.parse(
        fs.readFileSync(islasPath, "utf8")
      );
    }
  } catch (error) {

    console.error(
      "❌ Error cargando datos de isla:",
      error
    );
  }

  // =========================================
  // 🏝️ DATOS DEL USUARIO
  // =========================================

  const perfil = usuarioId
    ? usuarios[usuarioId]
    : null;

  // =========================================
  // 🌅 SI NO HAY USUARIO
  // =========================================

  if (!perfil) {

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });

    res.end(`
<!DOCTYPE html>
<html lang="es">

<head>

<meta charset="UTF-8">

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0"
>

<title>🏝️ Isla Titan</title>

<style>

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 20px;

  font-family: Arial, sans-serif;

  color: white;

  background:
    radial-gradient(
      circle at top,
      #2563eb,
      transparent 40%
    ),
    linear-gradient(
      135deg,
      #07111f,
      #102a43,
      #174e63
    );
}

.card {

  width: min(100%, 600px);

  padding: 40px 25px;

  text-align: center;

  border-radius: 28px;

  background: rgba(0,0,0,.38);

  border: 1px solid rgba(255,255,255,.15);

  box-shadow:
    0 20px 50px rgba(0,0,0,.4);

  backdrop-filter: blur(10px);
}

.icon {
  font-size: 75px;
}

h1 {
  font-size: 38px;
}

p {
  color: #dbeafe;
  line-height: 1.6;
}

</style>

</head>

<body>

<div class="card">

  <div class="icon">🏝️</div>

  <h1>Isla Titan</h1>

  <p>
    No encontramos un perfil de isla.
  </p>

  <p>
    Abre el enlace que TITANBOT te envió
    después de seleccionar tu isla.
  </p>

</div>

</body>

</html>
`);

    return;
  }

  // =========================================
  // 🏝️ BUSCAR ISLA
  // =========================================

  const islaActual = islas.find(
    isla => isla.id === perfil.isla
  );

  // =========================================
  // ❌ ISLA NO ENCONTRADA
  // =========================================

  if (!islaActual) {

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });

    res.end(`
<!DOCTYPE html>
<html lang="es">

<head>

<meta charset="UTF-8">

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0"
>

<title>🏝️ Isla Titan</title>

<style>

body {
  margin: 0;
  min-height: 100vh;

  display: flex;
  align-items: center;
  justify-content: center;

  font-family: Arial, sans-serif;

  color: white;

  background:
    linear-gradient(
      135deg,
      #07111f,
      #102a43,
      #174e63
    );
}

.card {
  width: min(90%, 600px);
  padding: 35px;
  text-align: center;
  border-radius: 25px;
  background: rgba(0,0,0,.4);
}

</style>

</head>

<body>

<div class="card">

  <h1>🏝️</h1>

  <h2>No tienes una isla seleccionada</h2>

  <p>
    Ve a TITANBOT y utiliza:
  </p>

  <p>
    <b>.isla</b>
  </p>

</div>

</body>

</html>
`);

    return;
  }

  // =========================================
  // 📊 DATOS
  // =========================================

  const recursos = perfil.recursos || {};

  const construcciones =
    perfil.construcciones || {};

  const mascota =
    perfil.mascota || "Ninguna";

  // =========================================
  // 🌐 PÁGINA DE LA ISLA
  // =========================================

  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8"
  });

  res.end(`
<!DOCTYPE html>

<html lang="es">

<head>

<meta charset="UTF-8">

<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0"
>

<title>
${islaActual.icono} ${islaActual.nombre}
</title>

<style>

* {
  box-sizing: border-box;
}

body {

  margin: 0;

  min-height: 100vh;

  font-family: Arial, sans-serif;

  color: white;

  padding: 25px 15px;

  background:
    radial-gradient(
      circle at top,
      ${islaActual.color || "#2563eb"},
      transparent 40%
    ),
    linear-gradient(
      135deg,
      #07111f,
      #102a43,
      #174e63
    );
}

.container {

  width: min(100%, 1000px);

  margin: auto;
}

.header {

  text-align: center;

  padding: 30px 10px;
}

.icon {

  font-size: 80px;

  filter:
    drop-shadow(
      0 10px 20px rgba(0,0,0,.4)
    );
}

h1 {

  font-size: clamp(
    35px,
    8vw,
    58px
  );

  margin: 10px 0;
}

.descripcion {

  max-width: 650px;

  margin: auto;

  color: #dbeafe;

  line-height: 1.7;

  font-size: 17px;
}

.grid {

  display: grid;

  grid-template-columns:
    repeat(
      auto-fit,
      minmax(220px, 1fr)
    );

  gap: 18px;

  margin-top: 25px;
}

.card {

  padding: 23px;

  border-radius: 22px;

  background:
    rgba(0,0,0,.38);

  border:
    1px solid
    rgba(255,255,255,.14);

  box-shadow:
    0 15px 35px
    rgba(0,0,0,.3);

  backdrop-filter: blur(10px);
}

.card h2 {

  margin-top: 0;

  font-size: 22px;
}

.stat {

  display: flex;

  justify-content: space-between;

  padding: 9px 0;

  border-bottom:
    1px solid
    rgba(255,255,255,.08);
}

.stat:last-child {

  border-bottom: none;
}

.numero {

  font-weight: bold;

  color: #fff;
}

.actividades {

  line-height: 1.9;

  color: #dbeafe;
}

.badge {

  display: inline-block;

  padding: 8px 14px;

  margin-top: 8px;

  border-radius: 20px;

  background:
    rgba(255,255,255,.12);

  font-weight: bold;
}

.footer {

  text-align: center;

  margin-top: 30px;

  color: #94a3b8;

  font-size: 14px;
}

</style>

</head>

<body>

<div class="container">

  <!-- ================================= -->
  <!-- 🏝️ ENCABEZADO -->
  <!-- ================================= -->

  <div class="header">

    <div class="icon">
      ${islaActual.icono}
    </div>

    <h1>
      ${islaActual.nombre}
    </h1>

    <p class="descripcion">
      ${islaActual.descripcion}
    </p>

    <div class="badge">
      🌤️ ${islaActual.clima}
    </div>

    <div class="badge">
      ✨ ${islaActual.ambiente}
    </div>

  </div>


  <!-- ================================= -->
  <!-- 📊 ESTADÍSTICAS -->
  <!-- ================================= -->

  <div class="grid">

    <div class="card">

      <h2>⭐ Progreso</h2>

      <div class="stat">
        <span>Nivel</span>
        <span class="numero">
          ${perfil.nivel || 1}
        </span>
      </div>

      <div class="stat">
        <span>Experiencia</span>
        <span class="numero">
          ${perfil.experiencia || 0} XP
        </span>
      </div>

      <div class="stat">
        <span>Exploraciones</span>
        <span class="numero">
          ${perfil.exploraciones || 0}
        </span>
      </div>

    </div>


    <!-- ================================= -->
    <!-- 🎒 RECURSOS -->
    <!-- ================================= -->

    <div class="card">

      <h2>🎒 Recursos</h2>

      <div class="stat">
        <span>🌳 Madera</span>
        <span class="numero">
          ${recursos.madera || 0}
        </span>
      </div>

      <div class="stat">
        <span>🪨 Piedra</span>
        <span class="numero">
          ${recursos.piedra || 0}
        </span>
      </div>

      <div class="stat">
        <span>🍎 Comida</span>
        <span class="numero">
          ${recursos.comida || 0}
        </span>
      </div>

    </div>


    <!-- ================================= -->
    <!-- 🏗️ CONSTRUCCIONES -->
    <!-- ================================= -->

    <div class="card">

      <h2>🏗️ Construcciones</h2>

      <div class="stat">
        <span>🏠 Casa</span>
        <span class="numero">
          ${construcciones.casa || 0}
        </span>
      </div>

      <div class="stat">
        <span>🌾 Granja</span>
        <span class="numero">
          ${construcciones.granja || 0}
        </span>
      </div>

      <div class="stat">
        <span>⚓ Puerto</span>
        <span class="numero">
          ${construcciones.puerto || 0}
        </span>
      </div>

    </div>


    <!-- ================================= -->
    <!-- 🐯 MASCOTA -->
    <!-- ================================= -->

    <div class="card">

      <h2>🐾 Mascota</h2>

      <p>

        ${
          mascota === "Tigre"
            ? "🐯"
            : "🐾"
        }

        <b>${mascota}</b>

      </p>

      ${
        mascota === "Tigre"
          ? `
          <p class="actividades">
            Tu compañero forma parte
            de tu aventura en la isla.
          </p>
          `
          : `
          <p class="actividades">
            Todavía no tienes una mascota.
            <br><br>
            Usa <b>.adoptar</b> en TITANBOT.
          </p>
          `
      }

    </div>

  </div>


  <!-- ================================= -->
  <!-- 🎯 ACTIVIDADES -->
  <!-- ================================= -->

  <div class="card" style="margin-top:18px;">

    <h2>🎯 Actividades de ${islaActual.nombre}</h2>

    <div class="actividades">

      ${islaActual.actividades
        .map(actividad => `• ${actividad}`)
        .join("<br>")}

    </div>

  </div>


  <div class="footer">

    🏝️ TITANBOT — Tu isla, tu aventura ⚡

  </div>

</div>

</body>

</html>
`);

  return;
    }


  // ===================================================
  // PAIRING CODE
  // ===================================================

  if (req.url.startsWith("/pairing")) {

    res.writeHead(200, {
      "Content-Type": "application/json"
    });

    try {

      const url =
        new URL(
          req.url,
          `http://localhost:${PORT}`
        );

      let numero =
        url.searchParams.get("numero");

      if (!numero) {

        res.end(
          JSON.stringify({
            error:
              "Número no proporcionado."
          })
        );

        return;
      }

      numero =
        numero.replace(
          /\D/g,
          ""
        );

      if (numero.length < 10) {

        res.end(
          JSON.stringify({
            error:
              "Número inválido."
          })
        );

        return;
      }

      if (
        !sockActual ||
        !authStateActual
      ) {

        res.end(
          JSON.stringify({
            error:
              "El bot todavía está iniciando."
          })
        );

        return;
      }

      if (
        authStateActual.creds.registered
      ) {

        res.end(
          JSON.stringify({
            error:
              "Este bot ya está vinculado."
          })
        );

        return;
      }

      // El QR ya demuestra que WhatsApp Web está en fase de vinculación.
      // No dependemos únicamente de socketListoParaVincular, porque puede
      // quedar desfasado respecto al evento connection.update.
      const listoParaVincular =
        socketListoParaVincular ||
        !!qrActual ||
        conexionActual === "connecting";

      if (!listoParaVincular) {
        res.end(
          JSON.stringify({
            error:
              "WhatsApp todavía no está listo para vincular. Espera a que aparezca el QR y vuelve a intentarlo."
          })
        );

        return;
      }

      if (generandoCodigo) {
        res.end(
          JSON.stringify({
            error: "Ya se está generando un código. Espera unos segundos."
          })
        );
        return;
      }

      generandoCodigo = true;

      try {

        codigoVinculacion =
          await sockActual.requestPairingCode(
            numero
          );

        if (codigoVinculacion) {
          codigoVinculacion =
            String(codigoVinculacion)
              .replace(/\s+/g, "")
              .match(/.{1,4}/g)
              ?.join("-") ||
            codigoVinculacion;
        }

        estado =
          "🔢 Código de vinculación generado";

      } finally {

        generandoCodigo = false;

      }

      res.end(
        JSON.stringify({
          codigo:
            codigoVinculacion
        })
      );

    } catch (error) {

      console.log(
        "Error pairing:",
        error
      );

      res.end(
        JSON.stringify({
          error:
            "No se pudo generar el código."
        })
      );
    }

    return;
  }



  // ===================================================
  // 🏆 TEMPORADAS TITAN — PÁGINA PÚBLICA DE MUNDOS
  // Solo lectura: no modifica el progreso de los jugadores.
  // ===================================================

  if (req.url === "/temporadas" || req.url.startsWith("/temporadas?")) {
    const datos = temporada.obtenerDatosWeb();
    const escapar = valor => String(valor ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    const tarjetas = datos.temporadas.map(item => {
      const estadoTarjeta = item.actual
        ? "⚡ TEMPORADA ACTUAL"
        : item.completada
          ? "🏁 TEMPORADA FINALIZADA"
          : "🔒 PRÓXIMAMENTE";
      const campeon = item.campeon
        ? `<p class="champion">👑 Campeón: ${escapar(item.campeon.nombre)} · ${Number(item.campeon.pt) || 0} PT</p>`
        : "";
      return `
        <article class="world ${item.actual ? "active" : ""}">
          <div class="world-icon">${escapar(item.icono)}</div>
          <div class="world-number">TEMPORADA ${item.numero}</div>
          <h2>${escapar(item.nombre)}</h2>
          <div class="status">${estadoTarjeta}</div>
          ${campeon}
        </article>`;
    }).join("");

    const historial = datos.historial.length
      ? datos.historial.map(item => `
          <div class="history-row">
            <span>🌌 Ciclo ${item.ciclo} · Temporada ${item.temporada}</span>
            <strong>${escapar(item.nombre)}</strong>
            <span>${item.campeon ? `👑 ${escapar(item.campeon.nombre)} (${Number(item.campeon.pt) || 0} PT)` : "Sin campeón registrado"}</span>
          </div>`).join("")
      : `<p class="empty">Todavía no hay temporadas finalizadas.</p>`;

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#101426">
<title>Temporadas TITAN</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;padding:28px 16px 50px;color:#f5f6ff;font-family:Arial,sans-serif;background:radial-gradient(circle at top,#35306b 0,#17182d 42%,#0b0d18 100%)}
main{width:min(1100px,100%);margin:auto}
header{text-align:center;padding:24px 10px 30px}
.eyebrow{color:#c9b9ff;letter-spacing:3px;font-size:12px;font-weight:bold}
h1{font-size:clamp(34px,7vw,58px);margin:12px 0;background:linear-gradient(90deg,#fff,#c7b6ff,#f7d88b);background-clip:text;color:transparent}
.subtitle{color:#c8c9dc;line-height:1.6}
.current{margin:0 auto 28px;padding:18px;border:1px solid #8b76e8;border-radius:18px;background:rgba(102,80,190,.18);text-align:center}
.current strong{display:block;font-size:20px;margin:5px}
.current small{color:#d2cafa}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:15px}
.world{min-height:205px;padding:20px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(255,255,255,.055);box-shadow:0 12px 30px rgba(0,0,0,.18)}
.world.active{border-color:#a995ff;background:linear-gradient(145deg,rgba(119,91,218,.28),rgba(255,255,255,.06))}
.world-icon{font-size:38px}
.world-number{margin-top:10px;color:#c7b9ff;font-size:11px;letter-spacing:2px;font-weight:bold}
h2{font-size:19px;margin:8px 0 14px}
.status{font-size:11px;color:#d4d0ef;letter-spacing:1px}
.champion{margin:14px 0 0;padding-top:12px;border-top:1px solid rgba(255,255,255,.12);font-size:12px;color:#f4d98c}
section{margin-top:38px}
section h2{font-size:22px}
.history{display:grid;gap:9px}
.history-row{display:grid;gap:5px;padding:13px 15px;border-radius:12px;background:rgba(255,255,255,.055);color:#d9d9e8;font-size:13px}
.history-row strong{color:#fff}
.empty{color:#bcbdd0}
footer{text-align:center;margin-top:35px;color:#85869c;font-size:12px}
</style>
</head>
<body>
<main>
<header>
<div class="eyebrow">⚡ TITANBOT · MUNDOS Y CAMPEONES</div>
<h1>TEMPORADAS TITAN</h1>
<p class="subtitle">Doce mundos. Un ciclo de leyendas.<br>Explora las temporadas y consulta su historial.</p>
</header>
<div class="current">
<small>⚡ TEMPORADA EN CURSO · CICLO ${datos.ciclo}</small>
<strong>${escapar(datos.actual.icono)} ${escapar(datos.actual.nombre)}</strong>
<small>⏳ Tiempo restante: ${escapar(datos.restante)}</small>
</div>
<div class="grid">${tarjetas}</div>
<section>
<h2>🏆 Historial de campeones</h2>
<div class="history">${historial}</div>
</section>
<footer>TITANBOT · La información se actualiza desde el sistema de temporadas.</footer>
</main>
</body>
</html>`);
    return;
  }

  // ===================================================
  // 404
  // ===================================================

  res.writeHead(404);

  res.end("404");
});


server.listen(
  PORT,
  () => {

    console.log(
      `🌐 Servidor iniciado en puerto ${PORT}`
    );

  }
);


// =====================================================
// BOT
// =====================================================

async function iniciarBot() {

  if (iniciando) {
    console.log("⏳ Ya hay una conexión en proceso. Se omite el intento duplicado.");
    return;
  }

  iniciando = true;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  reconectando = false;

  // Nunca dejamos dos sockets de TitanBot activos al mismo tiempo.
  if (sockActual) {
    cerrarSocketActual("inicio de una nueva conexión");
  }

  const miGeneracion = ++socketGeneration;

  try {

    const {
      state,
      saveCreds
    } =
      await useMultiFileAuthState(
        "./session"
      );


    authStateActual = {
      creds: state.creds,
      keys: state.keys
    };


    // =================================================
    // VERSIÓN ACTUAL DE WHATSAPP WEB
    // =================================================

    let waVersion = null;

    try {
      const versionInfo =
        typeof fetchLatestWaWebVersion === "function"
          ? await fetchLatestWaWebVersion()
          : null;

      if (
        versionInfo &&
        Array.isArray(versionInfo.version)
      ) {
        waVersion = versionInfo.version;

        console.log(
          "🌐 WhatsApp Web:",
          waVersion.join("."),
          versionInfo.isLatest === false
            ? "(no marcada como latest)"
            : "(actual)"
        );
      }
    } catch (error) {
      console.log(
        "⚠️ No se pudo obtener la versión actual de WhatsApp Web:",
        error?.message || error
      );
    }

    const opcionesSocket = {

      auth: state,

      // Baileys necesita recuperar el mensaje original de la encuesta
      // para poder procesar correctamente sus votos cifrados.
      getMessage: async (key) => {
        const chat = key?.remoteJid;
        const id = key?.id;

        if (!chat || !id) return undefined;

        const guardado = messageStore.get(`${chat}:${id}`);
        if (guardado?.message) {
          return guardado.message;
        }

        const mensajeEvento = eventos.obtenerMensajeEncuesta(chat, id);
        return mensajeEvento?.message || undefined;
      },

      logger:
        P({
          level: "info"
        }),

      browser: Browsers.macOS("Chrome"),

      markOnlineOnConnect: false,

      syncFullHistory: false,

      printQRInTerminal: false,

      connectTimeoutMs: 60000,

      qrTimeout: 60000

    };

    if (waVersion) {
      opcionesSocket.version = waVersion;
    }

    const sock =
      makeWASocket(opcionesSocket);

    // Este socket queda identificado para que eventos atrasados de un
    // socket viejo no puedan iniciar otra conexión ni modificar el estado.
    sock.__titanGeneration = miGeneracion;
    sockActual = sock;

    // =========================================
    // 📵 ANTILLAMADAS GLOBAL
    // Rechaza llamadas entrantes cuando el ajuste global está activo.
    // =========================================
    sock.ev.on("call", async (eventosLlamada) => {
      if (sockActual !== sock || sock.__titanGeneration !== socketGeneration) return;
      try {
        await administracion.rechazarLlamadas(sock, eventosLlamada);
      } catch (error) {
        console.error("⚠️ ANTILLAMADAS:", error?.message || error);
      }
    });


    // =================================================
    // GUARDAR SESIÓN
    // =================================================

    sock.ev.on(
      "creds.update",
      saveCreds
    );


    // =================================================
    // CONEXIÓN
    // =================================================

    sock.ev.on(
      "connection.update",
      async ({
        connection,
        lastDisconnect,
        qr
      }) => {

        // Ignorar eventos atrasados de un socket que ya no es el actual.
        if (sockActual !== sock || sock.__titanGeneration !== socketGeneration) {
          console.log("⚠️ Evento ignorado de un socket anterior.");
          return;
        }

        conexionActual = connection || conexionActual;

        // -------------------------
        // QR
        // -------------------------

        if (qr) {

          qrActual =
            await QRCode.toDataURL(
              qr
            );

          codigoVinculacion = null;
          socketListoParaVincular = true;

          estado =
            "📱 Escanea el código QR";

          console.log(
            "📱 Nuevo QR disponible"
          );
        }


        // -------------------------
        // CONECTANDO
        // -------------------------

        if (connection === "connecting") {

          conexionActual = "connecting";

          if (!estado.includes("QR")) {
            estado = "🟡 Conectando con WhatsApp...";
          }

          console.log("🟡 TitanBot conectando...");
        }


        // -------------------------
        // CONECTADO
        // -------------------------

        if (
          connection === "open"
        ) {

          conexionActual = "open";
          qrActual = null;
          codigoVinculacion = null;
          socketListoParaVincular = false;

          estado =
            "🟢 TitanBot conectado";

          reconnectAttempts = 0;
          reconectando = false;

          console.log(
            "🟢 TitanBot conectado correctamente"
          );

          iniciando = false;
        }


        // -------------------------
        // DESCONECTADO
        // -------------------------

        if (
          connection === "close"
        ) {

          const codigo =
            obtenerCodigoDesconexion(lastDisconnect);

          const mensajeError =
            lastDisconnect?.error?.message ||
            lastDisconnect?.error ||
            "";

          console.log(
            "🔴 Conexión cerrada:",
            codigo,
            mensajeError
          );

          // Solo el socket actual puede cambiar estas variables.
          if (sockActual !== sock) {
            return;
          }

          sockActual = null;
          authStateActual = null;
          conexionActual = "close";
          qrActual = null;
          codigoVinculacion = null;
          socketListoParaVincular = false;
          iniciando = false;

          // 401 / loggedOut / device_removed significa que la sesión
          // actual fue invalidada. NO borramos ./session automáticamente.
          // Así no se destruyen los archivos del usuario sin confirmación.
          if (esSesionInvalida(codigo, lastDisconnect?.error)) {

            estado =
              "🔴 Sesión invalidada (401/device_removed). Vincula de nuevo el bot.";

            console.log(
              "🔑 Sesión invalidada. No se elimina ./session automáticamente."
            );

            return;
          }

          // Otros cortes: reconexión con espera y backoff.
          estado =
            "🟡 Reconectando...";

          programarReconexión(
            `código ${codigo ?? "desconocido"}`
          );
        }

      }
    );


    // =================================================
    // 🗳️ VOTOS DE ENCUESTAS - EVENTOS
    // =================================================

     sock.ev.on("messages.update", async (updates) => {
  try {
    if (typeof eventos.procesarVotos === "function") {
      await eventos.procesarVotos(sock, updates);
    }
  } catch (error) {
    console.log(
      "❌ Error procesando encuesta:",
      error
    );
  }
});

    // =================================================
    // MENSAJES
    // =================================================

    sock.ev.on(
      "messages.upsert",
      async ({
        messages,
        type
      }) => {

        try {

          for (
            const msg
            of (messages || [])
          ) {

            if (!msg) {
              continue;
            }

            // Guardamos mensajes para que Baileys pueda recuperar
            // encuestas originales cuando lleguen sus votos.
            guardarMensajeEnMemoria(msg);

            // Baileys puede envolver mensajes en ephemeral/viewOnce y otros
            // contenedores. Normalizamos antes de extraer el texto para que
            // los comandos de grupos no se pierdan por el envoltorio.
            const mensaje = normalizeMessageContent(msg.message) || msg.message;

            if (!mensaje) {
              continue;
            }

            if (
              msg.key &&
              msg.key.fromMe
            ) {
              continue;
            }


            // =========================================
            // CHAT
            // =========================================

            const chat =
              msg.key.remoteJid;

            if (!chat) {
              continue;
            }

            if (chat.endsWith("@g.us")) {
              console.log(`📩 Mensaje de grupo recibido (${type || "sin tipo"}): ${chat}`);
            }


            // =========================================
            // TEXTO
            // =========================================

            let texto =
              mensaje.conversation ||
              mensaje.extendedTextMessage?.text ||
              mensaje.imageMessage?.caption ||
              mensaje.videoMessage?.caption ||
              "";

            // Respuestas de botones/listas de WhatsApp.
            const respuestaBoton =
              mensaje.buttonsResponseMessage?.selectedButtonId ||
              mensaje.templateButtonReplyMessage?.selectedId ||
              mensaje.listResponseMessage?.singleSelectReply?.selectedRowId ||
              null;

            if (!texto && mensaje.interactiveResponseMessage) {
              try {
                const nativeFlow =
                  mensaje.interactiveResponseMessage.nativeFlowResponseMessage;

                if (nativeFlow?.paramsJson) {
                  const datos = JSON.parse(nativeFlow.paramsJson);
                  texto =
                    datos.id ||
                    datos.button_id ||
                    datos.selectedId ||
                    datos.selected_id ||
                    datos.title ||
                    datos.text ||
                    "";
                }
              } catch {}
            }

            if (!texto && respuestaBoton) {
              texto = respuestaBoton;
            }

            if (!texto) {
              const tieneContenido = [
                "imageMessage", "videoMessage", "audioMessage", "documentMessage",
                "stickerMessage", "contactMessage", "locationMessage", "liveLocationMessage",
                "pollCreationMessage", "pollCreationMessageV3"
              ].some(tipo => Boolean(mensaje?.[tipo]));
              if (!tieneContenido) continue;
              texto = "[contenido multimedia]";
            }


            // =========================================
            // USUARIO
            // =========================================

            const id =
              msg.key.participant ||
              msg.key.participantAlt ||
              msg.key.remoteJid;

            let idOwner = id;

            // Si WhatsApp entrega un LID, intentar obtener
            // el número telefónico real del usuario.
            try {
              if (
                id &&
                id.endsWith("@lid") &&
                sock.signalRepository?.lidMapping?.getPNForLID
              ) {
                const numeroReal =
                  await sock.signalRepository.lidMapping.getPNForLID(id);

                if (numeroReal) {
                  idOwner = numeroReal;
                }
              }
            } catch (error) {
              console.log(
                "⚠️ No se pudo resolver el LID:",
                error.message
              );
            }


            // =========================================
            // 🛡️ ANTISPAM: analiza mensajes de grupos y aplica advertencias progresivas.
            // =========================================
            if (chat.endsWith("@g.us")) {
              try {
                await administracion.analizarMensaje(
                  sock, chat, idOwner || id, texto, msg
                );
              } catch (errorAntispam) {
                console.log("⚠️ ANTISPAM:", errorAntispam?.message || errorAntispam);
              }
            }

            // =========================================
            // PREFIJO
            // =========================================

            // =========================================
            // 👹 BOSS IA - MENSAJES LIBRES
            // =========================================
            // Si el BOSS está activo en este grupo, cualquier
            // mensaje normal se entrega directamente a boss.js.
            //
            // IMPORTANTE:
            // boss.js mantiene el estado por grupo mediante su
            // propio sistema. No debemos buscar boss.json aquí
            // usando el ID del participante, porque eso impediría
            // detectar correctamente el BOSS activo del grupo.

            if (!texto.startsWith(config.prefijo)) {

              // Si TITANBOT está apagado en este grupo, tampoco procesa mensajes libres.
              if (chat.endsWith("@g.us") && !administracion.botActivo(chat)) {
                continue;
              }

              // 🤖 IA TITAN — conversación continua por usuario y chat.
              // Solo responde si el usuario inició previamente .ia iniciar.
              try {
                const atendidoIA = await ia.manejarMensajeLibre(
                  sock, chat, idOwner || id, texto, msg
                );
                if (atendidoIA) continue;
              } catch (errorIA) {
                console.log("⚠️ IA TITAN:", errorIA?.message || errorIA);
              }

              const resultadoBoss = await boss(
                sock,
                chat,
                "__libre__",
                [],
                id,
                msg
              );

              if (resultadoBoss) {
                continue;
              }

              // VIDA PROPIA: interviene ocasionalmente en mensajes normales
              // solo si fue activada en este grupo. No reemplaza el sistema BOSS.
              try {
                const nombreVida = msg.pushName || "miembro";
                await vidaPropia.manejarMensaje(sock, chat, texto, nombreVida);
              } catch (error) {
                console.log("⚠️ VIDA PROPIA:", error.message);
              }

              // Si el BOSS no está activo, el mensaje normal
              // simplemente se ignora después de comprobar VIDA PROPIA.
              continue;
            }

            const contenido =
              texto
                .slice(
                  config.prefijo.length
                )
                .trim();

            // Evitar únicamente el contenido vacío después del prefijo.
            // No descartar comandos por contener símbolos.
            if (!contenido) {
              continue;
            }


            const partes =
              contenido.split(/\s+/);


            const comando =
              partes
                .shift()
                .toLowerCase();


            const args =
              partes;

            // =========================================
            // 👥 CREAR GRUPO — solo crear y enviar el enlace
            // El creador queda como único participante inicial.
            // =========================================
            if (comando === "creagrupo") {
              const nombreGrupo = args.join(" ").trim();

              if (!nombreGrupo) {
                await sock.sendMessage(chat, {
                  text: `👥 *CREAR GRUPO — TITANBOT*\n\n` +
                    `Uso: ${config.prefijo}creagrupo Nombre del grupo\n\n` +
                    `Ejemplo: ${config.prefijo}creagrupo TITANBOT VIP\n\n` +
                    `TITANBOT creará el grupo y te enviará únicamente el enlace de invitación.`
                }, { quoted: msg });
                await reaccionarAlComando(sock, chat, msg, comando);
                continue;
              }

              try {
                // No se agregan menciones ni participantes adicionales.
                // Usar el JID normalizado del usuario que ejecutó el comando.
                // Si WhatsApp entrega un LID (@lid), idOwner contiene el número
                // real resuelto mediante el mapeo de Baileys.
                const participanteInicial = jidNormalizedUser(idOwner || id);
                if (!participanteInicial || participanteInicial.endsWith("@lid")) {
                  throw new Error("No se pudo resolver el número del usuario. Intenta ejecutar el comando desde un chat privado.");
                }
                const creado = await sock.groupCreate(nombreGrupo, [participanteInicial]);
                const nuevoGrupo = creado?.id;

                if (!nuevoGrupo) {
                  throw new Error("WhatsApp no devolvió el identificador del grupo.");
                }

                const codigo = await sock.groupInviteCode(nuevoGrupo);
                if (!codigo) {
                  throw new Error("WhatsApp no devolvió el enlace de invitación.");
                }

                const enlace = `https://chat.whatsapp.com/${codigo}`;

                await sock.sendMessage(chat, {
                  text: `✅ *GRUPO CREADO*\n\n` +
                    `👥 Nombre: ${nombreGrupo}\n\n` +
                    `🔗 *Enlace del grupo:*\n${enlace}\n\n` +
                    `⚡ TITANBOT`
                }, { quoted: msg });

              } catch (errorCrearGrupo) {
                console.error("❌ Error creando grupo:", errorCrearGrupo);
                await sock.sendMessage(chat, {
                  text: `❌ *NO SE PUDO CREAR EL GRUPO*\n\n` +
                    `WhatsApp no permitió crear el grupo o generar su enlace.\n\n` +
                    `Detalle: ${String(errorCrearGrupo?.message || errorCrearGrupo).slice(0, 250)}`
                }, { quoted: msg });
              }

              await reaccionarAlComando(sock, chat, msg, comando);
              continue;
            }

            // =========================================
            // GRUPO
            // =========================================

            const esGrupo =
              chat.endsWith("@g.us");


            let esAdmin = false;

            let metadata = null;


            if (esGrupo) {

              // Registrar automáticamente el grupo
              registrarGrupo(chat);


              try {

                metadata =
                  await sock.groupMetadata(
                    chat
                  );


                const participante =
                  metadata.participants.find(
                    p =>
                      p.id === id
                  );


                esAdmin =
                  participante?.admin === "admin" ||
                  participante?.admin === "superadmin";

              } catch (error) {

                console.log(
                  "Error obteniendo grupo:",
                  error
                );

              }

            }


            // =========================================
            // 🎉 BIENVENIDA Y DESPEDIDA — COMANDOS
            // Solo administradores pueden configurarlas.
            // =========================================
            if (bienvenida.comandos.has(comando)) {
              const atendido = await bienvenida.ejecutar(
                sock, chat, comando, args, id, esGrupo, esAdmin, msg
              );
              if (atendido) {
                await reaccionarAlComando(sock, chat, msg, comando);
                continue;
              }
            }

            // =========================================
            // 🛡️ ADMINISTRACIÓN DEL GRUPO
            // Alertas, estado del bot, reglas y advertencias.
            // Se ejecuta antes de los módulos generales.
            // =========================================
            const comandoAdministracion = await administracion.administrar(
              sock, chat, comando, args, id, esGrupo, esAdmin, msg
            );
            if (comandoAdministracion) {
              await reaccionarAlComando(sock, chat, msg, comando);
              continue;
            }

            // =========================================
            // XP
            // =========================================

            try {

              const resultadoXP =
                usuario.ganarXP(id);


              if (
                resultadoXP &&
                resultadoXP.subioNivel
              ) {

                await sock.sendMessage(
                  chat,
                  {
                    text:
`🎉 ¡SUBISTE DE NIVEL!

👤 Usuario:
@${id.split("@")[0]}

⭐ Nivel:
${resultadoXP.nivel}

💰 Recompensa:
+${resultadoXP.recompensaTotal} monedas`,
                    mentions: [
                      id
                    ]
                  }
                );

              }

            } catch (error) {

              console.log(
                "Error XP:",
                error
              );

            }


            // =========================================
            // COMANDOS
            // =========================================

            let ejecutado = false;

            // =========================================
            // 🤖 IA TITAN — preguntas y conversación continua
            // =========================================
            if (!ejecutado && ia.comandos.has(comando)) {
              const resultadoIA = await ia.ejecutar(
                sock, chat, comando, args, idOwner || id, msg
              );
              if (resultadoIA !== false) ejecutado = true;
            }

            // =========================================
            // ✨ COMANDOS ESPECIALES (15 MÓDULOS)
            // Se ejecutan antes de módulos generales para evitar colisiones.
            // =========================================
            if (!ejecutado && especiales.comandos.has(comando)) {
              const resultadoEspecial = await especiales(
                sock, chat, comando, args, id, msg
              );
              if (resultadoEspecial !== false) ejecutado = true;
            }

            // =========================================
            // ⚔️ DUELO TITAN — PRIORIDAD DE ENRUTAMIENTO
            // Se procesa primero para evitar que otros módulos
            // capturen los comandos del desafío y del combate.
            // =========================================
            const comandosDuelo = new Set([
              "duelo",
              "aceptarduelo",
              "rechazarduelo",
              "rechazardduelo",
              "dueloayuda",
              "ayudaduelo",
              "estadisticasduelo",
              "misduelos",
              "rankingduelo",
              "historialduelo",
              "cancelarduelo",
              "atacar",
              "defender",
              "habilidad",
              "especial",
              "curar",
              "cargar",
              "riesgo"
            ]);

            if (comandosDuelo.has(comando)) {
              const resultadoDuelo = await duelo(sock, chat, comando, args, id, msg);
              if (resultadoDuelo !== false) ejecutado = true;
            }

            // =========================================
            // 🎴 TITANBOT GACHA
            // Los archivos del módulo están en commands/gacha/.
            // Se usan alias exclusivos para no interferir con Libro,
            // Cartas ni los comandos generales de economía.
            // =========================================
            const comandosGacha = new Set([
              "gacha",
              "buscarwaifu",
              "claim",
              "harem",
              "colecciongacha",
              "miswaifus",
              "waifus",
              "gachalista",
              "gachavender",
              "mercadogacha",
              "gachacomprar",
              "gachaproteger",
              "gachaayuda",
              "ayudagacha"
            ]);

            if (!ejecutado && comandosGacha.has(comando)) {
              const resultadoGacha = await gacha(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );
              if (resultadoGacha !== false) ejecutado = true;
            }

            // =========================================
            // 🃏 CARTAS — PRIORIDAD ABSOLUTA
            // Evita que economía, misiones u otros módulos
            // intercepten .s, .w y los demás comandos de cartas.
            // =========================================
            const comandosCartas = new Set([
              "cartas",
              "carta",
              "s",
              "w",
              "coleccion",
              "favorito",
              "personaje",
              "intercambio",
              "intercambiar"
            ]);

            if (comandosCartas.has(comando)) {
              try {
                await cartas(sock, chat, id, texto, msg);
              } catch (errorCartas) {
                console.error("❌ Error en el sistema de cartas:", errorCartas);
                await sock.sendMessage(chat, {
                  text: "❌ Ocurrió un error en el sistema de cartas. Inténtalo de nuevo."
                }, { quoted: msg });
              }
              ejecutado = true;
            }


            // =========================================
            // 🪄 COLECCIÓN DE VARITAS HARRY POTTER
            // Router exclusivo e independiente.
            // =========================================
            if (!ejecutado && varitas.comandos.has(comando)) {
              const resultadoVaritas = await varitas(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoVaritas !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // ⚡ TITAN POKÉMON
            // Router exclusivo e independiente.
            // =========================================
            if (!ejecutado && pokemon.comandos.has(comando)) {
              const resultadoPokemon = await pokemon(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoPokemon !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // 🏴‍☠️ TITAN ONE PIECE
            // Router exclusivo e independiente.
            // =========================================
            if (!ejecutado && onepiece.comandos.has(comando)) {
              const resultadoOnePiece = await onepiece(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoOnePiece !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // 🐉 CRIATURAS MITOLÓGICAS — API WIKIPEDIA
            // Router exclusivo e independiente.
            // =========================================
            if (!ejecutado && criatura.comandos.has(comando)) {
              const resultadoCriatura = await criatura(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoCriatura !== false) {
                ejecutado = true;
              }
            }

             const comandosNSFW = new Set([
               "phsearch",
               "sixnine",
               "culiar",
               "mamada",
               "boobjob",
               "leche",
               "paja",
               "follar",
               "footjob",
               "coger",
               "coger2",
               "grabboobs",
               "penetrar",
               "lickpussy",
               "rule34",
               "sexo",
               "nalgada",
               "suckboobs",
               "violar",
               "tijeras",
            ]);

             if (!ejecutado && comandosNSFW.has(comando)) {
              const resultadoNSFW = await nsfw(
                sock,
                chat,
                comando,
                args,
                id,
                msg
             );

              if (resultadoNSFW !== false) ejecutado = true;
           }

            // =========================================
            // 🎵 NOCHE DE LOCURA
            // Comando: .noche
            // Audio: multimedia/audio/NOCHE DE LOCURA.(mp3|m4a|aac|ogg)
            // =========================================
            if (!ejecutado && comando === "noche") {
              const carpetaAudioNoche = path.join(
                __dirname,
                "multimedia",
                "audio"
              );

              const archivosAudioNoche = [
                { nombre: "NOCHE DE LOCURA.mp3", mimetype: "audio/mpeg" },
                { nombre: "NOCHE DE LOCURA.m4a", mimetype: "audio/mp4" },
                { nombre: "NOCHE DE LOCURA.aac", mimetype: "audio/aac" },
                { nombre: "NOCHE DE LOCURA.ogg", mimetype: "audio/ogg" }
              ];

              const audioNoche = archivosAudioNoche
                .map(archivo => ({
                  ...archivo,
                  ruta: path.join(carpetaAudioNoche, archivo.nombre)
                }))
                .find(archivo => fs.existsSync(archivo.ruta));

              try {
                if (!audioNoche) {
                  await sock.sendMessage(chat, {
                    text:
                      "❌ No encuentro el audio de *NOCHE DE LOCURA*.\n\n" +
                      "Guárdalo en la carpeta `multimedia/audio/` con uno de estos nombres:\n" +
                      "• NOCHE DE LOCURA.mp3\n" +
                      "• NOCHE DE LOCURA.m4a\n" +
                      "• NOCHE DE LOCURA.aac\n" +
                      "• NOCHE DE LOCURA.ogg"
                  }, { quoted: msg });
                } else {
                  await sock.sendMessage(chat, {
                    text:
                      "🎵 *NOCHE DE LOCURA* 🎵\n\n" +
                      "🔥 ¡Dale play y disfruta!\n\n" +
                      "🎬 *Animación próximamente...* ❤️"
                  }, { quoted: msg });

                  await sock.sendMessage(chat, {
                    audio: { url: audioNoche.ruta },
                    mimetype: audioNoche.mimetype,
                    fileName: audioNoche.nombre,
                    ptt: false
                  }, { quoted: msg });
                }
              } catch (errorNoche) {
                console.error("❌ Error enviando NOCHE DE LOCURA:", errorNoche);
                await sock.sendMessage(chat, {
                  text: "❌ No pude enviar el audio de *NOCHE DE LOCURA*. Inténtalo de nuevo."
                }, { quoted: msg });
              }

              ejecutado = true;
            }

            // =========================================
            // 🎥 VÍDEO DE CORALINE
            // Archivo: multimedia/videos/coraline.mp4
            // Comando: .coraline
            // =========================================
            if (!ejecutado && comando === "coraline") {
              const archivoCoraline = path.join(
                __dirname,
                "multimedia",
                "videos",
                "coraline.mp4"
              );

              try {
                if (!fs.existsSync(archivoCoraline)) {
                  await sock.sendMessage(chat, {
                    text:
                      "❌ No encuentro el vídeo de Coraline.\n\n" +
                      "Comprueba que esté guardado en: multimedia/videos/coraline.mp4"
                  }, { quoted: msg });
                } else {
                  await sock.sendMessage(chat, {
                    video: fs.readFileSync(archivoCoraline),
                    mimetype: "video/mp4",
                    fileName: "coraline.mp4",
                    caption: "🖤 *CORALINE*\n\n⚡ TITANBOT"
                  }, { quoted: msg });
                }
              } catch (errorCoraline) {
                console.error("❌ Error enviando vídeo de Coraline:", errorCoraline);
                await sock.sendMessage(chat, {
                  text: "❌ No pude enviar el vídeo de Coraline. Inténtalo de nuevo."
                }, { quoted: msg });
              }

              await reaccionarAlComando(sock, chat, msg, comando);
              continue;
            }

            // =========================================
            // 🎬 TITANBOT MEDIA
            // Maneja únicamente los comandos multimedia.
            // =========================================
            if (!ejecutado) {
              const resultadoMultimedia = await multimedia.manejarMultimedia({
                sock,
                jid: chat,
                texto,
                quoted: msg
              });

              if (resultadoMultimedia) ejecutado = true;
            }

            // =========================================
            // 🎬 PELÍCULAS LEGALES (integrado en index.js)
            // Catálogo propio + búsqueda externa en Internet Archive.
            // Se muestran enlaces a la ficha de la fuente, no copias piratas.
            // =========================================
            if (!ejecutado && ["pelicula", "películas", "peliculas"].includes(comando)) {
              const consulta = args.join(" ").trim();
              const catalogoPeliculas = [
                { titulo: "Night of the Living Dead (1968)", tipo: "Terror clásico", url: "https://archive.org/details/night_of_the_living_dead" },
                { titulo: "His Girl Friday (1940)", tipo: "Comedia clásica", url: "https://archive.org/details/his_girl_friday" },
                { titulo: "The General (1926)", tipo: "Comedia / cine mudo", url: "https://archive.org/details/TheGeneral1926" }
              ];

              try {
                if (!consulta || ["ayuda", "menu", "menú"].includes(consulta.toLowerCase())) {
                  await sock.sendMessage(chat, {
                    text: `🎬 *TITANBOT — PELÍCULAS*\n\n` +
                      `Busca películas clásicas y material disponible legalmente.\n\n` +
                      `📌 Uso: ${config.prefijo}pelicula nombre\n` +
                      `📌 Ejemplo: ${config.prefijo}pelicula Nosferatu\n` +
                      `📚 Ver catálogo: ${config.prefijo}pelicula catalogo\n\n` +
                      `Los enlaces llevan a la fuente original. La disponibilidad y los derechos pueden variar según el título y el país.`
                  });
                } else if (["catalogo", "clásicas", "clasicas"].includes(consulta.toLowerCase())) {
                  const listado = catalogoPeliculas.map((p, i) => `${i + 1}. *${p.titulo}*\n   ${p.tipo}\n   ${p.url}`).join("\n\n");
                  await sock.sendMessage(chat, { text: `🎞️ *CATÁLOGO TITANBOT*\n\n${listado}\n\n⚠️ Comprueba la ficha y sus condiciones de uso antes de reproducir o redistribuir.` });
                } else {
                  const normalizar = (v) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
                  const coincidencias = catalogoPeliculas.filter(p => normalizar(p.titulo).includes(normalizar(consulta)));
                  let textoResultado = "";

                  if (coincidencias.length) {
                    textoResultado += "📚 *Coincidencias del catálogo TITANBOT*\n\n" +
                      coincidencias.map(p => `🎬 *${p.titulo}*\n${p.tipo}\n${p.url}`).join("\n\n") + "\n\n";
                  }

                  const url = new URL("https://archive.org/advancedsearch.php");
                  url.searchParams.set("q", `mediatype:movies AND title:(${consulta})`);
                  url.searchParams.set("fl[]", "identifier,title,year,description");
                  url.searchParams.append("fl[]", "mediatype");
                  url.searchParams.set("rows", "5");
                  url.searchParams.set("page", "1");
                  url.searchParams.set("output", "json");

                  const respuesta = await fetch(url.toString(), { headers: { "User-Agent": "TitanBot/1.0 (movie search)" } });
                  if (!respuesta.ok) throw new Error(`Internet Archive respondió ${respuesta.status}`);
                  const datos = await respuesta.json();
                  const docs = datos?.response?.docs || [];
                  if (docs.length) {
                    textoResultado += "🌐 *Resultados en Internet Archive*\n" +
                      docs.map((p, i) => {
                        const titulo = String(p.title || p.identifier || "Título sin nombre").replace(/[<>]/g, "");
                        const anio = p.year ? ` (${p.year})` : "";
                        const ficha = `https://archive.org/details/${encodeURIComponent(p.identifier)}`;
                        return `${i + 1}. *${titulo}${anio}*\n${ficha}`;
                      }).join("\n\n");
                    textoResultado += "\n\nℹ️ Estos son resultados de búsqueda, no una garantía automática de dominio público. Revisa los derechos indicados en cada ficha.";
                  }

                  if (!textoResultado) {
                    textoResultado = `😕 No encontré coincidencias para *${consulta}*. Prueba con otro título o usa ${config.prefijo}pelicula catalogo.`;
                  }
                  await sock.sendMessage(chat, { text: `🎬 *BÚSQUEDA DE PELÍCULAS*\nConsulta: ${consulta}\n\n${textoResultado}` });
                }
                ejecutado = true;
              } catch (error) {
                console.error("Error en .pelicula:", error);
                await sock.sendMessage(chat, { text: `⚠️ No pude consultar la fuente externa en este momento. Puedes intentar más tarde o usar ${config.prefijo}pelicula catalogo.` });
                ejecutado = true;
              }
            }

            // =========================================
            // 🤖 VIDA PROPIA
            // =========================================
            if (!ejecutado && ["vidapropia", "vida-propia", "vidatitan"].includes(comando)) {
              ejecutado = await vidaPropia(sock, chat, comando, args, id, msg);
            }

            // =========================================
            // 🎵 PLAY: ejecutar solo si el comando es play
            // Evita que intercepte dulce, susto u otros comandos.
            // =========================================
            if (!ejecutado && comando === "play") {
              const resultadoPlay = await play(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoPlay !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // 🎵 TIKTOK STALK — CONSULTA DE PERFILES
            // =========================================
            if (!ejecutado && comando === "tiktokstalk") {
              const resultadoTikTok = await tiktokstalk(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoTikTok !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // 🔒 ENRUTAMIENTO EXCLUSIVO DE COMANDOS
            // Cada módulo recibe únicamente sus propios comandos.
            // Esto evita que CARTAS, CASAR, DUELO o BATALLAS
            // respondan a comandos pertenecientes a otro módulo.
            // =========================================
            const comandosCasar = new Set([
              "casar",
              "aceptar",
              "rechazar",
              "divorcio",
              "matrimonio",
              "pareja"
            ]);

            const comandosBatallas = new Set([
              "batallas",
              "combate"
            ]);

            // =========================================
            // ⚔️ TITAN WAR — PRIORIDAD EXCLUSIVA
            // Sus comandos se procesan antes del módulo
            // antiguo de batallas para evitar colisiones.
            // =========================================
            if (!ejecutado && clanes.comandos.has(comando)) {
              const resultadoClanes = await clanes(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );
              ejecutado = resultadoClanes !== false;
            }


            // ==========================================
            // 💍 MATRIMONIO - PROPIETARIO EXCLUSIVO
            // ==========================================
            // Casar se procesa antes que los módulos generales.
            // Así sus comandos no pueden ser capturados por otro módulo.
            if (!ejecutado && comandosCasar.has(comando)) {
              const resultado = await casar(
                sock,
                chat,
                comando,
                args,
                idOwner,
                esGrupo,
                esAdmin,
                msg
              );

              if (resultado !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // 👹 BOSS IA
            // =========================================

            // BOSS recibe los mensajes normales desde el bloque "__libre__"
            // de arriba. Aquí solo debe recibir sus comandos administrativos,
            // nunca todos los comandos del bot.
            if (
              !ejecutado &&
              ["boss", "bossfin", "bossestado"].includes(comando)
            ) {
              const resultado = await boss(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultado !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // ⚖️ TÉRMINOS Y CRÉDITOS DE TITANBOT
            // =========================================
            if (!ejecutado && ["terminos", "terms", "licencia"].includes(comando)) {
              const resultadoTerminos = await terminos(sock, chat, comando, args, id, msg);
              if (resultadoTerminos !== false) ejecutado = true;
            }

            // =========================================
            // 🎮 ROBLOX - CONSULTAS DE PERFILES Y JUEGOS
            // =========================================
            if (
              !ejecutado &&
              [
                "roblox",
                "robloxavatar",
                "robloxid",
                "robloxamigos",
                "robloxjuegos",
                "robloxgrupo",
                "robloxjuego"
              ].includes(comando)
            ) {
              const resultadoRoblox = await roblox(sock, chat, comando, args, id, msg);
              if (resultadoRoblox !== false) ejecutado = true;
            }

            // =========================================
            // ⚔️ CLASH ROYALE - PERFILES, CARTAS Y CLANES
            // =========================================
            if (
              !ejecutado &&
              ["crperfil", "crcopas", "crcartas", "crmazo", "crbatallas", "crclan", "crmiembros", "crestadisticas", "crranking", "crcomparar"].includes(comando)
            ) {
              const resultadoClashRoyale = await clashroyale(sock, chat, comando, args, id, msg);
              if (resultadoClashRoyale !== false) ejecutado = true;
            }

            // =========================================
            // 🛡️ ANTIVIRUS DE ENLACES (VirusTotal)
            // =========================================
            if (!ejecutado && comando === "antivirus") {
              const resultadoAntivirus = await antivirus(sock, chat, args);
              if (resultadoAntivirus !== false) ejecutado = true;
            }

            // =========================================
            // INICIO
            // =========================================

            if (!ejecutado) {

              const resultado =
                await inicio(
                  sock,
                  chat,
                  comando,
                  args,
                  id,
                  esGrupo,
                  esAdmin
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }


            // =========================================
            // USUARIO
            // =========================================

            if (!ejecutado) {

              const resultado =
                await usuario(
                  sock,
                  chat,
                  comando,
                  args,
                  id
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }


            // =========================================
            // 🎵 ADIVINA MUSICAL
            // Usa grabaciones con licencia abierta verificable.
            // =========================================
            if (!ejecutado && adivinaMusical.comandos.has(comando)) {
              const resultadoAdivina = await adivinaMusical.manejar({
                sock, chat, comando, args, id, msg
              });
              if (resultadoAdivina !== false) ejecutado = true;
            }

            // =========================================
            // 🎮 NUEVOS JUEGOS TITANBOT
            // .adivina sigue reservado para el juego musical.
            // =========================================
            if (!ejecutado) {
              const resultado = await piedraPapelTijera(sock, chat, comando, args, id, msg);
              if (resultado !== false) ejecutado = true;
            }
            if (!ejecutado) {
              const resultado = await adivinaNumero(sock, chat, comando, args, id, msg);
              if (resultado !== false) ejecutado = true;
            }
            if (!ejecutado) {
              const resultado = await reto(sock, chat, comando, args, id, msg);
              if (resultado !== false) ejecutado = true;
            }

            // =========================================
            // ECONOMÍA
            // =========================================

            if (!ejecutado) {

              const resultado =
                await economia(
                  sock,
                  chat,
                  comando,
                  args,
                  id,
                  msg
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }
            
            // =========================================
            // 🎯 MISIONES
            // =========================================

            if (!ejecutado) {

             const resultado = await misiones(
               sock,
               chat,
               comando,
               args,
               id,
               msg
             );

             if (resultado) {
              ejecutado = true;
            }

          }


            // =========================================
            // JUEGOS
            // =========================================

            if (!ejecutado) {

              const resultado =
                await juegos(
                  sock,
                  chat,
                  comando,
                  args,
                  id
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }
            
            // =========================================
            // 🎰 RULETA
            // =========================================

            if (!ejecutado) {
             const resultado = await ruleta(
               sock,
               chat,
               comando,
               args,
               id,
               msg
             );

             if (resultado) {
              ejecutado = true;
             }
          }
            
           // =========================================
           // 🎭 PERSONALIDAD
           // =========================================

           if (!ejecutado) {

           const resultado = await personalidad(
             sock,
             chat,
             comando,
             args,
             id,
             msg
           );

           if (resultado) {
            ejecutado = true;
         }

     }

                      
           // =========================================
           // 🎭 ROLEPLAY
          // =========================================

          if (!ejecutado) {
           const resultado = await roleplay(
             sock,
             chat,
             comando,
             args,
             id,
             msg
          );

       if (resultado) {
       ejecutado = true;
      }
 
    } 
        // =========================================
        // ⚔️ BATALLAS
        // =========================================

        if (!ejecutado && comandosBatallas.has(comando)) {
         const resultado = await batallas(
           sock,
           chat,
           comando,
           args,
           id,
           msg
        );

        if (resultado) {
         ejecutado = true;
        }
     }

            // =========================================
            // DIVERSIÓN
            // =========================================

            if (!ejecutado) {

             const resultado =
               await diversion(
                 sock,
                 chat,
                 comando,
                 args,
                 idOwner,
                 msg
               );

            if (resultado) {
            ejecutado = true;
          }

        }

            // =========================================
            // 🌑 MAGICKA MÁXIMA — COMANDO EXCLUSIVO
            // =========================================
            if (!ejecutado && ["magicka", "magi"].includes(comando)) {
              const resultadoMagicka = await magicka(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              // Reservar estos comandos para MAGICKA MÁXIMA.
              ejecutado = resultadoMagicka !== false;
            }

            // =========================================
            // 📚 MANGAS — ANIList API
            // Módulo independiente; no modifica el sistema Anime.
            // =========================================
            if (!ejecutado && mangas.comandos.has(comando)) {
              const resultadoMangas = await mangas(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoMangas !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // ANIME
            // =========================================

            // Los comandos de CARTAS tienen prioridad exclusiva.
            // Así .s/.w/.coleccion/etc. nunca pasan por anime.
            if (!ejecutado && !comandosCartas.has(comando)) {

              const resultado =
                await anime(
                  sock, 
                  chat, 
                  comando, 
                  args, 
                  id,
                  msg
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }

            
            // =========================================
            // GRUPOS
            // =========================================

             if (!ejecutado) {
              const resultado = await grupos(
                 sock,
                 chat,
                 comando,
                 args,
                 id,
                 esGrupo,
                 esAdmin,
                 msg
               );

               if (resultado) {
                 ejecutado = true;
                }
             }


            // ========================================
            // 🎵 COMANDO PLAY
           // ========================================

           if (!ejecutado && comando === "play") {
            const resultado = await play(
              sock,
              chat,
              comando,
              args,
              id,
              msg
            );

            if (resultado !== false) {
             ejecutado = true;
          }
       }


            // ========================================
            // EVENTOS DEL GRUPO
           // ========================================

           if (!ejecutado) {
            const resultado = await eventos(
               sock,
               msg,
               comando,
               args
             );

             if (resultado !== false) {
              ejecutado = true;
            }
        }

            // ========================================
            // STICKER
           // ========================================

           if (!ejecutado) {
            const comandosSticker = [
              "sticker",
              "stickertexto",
              "toimg",
              "take"
           ];

           if (comandosSticker.includes(comando)) {
                  const resultado = await sticker(
                    sock,
                    msg,
                    comando,
                    args
                 );

                 if (resultado !== false) {
                 ejecutado = true;
              }
           }
        }
            // =========================================
           // 📖 HISTORIA
           // =========================================

           if (!ejecutado) {

            const resultado = await historia(
              sock,
              chat,
              comando,
              args,
              id,
              msg
            );

            if (resultado) {
             ejecutado = true;
          }

       }
            
          // =========================================
          // 👑 RANKING PREMIUM
          // =========================================

          if (!ejecutado) {

           const resultado = await 
             rankingpremium(
             sock,
             chat,
             comando,
             args,
             id,
             msg
           );

           if (resultado) {
            ejecutado = true;
          }

       }
            // =========================================
            // 🐾 RACHA
            // =========================================

            if (!ejecutado) {

             const resultado = await racha(
               sock,
               chat,
               comando,
               args,
               id,
               msg
            );

            if (resultado) {
             ejecutado = true;
           }

        }
            // =========================================
            // 🎖️ TÍTULOS
            // =========================================

            if (!ejecutado) {

            const resultado = await titulos(
              sock,
              chat,
              comando,
              args,
              id,
              msg
           );

           if (resultado) {
            ejecutado = true;
          }

        }
            
         // =========================================
         // 🏆 EJÉRCITO DORADO
         // =========================================

         if (!ejecutado) {

          const resultado = await ejercito(
            sock,
            chat,
            comando,
            args,
            id,
            msg
          );

          if (resultado) {
           ejecutado = true;
          }
       }
            
            // =========================================
            // HERRAMIENTAS
            // =========================================

            if (!ejecutado) {

              const resultado =
                await herramientas(
                  sock,
                  chat,
                  comando,
                  args,
                  id
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }
            

            // =========================================
            // AJUSTES
            // =========================================

            if (!ejecutado) {

              const resultado =
                await ajustes(
                  sock,
                  chat,
                  comando,
                  args,
                  id,
                  esGrupo,
                  esAdmin
                );


              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }


            // =========================================
            // OWNER
            // =========================================

            if (!ejecutado) {

              const resultado =
                await owner(
                  sock,
                  chat,
                  comando,
                  args,
                  idOwner,
                  msg
                );

              if (
                resultado !== false
              ) {

                ejecutado = true;

              }

            }

               
              // =========================================
              // 🐾 SISTEMA COMPLETO DE MASCOTAS
              // =========================================

              if (
                !ejecutado &&
                [
                  "mascota",
                  "crearmascota",
                  "alimentar",
                  "jugar",
                  "bañar",
                  "banar",
                  "dormir",
                  "estado",
                  "evolucionar",
                  "tienda",
                  "comprar",
                  "inventario"
                ].includes(comando)
              ) {
                const resultado =
                  await mascotaCommand.ejecutarMascota(
                    sock,
                    chat,
                    comando,
                    args,
                    id,
                    msg
                  );

                if (resultado) {
                  ejecutado = true;
                }
              }

            
            // =========================================
            // 🏝️ ISLA
            // =========================================

            if (!ejecutado) {

              const resultado = await isla(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultado) {
                ejecutado = true;
              }

            }


               // =========================================
              // 🏆 TEMPORADA TITAN
               // =========================================

               if (!ejecutado) {

               const resultado = await temporada(
                 sock,
                 chat,
                 comando,
                 args,
                 id,
                 msg
              );

              if (resultado) {
              ejecutado = true;
            }

         }

            
               // =========================================
            // 📕 LIBRO PROHIBIDO
            // Solo este módulo procesa sus propios comandos.
            // =========================================

            const comandosLibro = new Set([
              "libro",
              "hechizo",
              "ojo",
              "invocar",
              "maldicion",
              "maldición",
              "proteccion",
              "protección",
              "ritual"
            ]);

            if (!ejecutado && comandosLibro.has(comando)) {
              const resultadoLibro = await libro(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              // Si el comando pertenece al Libro, no permitir que otro
              // módulo lo vuelva a procesar, aunque devuelva undefined.
              ejecutado = resultadoLibro !== false;
            }

            // =========================================
            // 🎃 HALLOWEEN
            // Solo se llama con comandos reconocidos por Halloween.
            // "maldicion" e "invocar" quedan reservados para Libro Prohibido.
            // =========================================

            const comandosHalloween = new Set([
              "dulce",
              "susto",
              "asustar",
              "comer",
              "suspiro",
              "lunaroja",
              "morder",
              "elegancia",
              "gifbailar",
              "gifinvocar",
              "alascelestiales",
              "magiaarcana",
              "estallidoluminoso",
              "portaloscuro",
              "auraescarlata",
              "danzaastral",
              "espadaenergetica",
              "llamainterior",
              "bastonmagico"
            ]);

            if (!ejecutado && comandosHalloween.has(comando)) {
              const resultadoHalloween = await halloween(
                sock,
                chat,
                comando,
                args,
                id,
                msg
              );

              if (resultadoHalloween !== false) {
                ejecutado = true;
              }
            }

            // =========================================
            // DESCONOCIDO
            // Tarjeta visual con foto circular y verificación.
            // =========================================

            if (!ejecutado) {
              const nombreUsuario = String(msg.pushName || "Usuario").slice(0, 60);
              let fotoPerfil = null;

              try {
                const jidPerfil = idOwner || id;
                if (jidPerfil && typeof sock.profilePictureUrl === "function") {
                  const fotoUrl = await sock.profilePictureUrl(jidPerfil, "image");
                  if (fotoUrl && typeof fetch === "function") {
                    const respuestaFoto = await fetch(fotoUrl);
                    if (respuestaFoto.ok) {
                      fotoPerfil = Buffer.from(await respuestaFoto.arrayBuffer());
                    }
                  }
                }
              } catch (errorFoto) {
                console.log("⚠️ No se pudo obtener la foto del usuario:", errorFoto?.message || errorFoto);
              }

              const textoError = `❌ Ese comando no existe.\n\nUsa *${config.prefijo}menu* para ver todos los comandos disponibles.`;

              try {
                if (fotoPerfil) {
                  const sharp = require("sharp");
                  const ancho = 1000;
                  const alto = 1250;
                  const radio = 145;
                  const fotoCircular = await sharp(fotoPerfil)
                    .resize(radio * 2, radio * 2, { fit: "cover", position: "centre" })
                    .composite([{
                      input: Buffer.from(
                        `<svg width="${radio * 2}" height="${radio * 2}"><circle cx="${radio}" cy="${radio}" r="${radio}" fill="white"/></svg>`
                      ),
                      blend: "dest-in"
                    }])
                    .png()
                    .toBuffer();

                  const nombreSeguro = nombreUsuario
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&apos;");

                  const menuSeguro = String(config.prefijo || ".")
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;");

                  const svg = `
                    <svg width="${ancho}" height="${alto}" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stop-color="#090711"/>
                          <stop offset="55%" stop-color="#17102b"/>
                          <stop offset="100%" stop-color="#08070e"/>
                        </linearGradient>
                        <linearGradient id="line" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stop-color="#6d35c7"/>
                          <stop offset="50%" stop-color="#c18aff"/>
                          <stop offset="100%" stop-color="#6d35c7"/>
                        </linearGradient>
                        <filter id="glow"><feGaussianBlur stdDeviation="18"/></filter>
                      </defs>
                      <rect width="1000" height="1250" rx="52" fill="url(#bg)"/>
                      <circle cx="500" cy="210" r="190" fill="#7438bd" opacity=".20" filter="url(#glow)"/>
                      <path d="M55 70 H945 M55 1180 H945" stroke="url(#line)" stroke-width="3" opacity=".9"/>
                      <rect x="38" y="38" width="924" height="1174" rx="38" fill="none" stroke="#8d5bd0" stroke-width="2" opacity=".55"/>
                      <text x="500" y="105" text-anchor="middle" fill="#cda8ff" font-size="30" font-family="Arial" letter-spacing="8" font-weight="bold">OERILYDE</text>
                      <text x="500" y="155" text-anchor="middle" fill="#8f7ba9" font-size="18" font-family="Arial" letter-spacing="5">SISTEMA DE IDENTIDAD</text>
                      <circle cx="500" cy="340" r="158" fill="#9c65e8" opacity=".22"/>
                      <circle cx="500" cy="340" r="151" fill="none" stroke="#c18aff" stroke-width="7"/>
                      <text x="500" y="570" text-anchor="middle" fill="#ffffff" font-size="46" font-family="Arial" font-weight="bold">${nombreSeguro}</text>
                      <circle cx="355" cy="645" r="10" fill="#20d878"/>
                      <text x="500" y="658" text-anchor="middle" fill="#4ce69a" font-size="30" font-family="Arial" font-weight="bold" letter-spacing="5">VERIFICADO</text>
                      <rect x="100" y="735" width="800" height="2" fill="url(#line)" opacity=".8"/>
                      <text x="500" y="825" text-anchor="middle" fill="#ff5b72" font-size="38" font-family="Arial" font-weight="bold">COMANDO NO ENCONTRADO</text>
                      <text x="500" y="900" text-anchor="middle" fill="#f4efff" font-size="30" font-family="Arial">Ese comando no existe.</text>
                      <text x="500" y="990" text-anchor="middle" fill="#b9a9d1" font-size="26" font-family="Arial">Usa el menú para ver los comandos</text>
                      <text x="500" y="1035" text-anchor="middle" fill="#b9a9d1" font-size="26" font-family="Arial">disponibles de TITANBOT.</text>
                      <rect x="310" y="1090" width="380" height="62" rx="31" fill="#28183f" stroke="#9861d7" stroke-width="2"/>
                      <text x="500" y="1131" text-anchor="middle" fill="#d9b8ff" font-size="25" font-family="Arial" font-weight="bold">${menuSeguro}menu</text>
                    </svg>`;

                  const tarjeta = await sharp(Buffer.from(svg))
                    .composite([{ input: fotoCircular, left: ancho / 2 - radio, top: 340 - radio }])
                    .png()
                    .toBuffer();

                  await sock.sendMessage(chat, { image: tarjeta }, { quoted: msg });
                } else {
                  await sock.sendMessage(chat, { text: `✅ *VERIFICACIÓN*\n\n${textoError}` }, { quoted: msg });
                }
              } catch (errorTarjeta) {
                console.log("⚠️ No se pudo generar la tarjeta de verificación:", errorTarjeta?.message || errorTarjeta);
                await sock.sendMessage(chat, { text: `✅ *VERIFICACIÓN*\n\n${textoError}` }, { quoted: msg });
              }


            } else {
              // Reacción personalizada para cualquier comando reconocido,
              // incluso los que se añadan después mediante nuevos módulos.
              await reaccionarAlComando(sock, chat, msg, comando);
            }

          }

        } catch (error) {

          console.log(
            "❌ Error procesando mensaje:",
  error
          );

        }

      }
    );
    
    // =================================================
    // 🎉 BIENVENIDA / DESPEDIDA + ALERTAS DE ADMINISTRACIÓN
    // Un único listener para evitar mensajes duplicados.
    // =================================================
    sock.ev.on("group-participants.update", async ({ id: grupoId, participants, action, author }) => {
      try {
        registrarGrupo(grupoId);

        // Se conserva el sistema existente de alertas de administradores.
        await administracion.alertarCambioAdmin(sock, grupoId, participants, action);

        // Mensajes de entrada/salida con foto de perfil real.
        await bienvenida.procesarEvento(sock, {
          id: grupoId,
          participants,
          action,
          author,
          // Consume la marca que registra el comando .kick.
          // Así se distingue una expulsión del bot de una salida voluntaria.
          esExpulsionKick: (participante) =>
            grupos.consumirExpulsionKick(grupoId, participante)
        });
      } catch (error) {
        console.log("❌ Error en eventos de participantes:", error?.message || error);
      }
    });

  } catch (error) {

    console.log(
      "❌ Error iniciando TitanBot:",
      error
    );

    iniciando = false;

    // Si este intento falló, dejamos el estado listo para que el
    // siguiente intento sea controlado por el mismo backoff.
    if (sockActual?.__titanGeneration === miGeneracion) {
      sockActual = null;
    }

    estado =
      "🔴 Error iniciando el bot";

    programarReconexión("error al iniciar");

  }

}


// =====================================================
// ERROR GENERAL
// =====================================================

process.on(
  "uncaughtException",
  error => {

    console.log(
      "❌ Error no controlado:",
      error
    );

  }
);

process.on(
  "unhandledRejection",
  error => {

    console.log(
      "❌ Promesa rechazada:",
      error
    );

  }
);


// =====================================================
// INICIAR
// =====================================================

iniciarBot();
