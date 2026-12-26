const { mentionIds, sender, nameFrom, avatar, read } = require("./_util");

module.exports = async (sock, chat, comando, args, id, msg) => {
  if (comando !== "expediente") return false;

  const u = mentionIds(msg)[0] || sender(msg);
  const torneo = read("torneos.json", {})[chat];
  const confesiones = read("confesiones.json", []);
  const wins = torneo?.stats?.[u]?.wins || 0;
  const losses = torneo?.stats?.[u]?.losses || 0;
  const totalConfesiones = Array.isArray(confesiones)
    ? confesiones.filter(x => x?.chat === chat).length
    : 0;

  const nombre = nameFrom(u);
  const texto =
    `╭━━━『 📂 TITANBOT 』━━━╮\n` +
    `       *EXPEDIENTE DE USUARIO*\n\n` +
    `👤 *Nombre:* ${nombre}\n` +
    `🆔 *ID:* ${u.split("@")[0]}\n\n` +
    `╭─〔 🏆 ESTADÍSTICAS 〕\n` +
    `│ 🏆 Victorias: ${wins}\n` +
    `│ ☠️ Derrotas: ${losses}\n` +
    `│ 🗣️ Confesiones: ${totalConfesiones}\n` +
    `│ ⚔️ Torneo: ${torneo?.estado || "Sin registro"}\n` +
    `╰────────────────\n\n` +
    `╰━━━『 TITANBOT ⚡ 』━━━╯`;

  let photo = null;
  try {
    photo = await avatar(sock, u);
  } catch (_) {}

  if (photo) {
    await sock.sendMessage(chat, {
      image: photo,
      caption: texto,
      mentions: [u]
    });
  } else {
    await sock.sendMessage(chat, {
      text: texto,
      mentions: [u]
    });
  }

  return true;
};
