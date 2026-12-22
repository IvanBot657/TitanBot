"use strict";
const fs = require("fs");
const path = require("path");
const DB = path.join(__dirname, "..", "database", "adivinanumero.json");
const sesiones = new Map();
function leer() { try { return JSON.parse(fs.readFileSync(DB, "utf8")); } catch { return {}; } }
function guardar(db) { fs.mkdirSync(path.dirname(DB), { recursive: true }); const tmp=DB+".tmp"; fs.writeFileSync(tmp, JSON.stringify(db,null,2)); fs.renameSync(tmp,DB); }
async function manejar(sock, chat, comando, args = [], id, msg) {
  if (!["adivinanumero", "intento", "cancelaradivinanumero"].includes(comando)) return false;
  if (comando === "adivinanumero") {
    if (sesiones.has(chat)) return sock.sendMessage(chat,{text:"🔢 Ya hay una partida activa. Usa .intento número o .cancelaradivinanumero."},{quoted:msg});
    const secreto = Math.floor(Math.random()*100)+1;
    const sesion={secreto,intentos:0,creador:id,timer:null}; sesiones.set(chat,sesion);
    sesion.timer=setTimeout(()=>{ if(sesiones.get(chat)===sesion){ sesiones.delete(chat); sock.sendMessage(chat,{text:`⏰ Se acabó el tiempo. El número era *${secreto}*.`}).catch(()=>{}); } }, 180000);
    return sock.sendMessage(chat,{text:"🔢 *ADIVINA EL NÚMERO*\n\nEstoy pensando en un número del 1 al 100.\nEnvía: *.intento 50*\nTienes 3 minutos. ¡Suerte!"},{quoted:msg});
  }
  if (comando === "cancelaradivinanumero") {
    const s=sesiones.get(chat); if(!s) return sock.sendMessage(chat,{text:"No hay una partida activa."},{quoted:msg});
    clearTimeout(s.timer); sesiones.delete(chat);
    return sock.sendMessage(chat,{text:`🛑 Partida cancelada. El número era *${s.secreto}*.`},{quoted:msg});
  }
  const s=sesiones.get(chat); if(!s) return sock.sendMessage(chat,{text:"No hay partida activa. Escribe .adivinanumero para comenzar."},{quoted:msg});
  const n=Number(args[0]); if(!Number.isInteger(n)||n<1||n>100) return sock.sendMessage(chat,{text:"Escribe un número entero del 1 al 100. Ejemplo: .intento 42"},{quoted:msg});
  s.intentos++;
  if(n===s.secreto){
    clearTimeout(s.timer); sesiones.delete(chat);
    const db=leer(); db[id]=db[id]||{aciertos:0,intentos:0}; db[id].aciertos=(db[id].aciertos||0)+1; db[id].intentos=(db[id].intentos||0)+s.intentos; guardar(db);
    return sock.sendMessage(chat,{text:`🎉 *¡ACERTASTE!*\n\nEl número era *${s.secreto}*.\nIntentos: ${s.intentos}\nAciertos acumulados: ${db[id].aciertos}` ,mentions:[id]},{quoted:msg});
  }
  return sock.sendMessage(chat,{text:`${n<s.secreto?"⬆️ ¡Más alto!":"⬇️ ¡Más bajo!"}\nIntentos: ${s.intentos}`},{quoted:msg});
}
module.exports=manejar;
