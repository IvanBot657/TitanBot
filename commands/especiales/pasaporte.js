const { mentionIds, sender, nameFrom, avatar, pick, sendText } = require("./_util");
const sharp = require("sharp");
module.exports = async (sock, chat, comando, args, id, msg) => {
  if (comando !== "pasaporte") return false;
  const u = mentionIds(msg)[0] || sender(msg);
  const country = pick(["Colombia 🇨🇴", "Japón 🇯🇵", "Canadá 🇨🇦", "Italia 🇮🇹", "Brasil 🇧🇷", "España 🇪🇸"]);
  const photo = await avatar(sock, u);
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const svg = `<svg width="900" height="560"><rect width="900" height="560" rx="30" fill="#123b32"/><rect x="18" y="18" width="864" height="524" rx="24" fill="none" stroke="#d8c58a" stroke-width="7"/><text x="450" y="80" text-anchor="middle" font-size="46" font-weight="bold" fill="#f4e6b5">TITANBOT • PASAPORTE</text><text x="370" y="205" font-size="30" fill="white">TITULAR</text><text x="370" y="260" font-size="43" font-weight="bold" fill="white">${esc(nameFrom(u))}</text><text x="370" y="335" font-size="28" fill="#f4e6b5">NACIONALIDAD</text><text x="370" y="380" font-size="34" fill="white">${esc(country)}</text><text x="370" y="455" font-size="25" fill="white">N.º TB-${u.replace(/\D/g, "").slice(-8)}</text><text x="450" y="510" text-anchor="middle" font-size="22" fill="#f4e6b5">DOCUMENTO FICTICIO • NO OFICIAL</text></svg>`;
  const layers = [{ input: Buffer.from(svg) }];
  if (photo) layers.push({ input: await sharp(photo).resize(220, 260).png().toBuffer(), left: 85, top: 170 });
  const image = await sharp({ create: { width: 900, height: 560, channels: 4, background: "#123b32" } }).composite(layers).png().toBuffer();
  await sock.sendMessage(chat, { image, caption: `🛂 Pasaporte ficticio de @${nameFrom(u)}`, mentions: [u] });
  return true;
};
