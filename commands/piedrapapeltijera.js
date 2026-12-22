"use strict";
const fs = require("fs");
const path = require("path");
const DB = path.join(__dirname, "..", "database", "piedrapapeltijera.json");
const opciones = ["piedra", "papel", "tijera"];
function leer() {
  try { return JSON.parse(fs.readFileSync(DB, "utf8")); }
  catch { return {}; }
}
function guardar(data) {
  fs.mkdirSync(path.dirname(DB), { recursive: true });
  const tmp = DB + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB);
}
function normalizar(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }
async function manejar(sock, chat, comando, args = [], id, msg) {
  if (!["piedrapapeltijera", "ppt", "ppttop"].includes(comando)) return false;
  if (comando === "ppttop") {
    const db = leer();
    const top = Object.entries(db).sort((a,b) => (b[1].victorias||0)-(a[1].victorias||0)).slice(0,10);
    const texto = top.length ? top.map(([uid,x],i)=>`${i+1}. @${uid.split("@")[0]} — ${x.victorias||0} victorias`).join("\n") : "Aún no hay partidas registradas.";
    return sock.sendMessage(chat, { text: `🏆 *TOP PIEDRA, PAPEL O TIJERA*\n\n${texto}`, mentions: top.map(([uid])=>uid) }, { quoted: msg });
  }
  const jugada = normalizar(args[0]);
  if (!["piedra","papel","tijera"].includes(jugada)) return sock.sendMessage(chat, { text: "✊ *PIEDRA, PAPEL O TIJERA*\n\nUsa: .piedrapapeltijera piedra\nOpciones: piedra, papel o tijera.\nConsulta el ranking con .ppttop" }, { quoted: msg });
  const bot = opciones[Math.floor(Math.random()*3)];
  const resultado = jugada === bot ? "empates" : ((jugada === "piedra" && bot === "tijera") || (jugada === "papel" && bot === "piedra") || (jugada === "tijera" && bot === "papel")) ? "victorias" : "derrotas";
  const db = leer();
  if (!db[id]) db[id] = { victorias: 0, derrotas: 0, empates: 0 };
  db[id][resultado] = (db[id][resultado] || 0) + 1;
  guardar(db);
  const etiqueta = { victorias: "🏆 ¡Ganaste!", derrotas: "😅 Gané esta ronda.", empates: "🤝 ¡Empate!" }[resultado];
  return sock.sendMessage(chat, { text: `✊ *PIEDRA, PAPEL O TIJERA*\n\nTú: ${jugada}\nTITANBOT: ${bot}\n\n${etiqueta}\n\n📊 Tu marcador: ${db[id].victorias} victorias · ${db[id].derrotas} derrotas · ${db[id].empates} empates` }, { quoted: msg });
}
module.exports = manejar;
