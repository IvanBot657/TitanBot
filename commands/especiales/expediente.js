const { mentionIds, sender, nameFrom, avatar, sendText, read } = require("./_util");
const sharp = require("sharp");
module.exports = async (sock, chat, comando, args, id, msg) => {
  if (comando !== "expediente") return false;
  const u = mentionIds(msg)[0] || sender(msg);
  const torneo = read("torneos.json", {})[chat];
  const confesiones = read("confesiones.json", []);
  const wins = torneo?.stats?.[u]?.wins || 0;
  const losses = torneo?.stats?.[u]?.losses || 0;
  const photo = await avatar(sock, u);
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const svg = `<svg width="900" height="620"><rect width="900" height="620" rx="28" fill="#20242b"/><rect x="20" y="20" width="860" height="580" rx="22" fill="none" stroke="#d6a84f" stroke-width="6"/><text x="450" y="80" text-anchor="middle" fill="#f0c66e" font-size="46" font-weight="bold">TITANBOT • EXPEDIENTE</text><text x="360" y="180" fill="white" font-size="38" font-weight="bold">${esc(nameFrom(u))}</text><text x="360" y="235" fill="#f0c66e" font-size="26">ID: ${esc(u.split("@")[0])}</text><text x="360" y="320" fill="white" font-size="28">🏆 Victorias: ${wins}</text><text x="360" y="370" fill="white" font-size="28">☠️ Derrotas: ${losses}</text><text x="360" y="420" fill="white" font-size="26">🤫 Confesiones del grupo: ${confesiones.filter(x => x.chat === chat).length}</text><text x="360" y="475" fill="white" font-size="26">📍 Torneo: ${esc(torneo?.estado || "Sin registro")}</text><text x="450" y="560" text-anchor="middle" fill="#f0c66e" font-size="22">FICTICIO • GENERADO PARA ENTRETENIMIENTO</text></svg>`;
  const layers = [{ input: Buffer.from(svg) }];
  if (photo) layers.push({ input: await sharp(photo).resize(220, 260).png().toBuffer(), left: 85, top: 190 });
  const image = await sharp({ create: { width: 900, height: 620, channels: 4, background: "#20242b" } }).composite(layers).png().toBuffer();
  await sock.sendMessage(chat, { image, caption: `📁 Expediente ficticio de @${nameFrom(u)}`, mentions: [u] });
  return true;
};
