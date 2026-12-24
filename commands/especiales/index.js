const modules = {
  ship: require("./ship"), meme: require("./meme"), crush: require("./crush"),
  personalidad: require("./personalidad"), iq: require("./iq"), torneo: require("./torneo"),
  confesion: require("./confesion"), subasta: require("./subasta"), adivinafoto: require("./adivinafoto"),
  pasaporte: require("./pasaporte"), identidad: require("./identidad"), expediente: require("./expediente"),
  definir: require("./definir"), moneda: require("./moneda"), ia: require("./ia")
};
const commands = new Set(Object.keys(modules));
async function manejar(sock, chat, comando, args, id, msg) {
  if (!commands.has(comando)) return false;
  const result = await modules[comando](sock, chat, comando, args, id, msg);
  return result !== false;
}
manejar.comandos = commands;
module.exports = manejar;
