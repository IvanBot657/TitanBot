const { mentionIds, sender, nameFrom, avatar } = require("./_util");
const sharp = require("sharp");

module.exports = async (sock, chat, comando, args, id, msg) => {
  if (comando !== "identidad") return false;

  const u = mentionIds(msg)[0] || sender(msg);
  const nombre = String(nameFrom(u) || "Usuario").slice(0, 24);
  const numero = String(u).split("@")[0];
  const idCorto = numero.replace(/\D/g, "").slice(-8) || "00000000";

  const esc = (valor) => String(valor).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  }[c]));

  let foto = null;
  try {
    foto = await avatar(sock, u);
  } catch (_) {
    foto = null;
  }

  const svg = `
  <svg width="1000" height="620" viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#080D1B"/>
        <stop offset="55%" stop-color="#10264B"/>
        <stop offset="100%" stop-color="#07101F"/>
      </linearGradient>
      <linearGradient id="oro" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF0A8"/>
        <stop offset="45%" stop-color="#D7A943"/>
        <stop offset="100%" stop-color="#8D5B16"/>
      </linearGradient>
      <linearGradient id="azul" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#1D65C1"/>
        <stop offset="100%" stop-color="#39D5FF"/>
      </linearGradient>
    </defs>

    <rect width="1000" height="620" rx="38" fill="url(#fondo)"/>
    <path d="M0 465 L330 620 L0 620 Z" fill="#123C76" opacity=".32"/>
    <path d="M1000 0 L760 0 L1000 220 Z" fill="#1C5CA8" opacity=".25"/>
    <path d="M700 0 L1000 0 L1000 14 L700 14 Z" fill="url(#azul)"/>
    <rect x="18" y="18" width="964" height="584" rx="29" fill="none" stroke="url(#oro)" stroke-width="5"/>
    <rect x="31" y="31" width="938" height="558" rx="23" fill="none" stroke="#4CA8E8" stroke-opacity=".45" stroke-width="2"/>

    <path d="M55 125 H945" stroke="#D9B45C" stroke-opacity=".65" stroke-width="2"/>
    <path d="M55 500 H945" stroke="#D9B45C" stroke-opacity=".5" stroke-width="2"/>

    <text x="500" y="82" text-anchor="middle" font-family="Arial" font-size="48" font-weight="bold" letter-spacing="5" fill="url(#oro)">TITANBOT</text>
    <text x="500" y="112" text-anchor="middle" font-family="Arial" font-size="20" letter-spacing="8" fill="#8EDCFF">IDENTIDAD DE USUARIO</text>

    <path d="M115 164 L145 145 L175 164 L168 198 L145 216 L122 198 Z" fill="#102E58" stroke="url(#oro)" stroke-width="3"/>
    <path d="M127 177 L137 188 L145 169 L153 188 L163 177 L159 198 L131 198 Z" fill="url(#oro)"/>
    <text x="145" y="236" text-anchor="middle" font-family="Arial" font-size="13" fill="#E9CB82" letter-spacing="2">MEMBER</text>

    <text x="225" y="190" font-family="Arial" font-size="25" fill="#78CFFF" letter-spacing="4">TITULAR</text>
    <text x="225" y="255" font-family="Arial" font-size="52" font-weight="bold" fill="#FFFFFF">${esc(nombre)}</text>
    <path d="M225 278 H850" stroke="url(#azul)" stroke-width="4"/>
    <text x="225" y="335" font-family="Arial" font-size="22" fill="#D9B45C" letter-spacing="3">IDENTIFICACION</text>
    <text x="225" y="390" font-family="Arial" font-size="39" font-weight="bold" fill="#FFFFFF">TB-${esc(idCorto)}</text>

    <rect x="225" y="425" width="360" height="42" rx="21" fill="#0D2C52" stroke="#2B8ACB" stroke-width="1.5"/>
    <circle cx="250" cy="446" r="7" fill="#4BE0A0"/>
    <text x="270" y="454" font-family="Arial" font-size="18" fill="#D8EDFF" letter-spacing="2">REGISTRO TITANBOT</text>

    <text x="500" y="550" text-anchor="middle" font-family="Arial" font-size="21" fill="#E8CB83" letter-spacing="5">TITANBOT  •  IDENTIDAD DIGITAL</text>
    <path d="M75 570 H925" stroke="url(#oro)" stroke-width="2" opacity=".7"/>
  </svg>`;

  const capas = [{ input: Buffer.from(svg) }];

  if (foto) {
    try {
      const retrato = await sharp(foto)
        .resize(190, 250, { fit: "cover", position: "attention" })
        .png()
        .toBuffer();

      capas.push({ input: retrato, left: 75, top: 255 });
      capas.push({
        input: Buffer.from(`
          <svg width="204" height="264">
            <rect x="2" y="2" width="200" height="260" rx="12"
              fill="none" stroke="#E2B957" stroke-width="5"/>
          </svg>`),
        left: 68,
        top: 248
      });
    } catch (_) {
      // Si la foto no se puede procesar, se envía la identificación sin retrato.
    }
  }

  const imagen = await sharp({
    create: {
      width: 1000,
      height: 620,
      channels: 4,
      background: "#080D1B"
    }
  }).composite(capas).png().toBuffer();

  await sock.sendMessage(chat, {
    image: imagen,
    caption: `🪪 *IDENTIDAD TITANBOT*\n👤 Titular: ${nombre}\n🆔 ID: TB-${idCorto}`,
    mentions: [u]
  });

  return true;
};
