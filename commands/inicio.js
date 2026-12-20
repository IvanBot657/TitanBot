// ==========================================
// TITANBOT v3.1.0
// INICIO.JS
// Menú con nombres y descripciones organizados.
// No modifica la lógica de los demás módulos.
// ==========================================

const config = require("../config");
const fs = require("fs");
const path = require("path");

async function inicio(sock, chat, comando, args, id, esGrupo, esAdmin) {
  const cmd = String(comando || "").toLowerCase();

  if (cmd === "menu" || cmd === "menú") {
    await sock.sendMessage(chat, {
      text: "╭━━━━「 ⚡ 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 」━━━━\n│ 𖦹 Tu bot multifuncional de WhatsApp.\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    });

    const archivoMenu = path.join(__dirname, "..", "menu.mp4");
    try {
      if (!fs.existsSync(archivoMenu)) throw new Error("No se encontró menu.mp4");
      const videoMenu = fs.readFileSync(archivoMenu);
      if (!videoMenu.length) throw new Error("menu.mp4 está vacío");
      await sock.sendMessage(chat, {
        video: videoMenu,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: "⚡ 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 • Menú principal"
      });
    } catch (error) {
      console.error("[MENU]", error);
      await sock.sendMessage(chat, {
        text: "⚡ 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 • Menú principal"
      });
    }

    const menu = `
╭━━━━「 ⚡ 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧 」━━━━
│ 𖦹 Tu bot multifuncional de WhatsApp.

✦✦ 𝗠𝗘𝗡Ú 𝗣𝗥𝗜𝗡𝗖𝗜𝗣𝗔𝗟 ✦✦
¡Bienvenido! Explora las funciones de 𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧.

✦══════〔 🏆 𝗧𝗘𝗠𝗣𝗢𝗥𝗔𝗗𝗔 𝗧𝗜𝗧𝗔𝗡 〕══════✦✦
.𝘛𝘌𝘔𝘗𝘖𝘙𝘈𝘋𝘈
.𝘛𝘌𝘔𝘗𝘖𝘙𝘈𝘋𝘈𝘛𝘖𝘗
.𝘛𝘌𝘔𝘗𝘖𝘙𝘈𝘋𝘈𝘙𝘌𝘊𝘖𝘔𝘗𝘌𝘕𝘚𝘈𝘚
.𝘛𝘌𝘔𝘗𝘖𝘙𝘈𝘋𝘈𝘔𝘐𝘚𝘐𝘖𝘕

✦══════〔 🏠 𝗜𝗡𝗜𝗖𝗜𝗢 〕══════✦✦
.𝘔𝘌𝘕𝘜
.𝘗𝘐𝘕𝘎
.𝘐𝘕𝘍𝘖
.𝘝𝘌𝘙𝘚𝘐𝘖𝘕
.𝘖𝘞𝘕𝘌𝘙
.𝘉𝘖𝘛
.𝘈𝘠𝘜𝘋𝘈

✦══════〔 👤 𝗨𝗦𝗨𝗔𝗥𝗜𝗢𝗦 〕══════✦✦
.𝘙𝘌𝘎𝘐𝘚𝘛𝘙𝘈𝘙
.𝘗𝘌𝘙𝘍𝘐𝘓
.𝘕𝘐𝘝𝘌𝘓
.𝘟𝘗
.𝘙𝘈𝘕𝘒
.𝘛𝘖𝘗

✦══════〔 ⚔️ 𝗗𝗨𝗘𝗟𝗢 𝗧𝗜𝗧𝗔𝗡 〕══════✦✦
.𝘋𝘜𝘌𝘓𝘖 @usuario
.𝘈𝘊𝘌𝘗𝘛𝘈𝘙𝘋𝘜𝘌𝘓𝘖
.𝘙𝘌𝘊𝘏𝘈𝘡𝘈𝘙
.𝘈𝘛𝘈𝘊𝘈𝘙
.𝘋𝘌𝘍𝘌𝘕𝘋𝘌𝘙
.𝘏𝘈𝘉𝘐𝘓𝘐𝘋𝘈𝘋
.𝘌𝘚𝘗𝘌𝘊𝘐𝘈𝘓
.𝘊𝘜𝘙𝘈𝘙
.𝘊𝘈𝘙𝘎𝘈𝘙
.𝘙𝘐𝘌𝘚𝘎𝘖

✦══════〔 🏴‍☠️ 𝗢𝗡𝗘 𝗣𝗜𝗘𝗖𝗘 〕══════✦✦ 
.𝘖𝘕𝘌𝘗𝘐𝘌𝘊𝘌 
.𝘖𝘕𝘌𝘗𝘐𝘌
.𝘖𝘕𝘌𝘗𝘐𝘌𝘋𝘌𝘟 
.𝘖𝘕𝘌𝘗𝘐𝘌𝘐𝘕𝘍𝘖 
.𝘖𝘕𝘌𝘗𝘐𝘌𝘉𝘜𝘚𝘊𝘈𝘙 
.𝘖𝘕𝘌𝘗𝘐𝘌𝘛𝘖𝘗

✦══════〔 ⚡ 𝗣𝗢𝗞É𝗠𝗢𝗡 〕══════✦✦ 
.𝘗𝘖𝘒𝘌𝘔𝘖𝘕
.𝘔𝘐𝘚𝘗𝘖𝘒𝘌𝘔𝘖𝘕 
.𝘗𝘖𝘒𝘌𝘔𝘖𝘕𝘐𝘕𝘍𝘖 
.𝘗𝘖𝘒𝘌𝘉𝘜𝘚𝘊𝘈𝘙 
.𝘛𝘖𝘗𝘗𝘖𝘒𝘌𝘔𝘖𝘕

✦══════〔 💰 𝗘𝗖𝗢𝗡𝗢𝗠Í𝗔 〕══════✦✦
.𝘚𝘈𝘓𝘋𝘖
.𝘋𝘈𝘐𝘓𝘠
.𝘛𝘙𝘈𝘉𝘈𝘑𝘈𝘙
.𝘔𝘐𝘕𝘈𝘙
.𝘗𝘌𝘚𝘊𝘈𝘙
.𝘐𝘕𝘝𝘌𝘕𝘛𝘈𝘙𝘐𝘖
.𝘔𝘌𝘙𝘊𝘈𝘋𝘖
.𝘊𝘖𝘔𝘗𝘙𝘈𝘙
.𝘛𝘙𝘈𝘕𝘚𝘍𝘌𝘙𝘐𝘙

✦══════〔 🐾 𝗠𝗔𝗦𝗖𝗢𝗧𝗔𝗦 〕══════✦✦
.𝘔𝘈𝘚𝘊𝘖𝘛𝘈
.𝘊𝘙𝘌𝘈𝘙𝘔𝘈𝘚𝘊𝘖𝘛𝘈
.𝘈𝘓𝘐𝘔𝘌𝘕𝘛𝘈𝘙
.𝘑𝘜𝘎𝘈𝘙
.𝘉𝘈ñar
.𝘋𝘖𝘙𝘔𝘐𝘙
.𝘌𝘚𝘛𝘈𝘋𝘖
.𝘌𝘝𝘖𝘓𝘜𝘊𝘐𝘖𝘕𝘈𝘙
.𝘛𝘐𝘌𝘕𝘋𝘈
.𝘊𝘖𝘔𝘗𝘙𝘈𝘙
.𝘐𝘕𝘝𝘌𝘕𝘛𝘈𝘙𝘐𝘖

✦══════〔 🎯 𝗠𝗜𝗦𝗜𝗢𝗡𝗘𝗦 〕══════✦✦
.𝘔𝘐𝘚𝘐𝘖𝘕𝘌𝘚
.𝘔𝘐𝘚𝘐𝘖𝘕
.𝘔𝘐𝘚𝘐𝘖𝘕𝘌𝘚𝘐𝘕𝘍𝘖
.𝘔𝘐𝘚𝘐𝘖𝘕𝘊𝘖𝘔𝘗𝘓𝘌𝘛𝘈𝘙
.𝘔𝘐𝘚𝘐𝘖𝘕𝘙𝘌𝘊𝘓𝘈𝘔𝘈𝘙

✦══════〔 🎮 𝗝𝗨𝗘𝗚𝗢𝗦 〕══════✦✦
.𝘑𝘜𝘌𝘎𝘖𝘚
.𝘋𝘈𝘋𝘖
.𝘔𝘖𝘕𝘌𝘋𝘈
.𝘈𝘋𝘐𝘝𝘐𝘕𝘈
.𝘗𝘗𝘛
.𝘛𝘙𝘐𝘝𝘐𝘈
.𝘕𝘜𝘔𝘌𝘙𝘖
.𝘚𝘜𝘌𝘙𝘛𝘌
.8ball

✦══════〔 🔮 𝗣𝗥𝗘𝗗𝗜𝗖𝗖𝗜𝗢𝗡𝗘𝗦 〕══════✦✦
.𝘗𝘙𝘌𝘋𝘐𝘊𝘊𝘐𝘖𝘕
.𝘈𝘔𝘖𝘙
.𝘚𝘜𝘌𝘙𝘛𝘌
.𝘙𝘈𝘕𝘋𝘖𝘔
.𝘋𝘐𝘕𝘌𝘙𝘖
.𝘎𝘈𝘔𝘌𝘙
.𝘚𝘖𝘊𝘐𝘈𝘓
.𝘕𝘖𝘊𝘛𝘜𝘙𝘕𝘈
.𝘌𝘗𝘐𝘊𝘈
.𝘛𝘙𝘖𝘓𝘓

✦══════〔 🎰 𝗥𝗨𝗟𝗘𝗧𝗔 〕══════✦✦
.𝘙𝘜𝘓𝘌𝘛𝘈

✦══════〔 🎭 𝗣𝗘𝗥𝗦𝗢𝗡𝗔𝗟𝗜𝗗𝗔𝗗 〕══════✦✦
.𝘗𝘌𝘙𝘚𝘖𝘕𝘈𝘓𝘐𝘋𝘈𝘋
.𝘈𝘝𝘌𝘕𝘛𝘜𝘙𝘌𝘙𝘖
.𝘐𝘕𝘛𝘌𝘓𝘌𝘊𝘛𝘜𝘈𝘓
.𝘎𝘙𝘈𝘊𝘐𝘖𝘚𝘖
.𝘛𝘙𝘈𝘝𝘐𝘌𝘚𝘖
.𝘏𝘌𝘙𝘖𝘌
.𝘔𝘐𝘚𝘛𝘌𝘙𝘐𝘖𝘚𝘖
.𝘌𝘕𝘌𝘙𝘎𝘌𝘛𝘐𝘊𝘖
.𝘛𝘙𝘈𝘕𝘘𝘜𝘐𝘓𝘖
.𝘓𝘐𝘋𝘌𝘙
.𝘊𝘙𝘌𝘈𝘛𝘐𝘝𝘖

✦══════〔 💍 𝗠𝗔𝗧𝗥𝗜𝗠𝗢𝗡𝗜𝗢 〕══════✦✦
.𝘊𝘈𝘚𝘈𝘙 @usuario
.𝘔𝘈𝘛𝘙𝘐𝘔𝘖𝘕𝘐𝘖
.𝘋𝘐𝘝𝘖𝘙𝘊𝘐𝘖

✦══════〔 🎭 𝗥𝗢𝗟𝗘𝗣𝗟𝗔𝗬 〕══════✦✦
.𝘈𝘉𝘙𝘈𝘡𝘈𝘙
.𝘉𝘌𝘚𝘈𝘙
.𝘎𝘖𝘓𝘗𝘌𝘈𝘙
.𝘗𝘈𝘛𝘈𝘋𝘈
.𝘚𝘈𝘓𝘜𝘋𝘈𝘙
.𝘍𝘌𝘓𝘐𝘊𝘐𝘛𝘈𝘙
.𝘙𝘌𝘐𝘙
.𝘓𝘓𝘖𝘙𝘈𝘙
.𝘌𝘕𝘖𝘑𝘈𝘋𝘖
.𝘉𝘈𝘐𝘓𝘈𝘙

✦══════〔 🎉 𝗗𝗜𝗩𝗘𝗥𝗦𝗜Ó𝗡 〕══════✦✦
.𝘚𝘏𝘐𝘗
.𝘊𝘖𝘔𝘗𝘈𝘛𝘐𝘉𝘐𝘓𝘐𝘋𝘈𝘋
.𝘎𝘈𝘠
.𝘊𝘙𝘜𝘚𝘏
.𝘚𝘜𝘌𝘙𝘛𝘌
.𝘍𝘙𝘈𝘚𝘌
.𝘊𝘏𝘐𝘚𝘛𝘌
.𝘝𝘌𝘙𝘋𝘈𝘋
.𝘙𝘌𝘛𝘖
.8ball

✦══════〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 𝗧𝗜𝗧𝗔𝗡 〕══════✦✦

⚙️ CONTROL DEL BOT 
.𝘉𝘖𝘛 on 
.𝘉𝘖𝘛 off

📜 REGLAS 
.𝘙𝘌𝘎𝘓𝘈𝘚 
.𝘙𝘌𝘎𝘓𝘈𝘚 agregar texto

🔗 ANTISPAM
.𝘈𝘕𝘛𝘐𝘚𝘗𝘈𝘔 on 
.𝘈𝘕𝘛𝘐𝘚𝘗𝘈𝘔 off 
.𝘈𝘕𝘛𝘐𝘚𝘗𝘈𝘔 estado

⚠️ ADVERTENCIAS 
.𝘈𝘋𝘝𝘌𝘙𝘛𝘐𝘙 @usuario 
.𝘈𝘋𝘝𝘌𝘙𝘛𝘐𝘙 @usuario 2 
.𝘈𝘋𝘝𝘌𝘙𝘛𝘌𝘕𝘊𝘐𝘈𝘚 @usuario
.𝘋𝘌𝘓𝘞𝘈𝘙𝘕 @usuario 1 
.𝘋𝘌𝘓𝘞𝘈𝘙𝘕 @usuario

🔒 BLOQUEO TEMPORAL
.𝘉𝘓𝘖𝘘𝘜𝘌𝘖 @usuario 
.𝘋𝘌𝘚𝘉𝘓𝘖𝘘𝘜𝘌𝘖 @usuario

🔔 ALERTAS 
.𝘈𝘓𝘌𝘙𝘛𝘚 on
.𝘈𝘓𝘌𝘙𝘛𝘚 off

✦════════════════════════════✦✦

✦══════〔 ⚔️ 𝗕𝗔𝗧𝗔𝗟𝗟𝗔𝗦 〕══════✦✦
.𝘉𝘈𝘛𝘈𝘓𝘓𝘈 @usuario
.𝘈𝘊𝘌𝘗𝘛𝘈𝘙
.𝘙𝘌𝘊𝘏𝘈𝘡𝘈𝘙
.𝘈𝘛𝘈𝘊𝘈𝘙
.𝘋𝘌𝘍𝘌𝘕𝘋𝘌𝘙
.𝘏𝘈𝘉𝘐𝘓𝘐𝘋𝘈𝘋
.𝘉𝘈𝘛𝘈𝘓𝘓𝘈𝘐𝘕𝘍𝘖
.𝘙𝘌𝘕𝘋𝘐𝘙𝘚𝘌

✦══════〔 👥 𝗚𝗥𝗨𝗣𝗢𝗦 〕══════✦✦
.𝘈𝘋𝘔𝘐𝘕𝘚
.𝘛𝘈𝘎𝘈𝘓𝘓
.𝘏𝘐𝘋𝘌𝘛𝘈𝘎
.𝘙𝘌𝘎𝘓𝘈𝘚
.𝘉𝘐𝘌𝘕𝘝𝘌𝘕𝘐𝘋𝘈
.𝘋𝘌𝘚𝘗𝘌𝘋𝘐𝘋𝘈
.𝘈𝘕𝘛𝘐𝘓𝘐𝘕𝘒
.𝘈𝘕𝘛𝘐𝘚𝘗𝘈𝘔

✦══════〔 ✦ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 𝗘𝗦𝗣𝗘𝗖𝗜𝗔𝗟𝗘𝗦 〕══════✦✦
.𝘋𝘜𝘓𝘊𝘌
.𝘚𝘜𝘚𝘛𝘖
.𝘔𝘈𝘓𝘋𝘐𝘊𝘐𝘖𝘕
.𝘈𝘚𝘜𝘚𝘛𝘈𝘙
.𝘊𝘖𝘔𝘌𝘙
.𝘚𝘜𝘚𝘗𝘐𝘙𝘖
.𝘓𝘜𝘕𝘈𝘙𝘖𝘑𝘈
.𝘔𝘖𝘙𝘋𝘌𝘙
.𝘌𝘓𝘌𝘎𝘈𝘕𝘊𝘐𝘈
.𝘎𝘐𝘍𝘉𝘈𝘐𝘓𝘈𝘙
.𝘎𝘐𝘍𝘐𝘕𝘝𝘖𝘊𝘈𝘙

✦══════〔 📅 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕══════✦✦
.𝘌𝘝𝘌𝘕𝘛𝘖
.𝘌𝘝𝘌𝘕𝘛𝘖 crear
.𝘌𝘝𝘌𝘕𝘛𝘖 lista
.𝘌𝘝𝘌𝘕𝘛𝘖 info
.𝘌𝘝𝘌𝘕𝘛𝘖 participar
.𝘌𝘝𝘌𝘕𝘛𝘖 borrar
.𝘌𝘝𝘌𝘕𝘛𝘖 ayuda

📊 ENCUESTAS
.𝘌𝘕𝘊𝘜𝘌𝘚𝘛𝘈
.𝘝𝘖𝘛𝘈𝘙

🎉 SORTEOS
.𝘚𝘖𝘙𝘛𝘌𝘖

✦══════〔 📥 𝗗𝗘𝗦𝗖𝗔𝗥𝗚𝗔𝗦 〕══════✦✦
.𝘔𝘌𝘋𝘐𝘈𝘍𝘐𝘙𝘌 <enlace>
.𝘔𝘍 <enlace>
.𝘔𝘗𝟰 <enlace o búsqueda>
.𝘠𝘛𝘔𝘗𝟰 <enlace o búsqueda>
.𝘔𝘗𝟰𝘋𝘖𝘊 <enlace>
.𝘗𝘐𝘕𝘛𝘌𝘙𝘌𝘚𝘛 <búsqueda o enlace>
.𝘗𝘐𝘕 <búsqueda o enlace>
.𝘗𝘐𝘟𝘐𝘝 <búsqueda o enlace>
.𝘗𝘟 <búsqueda o enlace>
.𝘗𝘐𝘟𝘐𝘝𝘗𝘋𝘍 <búsqueda o enlace>
.𝘠𝘛𝘈𝘜𝘋𝘐𝘖 <enlace o búsqueda>

✦══════〔 🎨 𝗦𝗧𝗜𝗖𝗞𝗘𝗥𝗦 〕══════✦✦
.𝘚𝘛𝘐𝘊𝘒𝘌𝘙
.𝘚𝘛𝘐𝘊𝘒𝘌𝘙𝘛𝘌𝘟𝘛𝘖
.𝘛𝘖𝘐𝘔𝘎
.𝘛𝘈𝘒𝘌

✦══════〔 📖 𝗛𝗜𝗦𝗧𝗢𝗥𝗜𝗔 〕══════✦✦
.𝘏𝘐𝘚𝘛𝘖𝘙𝘐𝘈
.𝘖𝘙𝘐𝘎𝘌𝘕
.𝘈𝘝𝘌𝘕𝘛𝘜𝘙𝘈
.𝘗𝘙𝘖𝘎𝘙𝘌𝘚𝘖
.𝘕𝘐𝘝𝘌𝘓𝘌𝘚
.𝘓𝘖𝘎𝘙𝘖𝘚
.𝘊𝘈𝘗𝘐𝘛𝘜𝘓𝘖𝘚
.𝘋𝘌𝘚𝘛𝘐𝘕𝘖
.𝘍𝘜𝘛𝘜𝘙𝘖
.𝘓𝘌𝘠𝘌𝘕𝘋𝘈

✦══════〔 ⚔️ 𝗖𝗟𝗔𝗡𝗘𝗦 𝗧𝗜𝗧𝗔𝗡 〕══════✦✦
.𝘊𝘙𝘌𝘈𝘙𝘊𝘓𝘈𝘕 <nombre>
.𝘊𝘓𝘈𝘕
.𝘊𝘓𝘈𝘕𝘐𝘕𝘍𝘖
.𝘜𝘕𝘐𝘙𝘔𝘌 <nombre>
.𝘚𝘈𝘓𝘐𝘙𝘊𝘓𝘈𝘕
.𝘐𝘕𝘝𝘐𝘛𝘈𝘙𝘊𝘓𝘈𝘕 @usuario
.𝘈𝘊𝘌𝘗𝘛𝘈𝘙𝘊𝘓𝘈𝘕
.𝘙𝘌𝘊𝘏𝘈𝘡𝘈𝘙𝘊𝘓𝘈𝘕
.𝘙𝘈𝘕𝘎𝘖𝘊𝘓𝘈𝘕 @usuario <rango>
.𝘌𝘟𝘗𝘜𝘓𝘚𝘈𝘙𝘊𝘓𝘈𝘕 @usuario
.𝘎𝘜𝘌𝘙𝘙𝘈𝘊𝘓𝘈𝘕 <nombre>
.𝘙𝘈𝘕𝘒𝘐𝘕𝘎𝘊𝘓𝘈𝘕
.𝘋𝘐𝘚𝘖𝘓𝘝𝘌𝘙𝘊𝘓𝘈𝘕

✦══════〔 👑 𝗥𝗔𝗡𝗞𝗜𝗡𝗚 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 〕══════✦✦
.𝘙𝘈𝘕𝘒𝘐𝘕𝘎𝘗𝘙𝘌𝘔𝘐𝘜𝘔
.𝘛𝘖𝘗
.𝘔𝘐-𝘙𝘈𝘕𝘒𝘐𝘕𝘎

✦══════〔 🐾 𝗥𝗔𝗖𝗛𝗔 𝗔𝗡𝗜𝗠𝗔𝗟 〕══════✦✦
.𝘙𝘈𝘊𝘏𝘈
.𝘙𝘈𝘊𝘏𝘈𝘌𝘚𝘛𝘈𝘋𝘖
.𝘙𝘈𝘊𝘏𝘈𝘓𝘐𝘚𝘛𝘈

✦══════〔 🎖️ 𝗧Í𝗧𝗨𝗟𝗢𝗦 〕══════✦✦
.𝘛𝘐𝘛𝘜𝘓𝘖
.𝘛𝘐𝘛𝘜𝘓𝘖𝘚
.𝘛𝘐𝘛𝘜𝘓𝘖𝘌𝘚𝘛𝘈𝘋𝘖

✦══════〔 🃏 𝗖𝗔𝗥𝗧𝗔𝗦 〕══════✦✦
.𝘗𝘖𝘒𝘌𝘔𝘖𝘕
.𝘖𝘕𝘌𝘗𝘐𝘌𝘊𝘌

✦══════〔 🏆 𝗘𝗝É𝗥𝗖𝗜𝗧𝗢 𝗗𝗢𝗥𝗔𝗗𝗢 〕══════✦✦
.𝘌𝘑𝘌𝘙𝘊𝘐𝘛𝘖
.𝘙𝘌𝘊𝘓𝘜𝘛𝘈𝘙
.𝘈𝘛𝘈𝘊𝘈𝘙 @usuario
.𝘋𝘌𝘍𝘌𝘕𝘋𝘌𝘙
.𝘍𝘖𝘙𝘛𝘈𝘓𝘌𝘡𝘈
.𝘌𝘕𝘛𝘙𝘌𝘕𝘈𝘙

✦══════〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 〕══════✦✦
.𝘗𝘙𝘖𝘔𝘖𝘛𝘌 @usuario
.𝘋𝘌𝘔𝘖𝘛𝘌 @usuario
.𝘒𝘐𝘊𝘒 @usuario
.𝘈𝘋𝘋 número
.𝘔𝘜𝘛𝘌
.𝘜𝘕𝘔𝘜𝘛𝘌
.𝘞𝘈𝘙𝘕 @usuario

✦══════〔 🏝️ 𝗜𝗦𝗟𝗔 〕══════✦✦
.𝘐𝘚𝘓𝘈
.𝘈𝘋𝘖𝘗𝘛𝘈𝘙
.𝘌𝘟𝘗𝘓𝘖𝘙𝘈𝘙
.𝘊𝘖𝘕𝘚𝘛𝘙𝘜𝘐𝘙
.𝘐𝘕𝘝𝘌𝘕𝘛𝘈𝘙𝘐𝘖
.𝘐𝘚𝘓𝘈𝘚𝘛𝘈𝘛𝘚
.𝘐𝘚𝘓𝘈𝘙𝘈𝘕𝘒𝘐𝘕𝘎

✦══════〔 ✦📖 𝗟𝗜𝗕𝗥𝗢 𝗣𝗥𝗢𝗛𝗜𝗕𝗜𝗗𝗢 〕══════✦✦
.𝘓𝘐𝘉𝘙𝘖
.𝘏𝘌𝘊𝘏𝘐𝘡𝘖
.𝘏𝘌𝘊𝘏𝘐𝘡𝘖 @usuario
.𝘖𝘑𝘖
.𝘐𝘕𝘝𝘖𝘊𝘈𝘙
.𝘔𝘈𝘓𝘋𝘐𝘊𝘐𝘖𝘕 @usuario
.𝘗𝘙𝘖𝘛𝘌𝘊𝘊𝘐𝘖𝘕
.𝘙𝘐𝘛𝘜𝘈𝘓

✦══════〔 👹 𝗕𝗢𝗦𝗦 〕══════✦✦
.𝘉𝘖𝘚𝘚
.𝘉𝘖𝘚𝘚𝘌𝘚𝘛𝘈𝘋𝘖

✦══════〔 🎉 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 〕══════✦✦
.𝘌𝘝𝘌𝘕𝘛𝘖
.𝘌𝘝𝘌𝘕𝘛𝘖𝘚

✦══════〔 🌑 𝗠𝗔𝗚𝗜𝗖𝗞𝗔 𝗠Á𝗫𝗜𝗠𝗔 〕══════✦✦
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈 estado
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈 despertar
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈 entrenar
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈 hechizo
.𝘔𝘈𝘎𝘐𝘊𝘒𝘈 maxima
.𝘔𝘈𝘎𝘐

✦══════〔 🟢 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗕Á𝗦𝗜𝗖𝗢𝗦 〕══════✦✦
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 ayuda
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 estado
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 activar
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 desactivar
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 demo
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 memoria
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 eventos
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 ideas
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 acciones
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 estadisticas

✦══════〔 🔴 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗔𝗩𝗔𝗡𝗭𝗔𝗗𝗢𝗦 〕══════✦✦
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 diagnostico
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 informe
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 seguridad
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 recordar <texto>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 olvidar <texto>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 personalidad <tipo>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 personalidades
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 tono <texto>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 probabilidad <0-50>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 idea <propuesta>
.𝘝𝘐𝘋𝘈𝘗𝘙𝘖𝘗𝘐𝘈 revisar

✦══════〔 ⚙️ 𝗖𝗢𝗡𝗙𝗜𝗚𝗨𝗥𝗔𝗖𝗜Ó𝗡 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕══════✦✦
.𝘓𝘐𝘕𝘒𝘎𝘙𝘜𝘗𝘖
.𝘚𝘌𝘛𝘕𝘖𝘔𝘉𝘙𝘌
.𝘚𝘌𝘛𝘋𝘌𝘚𝘊𝘙𝘐𝘗𝘊𝘐𝘖𝘕
.𝘎𝘙𝘜𝘗𝘖
.𝘊𝘌𝘙𝘙𝘈𝘙
.𝘈𝘉𝘙𝘐𝘙

✦══════〔 🛠️ 𝗛𝗘𝗥𝗥𝗔𝗠𝗜𝗘𝗡𝗧𝗔𝗦 〕══════✦✦
.𝘏𝘖𝘙𝘈
.𝘍𝘌𝘊𝘏𝘈
.𝘐𝘋
.𝘙𝘈𝘕𝘋𝘖𝘔
.𝘊𝘈𝘓𝘊𝘜𝘓𝘈𝘋𝘖𝘙𝘈
.𝘔𝘈𝘠𝘜𝘚𝘊𝘜𝘓𝘈𝘚
.𝘔𝘐𝘕𝘜𝘚𝘊𝘜𝘓𝘈𝘚
.𝘗𝘐𝘕𝘎

✦══════〔 ⚙️ 𝗔𝗝𝗨𝗦𝗧𝗘𝗦 〕══════✦✦
.𝘊𝘖𝘕𝘍𝘐𝘎𝘎𝘙𝘜𝘗𝘖
.𝘌𝘚𝘛𝘈𝘋𝘖𝘎𝘙𝘜𝘗𝘖
.𝘉𝘐𝘌𝘕𝘝𝘌𝘕𝘐𝘋𝘈𝘌𝘚𝘛𝘈𝘋𝘖
.𝘋𝘌𝘚𝘗𝘌𝘋𝘐𝘋𝘈𝘌𝘚𝘛𝘈𝘋𝘖
.𝘈𝘕𝘛𝘐𝘓𝘐𝘕𝘒𝘌𝘚𝘛𝘈𝘋𝘖
.𝘈𝘕𝘛𝘐𝘚𝘗𝘈𝘔𝘌𝘚𝘛𝘈𝘋𝘖

✦══════〔 👑 𝗢𝗪𝗡𝗘𝗥 〕══════✦✦
.𝘉𝘖𝘛𝘚𝘛𝘈𝘛𝘜𝘚
.𝘉𝘙𝘖𝘈𝘋𝘊𝘈𝘚𝘛
.𝘚𝘏𝘜𝘛𝘋𝘖𝘞𝘕

✦━━━━━━━━━━━━━━━━━━━━━━━━✦✦
✦ ${config.𝘕𝘖𝘔𝘉𝘙𝘌} • NAVIDAD ✦
✦ Sistema v3.1.0
✦ Que la magia de la Navidad comience...
✦━━━━━━━━━━━━━━━━━━━━━━━━✦✦`;;

    await sock.sendMessage(chat, { text: menu });
    return true;
  }

  if (cmd === "ping") {
    await sock.sendMessage(chat, {
      text: `🏓 PONG!\n\n🤖 ${config.nombre}\n⚡ Bot activo\n🚀 Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "info") {
    await sock.sendMessage(chat, {
      text: `╔════════════════════╗\n🤖 ${config.nombre}\n╚════════════════════╝\n\n📌 Información del bot\n\n⚡ Versión: ${config.version}\n💰 Moneda: ${config.moneda}\n🔧 Prefijo: ${config.prefijo}\n🌐 Web: ${config.web}\n\n📡 Estado: 🟢 Online`
    });
    return true;
  }

  if (cmd === "version") {
    await sock.sendMessage(chat, {
      text: `🤖 ${config.nombre}\n\n📦 Versión actual:\n${config.version}\n\n🟢 Estado: Funcionando\n⚡ Sistema: TITANBOT v3.1`
    });
    return true;
  }

  if (cmd === "owner") {
    await sock.sendMessage(chat, {
      text: `👑 CREADOR DE ${config.nombre}\n\n📞 Contacto:\n+${config.creador}\n\n🤖 Bot: ${config.nombre}\n⚡ Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "bot") {
    await sock.sendMessage(chat, {
      text: `🤖 ${config.nombre}\n\n🟢 El bot está funcionando correctamente.\n⚡ Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "ayuda" || cmd === "help") {
    await sock.sendMessage(chat, {
      text: `📚 AYUDA - ${config.nombre}\n\n.menu — Muestra todos los comandos.\n.ping — Comprueba la conexión.\n.info — Muestra información del bot.\n.version — Consulta la versión.\n.owner — Muestra el contacto del creador.`
    });
    return true;
  }

  return false;
}

module.exports = inicio;
module.exports.inicio = inicio;
