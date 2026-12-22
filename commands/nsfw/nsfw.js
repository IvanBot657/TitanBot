
const fs = require("fs");
const path = require("path");

const carpeta = __dirname;
const comandos = new Map();

function cargarComandos() {
  comandos.clear();

  const archivos = fs.readdirSync(carpeta)
    .filter(archivo =>
      archivo.endsWith(".js") &&
      archivo !== "nsfw.js"
    );

  for (const archivo of archivos) {
    const nombre = archivo
      .replace(/^nsfw-/, "")
      .replace(/\.js$/, "")
      .toLowerCase();

    console.log(`[NSFW] Archivo encontrado: ${nombre}`);
  }
}

cargarComandos();

module.exports = async (sock, chat, comando, args, id, msg) => {
  console.log(`[NSFW] Comando recibido: ${comando}`);

  return false;
};
