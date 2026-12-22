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
    // Animación existente: se conserva menu.mp4 y se envía como GIF.
    const archivoMenu = path.join(__dirname, "..", "menu.mp4");
    try {
      if (!fs.existsSync(archivoMenu)) throw new Error("No se encontró menu.mp4");
      const videoMenu = fs.readFileSync(archivoMenu);
      if (!videoMenu.length) throw new Error("menu.mp4 está vacío");
      await sock.sendMessage(chat, {
        video: videoMenu,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: "🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡 • Menú principal"
      });
    } catch (error) {
      console.error("[MENU]", error);
      await sock.sendMessage(chat, {
        text: "🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡 • Menú principal"
      });
    }

    const menu = `
╭━━━━━━━━〔 🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡 〕━━━━━━━━╮
│ ✧ Tu asistente multifuncional de WhatsApp.
│ ✧ Una nueva experiencia comienza aquí.
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

             ✧･ﾟ: *✧･ﾟ:* 🌸 *:･ﾟ✧*:･ﾟ✧
                  𝗠𝗘𝗡Ú 𝗣𝗥𝗜𝗡𝗖𝗜𝗣𝗔𝗟
             ✧ Comandos organizados ✧

✧══════〔 🏆 𝗧𝗘𝗠𝗣𝗢𝗥𝗔𝗗𝗔 𝗧𝗜𝗧𝗔𝗡 〕══════✧✧
✦ 𝗧𝗲𝗺𝗽𝗼𝗿𝗮𝗱𝗮
✦ 𝗧𝗲𝗺𝗽𝗼𝗿𝗮𝗱𝗮𝘁𝗼𝗽
✦ 𝗧𝗲𝗺𝗽𝗼𝗿𝗮𝗱𝗮𝗿𝗲𝗰𝗼𝗺𝗽𝗲𝗻𝘀𝗮𝘀
✦ 𝗧𝗲𝗺𝗽𝗼𝗿𝗮𝗱𝗮𝗺𝗶𝘀𝗶𝗼𝗻

✧══════〔 🏠 𝗜𝗡𝗜𝗖𝗜𝗢 〕══════✧✧
✦ 𝗠𝗲𝗻𝘂
✦ 𝗣𝗶𝗻𝗴
✦ 𝗜𝗻𝗳𝗼
✦ 𝗩𝗲𝗿𝘀𝗶𝗼𝗻
✦ 𝗢𝘄𝗻𝗲𝗿
✦ 𝗕𝗼𝘁
✦ 𝗔𝘆𝘂𝗱𝗮

✧══════〔 👤 𝗨𝗦𝗨𝗔𝗥𝗜𝗢𝗦 〕══════✧✧
✦ 𝗥𝗲𝗴𝗶𝘀𝘁𝗿𝗮𝗿
✦ 𝗣𝗲𝗿𝗳𝗶𝗹
✦ 𝗡𝗶𝘃𝗲𝗹
✦ 𝗫𝗽
✦ 𝗥𝗮𝗻𝗸
✦ 𝗧𝗼𝗽

✧══════〔 ⚔️ 𝗗𝗨𝗘𝗟𝗢 𝗧𝗜𝗧𝗔𝗡 〕══════✧✧
✦ 𝗗𝘂𝗲𝗹𝗼 @usuario
✦ 𝗔𝗰𝗲𝗽𝘁𝗮𝗿𝗱𝘂𝗲𝗹𝗼
✦ 𝗥𝗲𝗰𝗵𝗮𝘇𝗮𝗿
✦ 𝗔𝘁𝗮𝗰𝗮𝗿
✦ 𝗗𝗲𝗳𝗲𝗻𝗱𝗲𝗿
✦ 𝗛𝗮𝗯𝗶𝗹𝗶𝗱𝗮𝗱
✦ 𝗘𝘀𝗽𝗲𝗰𝗶𝗮𝗹
✦ 𝗖𝘂𝗿𝗮𝗿
✦ 𝗖𝗮𝗿𝗴𝗮𝗿
✦ 𝗥𝗶𝗲𝘀𝗴𝗼

✧══════〔 🏴‍☠️ 𝗢𝗡𝗘 𝗣𝗜𝗘𝗖𝗘 〕══════✧✧ 
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝗰𝗲
✦ 𝗢𝗻𝗲𝗽𝗶𝗲
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝗱𝗲𝘅
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝗶𝗻𝗳𝗼
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝗯𝘂𝘀𝗰𝗮𝗿
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝘁𝗼𝗽

✧══════〔 ⚡ 𝗣𝗢𝗞É𝗠𝗢𝗡 〕══════✧✧ 
✦ 𝗣𝗼𝗸𝗲𝗺𝗼𝗻
✦ 𝗠𝗶𝘀𝗽𝗼𝗸𝗲𝗺𝗼𝗻
✦ 𝗣𝗼𝗸𝗲𝗺𝗼𝗻𝗶𝗻𝗳𝗼
✦ 𝗣𝗼𝗸𝗲𝗯𝘂𝘀𝗰𝗮𝗿
✦ 𝗧𝗼𝗽𝗽𝗼𝗸𝗲𝗺𝗼𝗻

✧══════〔 💰 𝗘𝗖𝗢𝗡𝗢𝗠Í𝗔 〕══════✧✧
✦ 𝗦𝗮𝗹𝗱𝗼
✦ 𝗗𝗮𝗶𝗹𝘆
✦ 𝗧𝗿𝗮𝗯𝗮𝗷𝗮𝗿
✦ 𝗠𝗶𝗻𝗮𝗿
✦ 𝗣𝗲𝘀𝗰𝗮𝗿
✦ 𝗜𝗻𝘃𝗲𝗻𝘁𝗮𝗿𝗶𝗼
✦ 𝗠𝗲𝗿𝗰𝗮𝗱𝗼
✦ 𝗖𝗼𝗺𝗽𝗿𝗮𝗿
✦ 𝗧𝗿𝗮𝗻𝘀𝗳𝗲𝗿𝗶𝗿

✧══════〔 🐾 𝗠𝗔𝗦𝗖𝗢𝗧𝗔𝗦 〕══════✧✧
✦ 𝗠𝗮𝘀𝗰𝗼𝘁𝗮
✦ 𝗖𝗿𝗲𝗮𝗿𝗺𝗮𝘀𝗰𝗼𝘁𝗮
✦ 𝗔𝗹𝗶𝗺𝗲𝗻𝘁𝗮𝗿
✦ 𝗝𝘂𝗴𝗮𝗿
✦ 𝗕𝗮ñar
✦ 𝗗𝗼𝗿𝗺𝗶𝗿
✦ 𝗘𝘀𝘁𝗮𝗱𝗼
✦ 𝗘𝘃𝗼𝗹𝘂𝗰𝗶𝗼𝗻𝗮𝗿
✦ 𝗧𝗶𝗲𝗻𝗱𝗮
✦ 𝗖𝗼𝗺𝗽𝗿𝗮𝗿
✦ 𝗜𝗻𝘃𝗲𝗻𝘁𝗮𝗿𝗶𝗼

✧══════〔 🎯 𝗠𝗜𝗦𝗜𝗢𝗡𝗘𝗦 〕══════✧✧
✦ 𝗠𝗶𝘀𝗶𝗼𝗻𝗲𝘀
✦ 𝗠𝗶𝘀𝗶𝗼𝗻
✦ 𝗠𝗶𝘀𝗶𝗼𝗻𝗲𝘀𝗶𝗻𝗳𝗼
✦ 𝗠𝗶𝘀𝗶𝗼𝗻𝗰𝗼𝗺𝗽𝗹𝗲𝘁𝗮𝗿
✦ 𝗠𝗶𝘀𝗶𝗼𝗻𝗿𝗲𝗰𝗹𝗮𝗺𝗮𝗿

✧══════〔 🎮 𝗝𝗨𝗘𝗚𝗢𝗦 〕══════✧✧
✦ 𝗝𝘂𝗲𝗴𝗼𝘀
✦ 𝗗𝗮𝗱𝗼
✦ 𝗠𝗼𝗻𝗲𝗱𝗮
✦ 𝗔𝗱𝗶𝘃𝗶𝗻𝗮
✦ 𝗣𝗽𝘁
✦ 𝗧𝗿𝗶𝘃𝗶𝗮
✦ 𝗡𝘂𝗺𝗲𝗿𝗼
✦ 𝗦𝘂𝗲𝗿𝘁𝗲
✦ 8ball

✧══════〔 🔮 𝗣𝗥𝗘𝗗𝗜𝗖𝗖𝗜𝗢𝗡𝗘𝗦 〕══════✧✧
✦ 𝗣𝗿𝗲𝗱𝗶𝗰𝗰𝗶𝗼𝗻
✦ 𝗔𝗺𝗼𝗿
✦ 𝗦𝘂𝗲𝗿𝘁𝗲
✦ 𝗥𝗮𝗻𝗱𝗼𝗺
✦ 𝗗𝗶𝗻𝗲𝗿𝗼
✦ 𝗚𝗮𝗺𝗲𝗿
✦ 𝗦𝗼𝗰𝗶𝗮𝗹
✦ 𝗡𝗼𝗰𝘁𝘂𝗿𝗻𝗮
✦ 𝗘𝗽𝗶𝗰𝗮
✦ 𝗧𝗿𝗼𝗹𝗹

✧══════〔 🎰 𝗥𝗨𝗟𝗘𝗧𝗔 〕══════✧✧
✦ 𝗥𝘂𝗹𝗲𝘁𝗮

✧══════〔 🎭 𝗣𝗘𝗥𝗦𝗢𝗡𝗔𝗟𝗜𝗗𝗔𝗗 〕══════✧✧
✦ 𝗣𝗲𝗿𝘀𝗼𝗻𝗮𝗹𝗶𝗱𝗮𝗱
✦ 𝗔𝘃𝗲𝗻𝘁𝘂𝗿𝗲𝗿𝗼
✦ 𝗜𝗻𝘁𝗲𝗹𝗲𝗰𝘁𝘂𝗮𝗹
✦ 𝗚𝗿𝗮𝗰𝗶𝗼𝘀𝗼
✦ 𝗧𝗿𝗮𝘃𝗶𝗲𝘀𝗼
✦ 𝗛𝗲𝗿𝗼𝗲
✦ 𝗠𝗶𝘀𝘁𝗲𝗿𝗶𝗼𝘀𝗼
✦ 𝗘𝗻𝗲𝗿𝗴𝗲𝘁𝗶𝗰𝗼
✦ 𝗧𝗿𝗮𝗻𝗾𝘂𝗶𝗹𝗼
✦ 𝗟𝗶𝗱𝗲𝗿
✦ 𝗖𝗿𝗲𝗮𝘁𝗶𝘃𝗼

✧══════〔 💍 𝗠𝗔𝗧𝗥𝗜𝗠𝗢𝗡𝗜𝗢 〕══════✧✧
✦ 𝗖𝗮𝘀𝗮𝗿 @usuario
✦ 𝗠𝗮𝘁𝗿𝗶𝗺𝗼𝗻𝗶𝗼
✦ 𝗗𝗶𝘃𝗼𝗿𝗰𝗶𝗼

✧══════〔 🎭 𝗥𝗢𝗟𝗘𝗣𝗟𝗔𝗬 〕══════✧✧
✦ 𝗔𝗯𝗿𝗮𝘇𝗮𝗿
✦ 𝗕𝗲𝘀𝗮𝗿
✦ 𝗚𝗼𝗹𝗽𝗲𝗮𝗿
✦ 𝗣𝗮𝘁𝗮𝗱𝗮
✦ 𝗦𝗮𝗹𝘂𝗱𝗮𝗿
✦ 𝗙𝗲𝗹𝗶𝗰𝗶𝘁𝗮𝗿
✦ 𝗥𝗲𝗶𝗿
✦ 𝗟𝗹𝗼𝗿𝗮𝗿
✦ 𝗘𝗻𝗼𝗷𝗮𝗱𝗼
✦ 𝗕𝗮𝗶𝗹𝗮𝗿

✧══════〔 🎉 𝗗𝗜𝗩𝗘𝗥𝗦𝗜Ó𝗡 〕══════✧✧
✦ 𝗦𝗵𝗶𝗽
✦ 𝗖𝗼𝗺𝗽𝗮𝘁𝗶𝗯𝗶𝗹𝗶𝗱𝗮𝗱
✦ 𝗚𝗮𝘆
✦ 𝗖𝗿𝘂𝘀𝗵
✦ 𝗦𝘂𝗲𝗿𝘁𝗲
✦ 𝗙𝗿𝗮𝘀𝗲
✦ 𝗖𝗵𝗶𝘀𝘁𝗲
✦ 𝗩𝗲𝗿𝗱𝗮𝗱
✦ 𝗥𝗲𝘁𝗼
✦ 8ball

✧══════〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 𝗧𝗜𝗧𝗔𝗡 〕══════✧✧

⚙️ CONTROL DEL BOT 
✦ 𝗕𝗼𝘁 on
✦ 𝗕𝗼𝘁 off

📜 REGLAS 
✦ 𝗥𝗲𝗴𝗹𝗮𝘀
✦ 𝗥𝗲𝗴𝗹𝗮𝘀 agregar texto

🔗 ANTISPAM
✦ 𝗔𝗻𝘁𝗶𝘀𝗽𝗮𝗺 on
✦ 𝗔𝗻𝘁𝗶𝘀𝗽𝗮𝗺 off
✦ 𝗔𝗻𝘁𝗶𝘀𝗽𝗮𝗺 estado

⚠️ ADVERTENCIAS 
✦ 𝗔𝗱𝘃𝗲𝗿𝘁𝗶𝗿 @usuario
✦ 𝗔𝗱𝘃𝗲𝗿𝘁𝗶𝗿 @usuario 2
✦ 𝗔𝗱𝘃𝗲𝗿𝘁𝗲𝗻𝗰𝗶𝗮𝘀 @usuario
✦ 𝗗𝗲𝗹𝘄𝗮𝗿𝗻 @usuario 1
✦ 𝗗𝗲𝗹𝘄𝗮𝗿𝗻 @usuario

🔒 BLOQUEO TEMPORAL
✦ 𝗕𝗹𝗼𝗾𝘂𝗲𝗼 @usuario
✦ 𝗗𝗲𝘀𝗯𝗹𝗼𝗾𝘂𝗲𝗼 @usuario

🔔 ALERTAS 
✦ 𝗔𝗹𝗲𝗿𝘁𝘀 on
✦ 𝗔𝗹𝗲𝗿𝘁𝘀 off

✦════════════════════════════✦✦

✧══════〔 ⚔️ 𝗕𝗔𝗧𝗔𝗟𝗟𝗔𝗦 〕══════✧✧
✦ 𝗕𝗮𝘁𝗮𝗹𝗹𝗮 @usuario
✦ 𝗔𝗰𝗲𝗽𝘁𝗮𝗿
✦ 𝗥𝗲𝗰𝗵𝗮𝘇𝗮𝗿
✦ 𝗔𝘁𝗮𝗰𝗮𝗿
✦ 𝗗𝗲𝗳𝗲𝗻𝗱𝗲𝗿
✦ 𝗛𝗮𝗯𝗶𝗹𝗶𝗱𝗮𝗱
✦ 𝗕𝗮𝘁𝗮𝗹𝗹𝗮𝗶𝗻𝗳𝗼
✦ 𝗥𝗲𝗻𝗱𝗶𝗿𝘀𝗲

✧══════〔 👥 𝗚𝗥𝗨𝗣𝗢𝗦 〕══════✧✧
✦ 𝗔𝗱𝗺𝗶𝗻𝘀
✦ 𝗧𝗮𝗴𝗮𝗹𝗹
✦ 𝗛𝗶𝗱𝗲𝘁𝗮𝗴
✦ 𝗥𝗲𝗴𝗹𝗮𝘀
✦ 𝗕𝗶𝗲𝗻𝘃𝗲𝗻𝗶𝗱𝗮
✦ 𝗗𝗲𝘀𝗽𝗲𝗱𝗶𝗱𝗮
✦ 𝗔𝗻𝘁𝗶𝗹𝗶𝗻𝗸
✦ 𝗔𝗻𝘁𝗶𝘀𝗽𝗮𝗺

✧══════〔 ✦ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 𝗘𝗦𝗣𝗘𝗖𝗜𝗔𝗟𝗘𝗦 〕══════✧✧
✦ 𝗗𝘂𝗹𝗰𝗲
✦ 𝗦𝘂𝘀𝘁𝗼
✦ 𝗠𝗮𝗹𝗱𝗶𝗰𝗶𝗼𝗻
✦ 𝗔𝘀𝘂𝘀𝘁𝗮𝗿
✦ 𝗖𝗼𝗺𝗲𝗿
✦ 𝗦𝘂𝘀𝗽𝗶𝗿𝗼
✦ 𝗟𝘂𝗻𝗮𝗿𝗼𝗷𝗮
✦ 𝗠𝗼𝗿𝗱𝗲𝗿
✦ 𝗘𝗹𝗲𝗴𝗮𝗻𝗰𝗶𝗮
✦ 𝗚𝗶𝗳𝗯𝗮𝗶𝗹𝗮𝗿
✦ 𝗚𝗶𝗳𝗶𝗻𝘃𝗼𝗰𝗮𝗿

✧══════〔 📅 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕══════✧✧
✦ 𝗘𝘃𝗲𝗻𝘁𝗼
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 crear
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 lista
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 info
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 participar
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 borrar
✦ 𝗘𝘃𝗲𝗻𝘁𝗼 ayuda

📊 ENCUESTAS
✦ 𝗘𝗻𝗰𝘂𝗲𝘀𝘁𝗮
✦ 𝗩𝗼𝘁𝗮𝗿

🎉 SORTEOS
✦ 𝗦𝗼𝗿𝘁𝗲𝗼

✧══════〔 📥 𝗗𝗘𝗦𝗖𝗔𝗥𝗚𝗔𝗦 〕══════✧✧
✦ 𝗠𝗲𝗱𝗶𝗮𝗳𝗶𝗿𝗲 <enlace>
✦ 𝗠𝗳 <enlace>
✦ 𝗠𝗽𝟰 <enlace o búsqueda>
✦ 𝗬𝘁𝗺𝗽𝟰 <enlace o búsqueda>
✦ 𝗠𝗽𝟰𝗱𝗼𝗰 <enlace>
✦ 𝗣𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘁 <búsqueda o enlace>
✦ 𝗣𝗶𝗻 <búsqueda o enlace>
✦ 𝗣𝗶𝘅𝗶𝘃 <búsqueda o enlace>
✦ 𝗣𝘅 <búsqueda o enlace>
✦ 𝗣𝗶𝘅𝗶𝘃𝗽𝗱𝗳 <búsqueda o enlace>
✦ 𝗬𝘁𝗮𝘂𝗱𝗶𝗼 <enlace o búsqueda>

✧══════〔 🎨 𝗦𝗧𝗜𝗖𝗞𝗘𝗥𝗦 〕══════✧✧
✦ 𝗦𝘁𝗶𝗰𝗸𝗲𝗿
✦ 𝗦𝘁𝗶𝗰𝗸𝗲𝗿𝘁𝗲𝘅𝘁𝗼
✦ 𝗧𝗼𝗶𝗺𝗴
✦ 𝗧𝗮𝗸𝗲

✧══════〔 📖 𝗛𝗜𝗦𝗧𝗢𝗥𝗜𝗔 〕══════✧✧
✦ 𝗛𝗶𝘀𝘁𝗼𝗿𝗶𝗮
✦ 𝗢𝗿𝗶𝗴𝗲𝗻
✦ 𝗔𝘃𝗲𝗻𝘁𝘂𝗿𝗮
✦ 𝗣𝗿𝗼𝗴𝗿𝗲𝘀𝗼
✦ 𝗡𝗶𝘃𝗲𝗹𝗲𝘀
✦ 𝗟𝗼𝗴𝗿𝗼𝘀
✦ 𝗖𝗮𝗽𝗶𝘁𝘂𝗹𝗼𝘀
✦ 𝗗𝗲𝘀𝘁𝗶𝗻𝗼
✦ 𝗙𝘂𝘁𝘂𝗿𝗼
✦ 𝗟𝗲𝘆𝗲𝗻𝗱𝗮

✧══════〔 ⚔️ 𝗖𝗟𝗔𝗡𝗘𝗦 𝗧𝗜𝗧𝗔𝗡 〕══════✧✧
✦ 𝗖𝗿𝗲𝗮𝗿𝗰𝗹𝗮𝗻 <nombre>
✦ 𝗖𝗹𝗮𝗻
✦ 𝗖𝗹𝗮𝗻𝗶𝗻𝗳𝗼
✦ 𝗨𝗻𝗶𝗿𝗺𝗲 <nombre>
✦ 𝗦𝗮𝗹𝗶𝗿𝗰𝗹𝗮𝗻
✦ 𝗜𝗻𝘃𝗶𝘁𝗮𝗿𝗰𝗹𝗮𝗻 @usuario
✦ 𝗔𝗰𝗲𝗽𝘁𝗮𝗿𝗰𝗹𝗮𝗻
✦ 𝗥𝗲𝗰𝗵𝗮𝘇𝗮𝗿𝗰𝗹𝗮𝗻
✦ 𝗥𝗮𝗻𝗴𝗼𝗰𝗹𝗮𝗻 @usuario <rango>
✦ 𝗘𝘅𝗽𝘂𝗹𝘀𝗮𝗿𝗰𝗹𝗮𝗻 @usuario
✦ 𝗚𝘂𝗲𝗿𝗿𝗮𝗰𝗹𝗮𝗻 <nombre>
✦ 𝗥𝗮𝗻𝗸𝗶𝗻𝗴𝗰𝗹𝗮𝗻
✦ 𝗗𝗶𝘀𝗼𝗹𝘃𝗲𝗿𝗰𝗹𝗮𝗻

✧══════〔 👑 𝗥𝗔𝗡𝗞𝗜𝗡𝗚 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 〕══════✧✧
✦ 𝗥𝗮𝗻𝗸𝗶𝗻𝗴𝗽𝗿𝗲𝗺𝗶𝘂𝗺
✦ 𝗧𝗼𝗽
✦ 𝗠𝗶-𝗿𝗮𝗻𝗸𝗶𝗻𝗴

✧══════〔 🐾 𝗥𝗔𝗖𝗛𝗔 𝗔𝗡𝗜𝗠𝗔𝗟 〕══════✧✧
✦ 𝗥𝗮𝗰𝗵𝗮
✦ 𝗥𝗮𝗰𝗵𝗮𝗲𝘀𝘁𝗮𝗱𝗼
✦ 𝗥𝗮𝗰𝗵𝗮𝗹𝗶𝘀𝘁𝗮

✧══════〔 🎖️ 𝗧Í𝗧𝗨𝗟𝗢𝗦 〕══════✧✧
✦ 𝗧𝗶𝘁𝘂𝗹𝗼
✦ 𝗧𝗶𝘁𝘂𝗹𝗼𝘀
✦ 𝗧𝗶𝘁𝘂𝗹𝗼𝗲𝘀𝘁𝗮𝗱𝗼

✧══════〔 🃏 𝗖𝗔𝗥𝗧𝗔𝗦 〕══════✧✧
✦ 𝗣𝗼𝗸𝗲𝗺𝗼𝗻
✦ 𝗢𝗻𝗲𝗽𝗶𝗲𝗰𝗲

✧══════〔 🏆 𝗘𝗝É𝗥𝗖𝗜𝗧𝗢 𝗗𝗢𝗥𝗔𝗗𝗢 〕══════✧✧
✦ 𝗘𝗷𝗲𝗿𝗰𝗶𝘁𝗼
✦ 𝗥𝗲𝗰𝗹𝘂𝘁𝗮𝗿
✦ 𝗔𝘁𝗮𝗰𝗮𝗿 @usuario
✦ 𝗗𝗲𝗳𝗲𝗻𝗱𝗲𝗿
✦ 𝗙𝗼𝗿𝘁𝗮𝗹𝗲𝘇𝗮
✦ 𝗘𝗻𝘁𝗿𝗲𝗻𝗮𝗿

✧══════〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 〕══════✧✧
✦ 𝗣𝗿𝗼𝗺𝗼𝘁𝗲 @usuario
✦ 𝗗𝗲𝗺𝗼𝘁𝗲 @usuario
✦ 𝗞𝗶𝗰𝗸 @usuario
✦ 𝗔𝗱𝗱 número
✦ 𝗠𝘂𝘁𝗲
✦ 𝗨𝗻𝗺𝘂𝘁𝗲
✦ 𝗪𝗮𝗿𝗻 @usuario

✧══════〔 🏝️ 𝗜𝗦𝗟𝗔 〕══════✧✧
✦ 𝗜𝘀𝗹𝗮
✦ 𝗔𝗱𝗼𝗽𝘁𝗮𝗿
✦ 𝗘𝘅𝗽𝗹𝗼𝗿𝗮𝗿
✦ 𝗖𝗼𝗻𝘀𝘁𝗿𝘂𝗶𝗿
✦ 𝗜𝗻𝘃𝗲𝗻𝘁𝗮𝗿𝗶𝗼
✦ 𝗜𝘀𝗹𝗮𝘀𝘁𝗮𝘁𝘀
✦ 𝗜𝘀𝗹𝗮𝗿𝗮𝗻𝗸𝗶𝗻𝗴

✧══════〔 ✦📖 𝗟𝗜𝗕𝗥𝗢 𝗣𝗥𝗢𝗛𝗜𝗕𝗜𝗗𝗢 〕══════✧✧
✦ 𝗟𝗶𝗯𝗿𝗼
✦ 𝗛𝗲𝗰𝗵𝗶𝘇𝗼
✦ 𝗛𝗲𝗰𝗵𝗶𝘇𝗼 @usuario
✦ 𝗢𝗷𝗼
✦ 𝗜𝗻𝘃𝗼𝗰𝗮𝗿
✦ 𝗠𝗮𝗹𝗱𝗶𝗰𝗶𝗼𝗻 @usuario
✦ 𝗣𝗿𝗼𝘁𝗲𝗰𝗰𝗶𝗼𝗻
✦ 𝗥𝗶𝘁𝘂𝗮𝗹

✧══════〔 👹 𝗕𝗢𝗦𝗦 〕══════✧✧
✦ 𝗕𝗼𝘀𝘀
✦ 𝗕𝗼𝘀𝘀𝗲𝘀𝘁𝗮𝗱𝗼

✧══════〔 🎉 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 〕══════✧✧
✦ 𝗘𝘃𝗲𝗻𝘁𝗼
✦ 𝗘𝘃𝗲𝗻𝘁𝗼𝘀

✧══════〔 🌑 𝗠𝗔𝗚𝗜𝗖𝗞𝗔 𝗠Á𝗫𝗜𝗠𝗔 〕══════✧✧
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮 estado
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮 despertar
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮 entrenar
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮 hechizo
✦ 𝗠𝗮𝗴𝗶𝗰𝗸𝗮 maxima
✦ 𝗠𝗮𝗴𝗶

✧══════〔 🟢 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗕Á𝗦𝗜𝗖𝗢𝗦 〕══════✧✧
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 ayuda
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 estado
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 activar
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 desactivar
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 demo
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 memoria
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 eventos
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 ideas
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 acciones
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 estadisticas

✧══════〔 🔴 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗔𝗩𝗔𝗡𝗭𝗔𝗗𝗢𝗦 〕══════✧✧
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 diagnostico
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 informe
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 seguridad
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 recordar <texto>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 olvidar <texto>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 personalidad <tipo>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 personalidades
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 tono <texto>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 probabilidad <0-50>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 idea <propuesta>
✦ 𝗩𝗶𝗱𝗮𝗽𝗿𝗼𝗽𝗶𝗮 revisar

✧══════〔 ⚙️ 𝗖𝗢𝗡𝗙𝗜𝗚𝗨𝗥𝗔𝗖𝗜Ó𝗡 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕══════✧✧
✦ 𝗟𝗶𝗻𝗸𝗴𝗿𝘂𝗽𝗼
✦ 𝗦𝗲𝘁𝗻𝗼𝗺𝗯𝗿𝗲
✦ 𝗦𝗲𝘁𝗱𝗲𝘀𝗰𝗿𝗶𝗽𝗰𝗶𝗼𝗻
✦ 𝗚𝗿𝘂𝗽𝗼
✦ 𝗖𝗲𝗿𝗿𝗮𝗿
✦ 𝗔𝗯𝗿𝗶𝗿

✧══════〔 🛠️ 𝗛𝗘𝗥𝗥𝗔𝗠𝗜𝗘𝗡𝗧𝗔𝗦 〕══════✧✧
✦ 𝗛𝗼𝗿𝗮
✦ 𝗙𝗲𝗰𝗵𝗮
✦ 𝗜𝗱
✦ 𝗥𝗮𝗻𝗱𝗼𝗺
✦ 𝗖𝗮𝗹𝗰𝘂𝗹𝗮𝗱𝗼𝗿𝗮
✦ 𝗠𝗮𝘆𝘂𝘀𝗰𝘂𝗹𝗮𝘀
✦ 𝗠𝗶𝗻𝘂𝘀𝗰𝘂𝗹𝗮𝘀
✦ 𝗣𝗶𝗻𝗴

✧══════〔 ⚙️ 𝗔𝗝𝗨𝗦𝗧𝗘𝗦 〕══════✧✧
✦ 𝗖𝗼𝗻𝗳𝗶𝗴𝗴𝗿𝘂𝗽𝗼
✦ 𝗘𝘀𝘁𝗮𝗱𝗼𝗴𝗿𝘂𝗽𝗼
✦ 𝗕𝗶𝗲𝗻𝘃𝗲𝗻𝗶𝗱𝗮𝗲𝘀𝘁𝗮𝗱𝗼
✦ 𝗗𝗲𝘀𝗽𝗲𝗱𝗶𝗱𝗮𝗲𝘀𝘁𝗮𝗱𝗼
✦ 𝗔𝗻𝘁𝗶𝗹𝗶𝗻𝗸𝗲𝘀𝘁𝗮𝗱𝗼
✦ 𝗔𝗻𝘁𝗶𝘀𝗽𝗮𝗺𝗲𝘀𝘁𝗮𝗱𝗼

✧══════〔 👑 𝗢𝗪𝗡𝗘𝗥 〕══════✧✧
✦ 𝗕𝗼𝘁𝘀𝘁𝗮𝘁𝘂𝘀
✦ 𝗕𝗿𝗼𝗮𝗱𝗰𝗮𝘀𝘁
✦ 𝗦𝗵𝘂𝘁𝗱𝗼𝘄𝗻

✧━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✧
🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡
✧ TITANBOT • Sistema v3.1.0
✧ Que comience una nueva aventura.
✧━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✧`;;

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
