
const axios = require("axios");

module.exports = async (sock, chat, comando, args, id, msg) => {
  try {
    const username = args?.[0]?.replace(/^@/, "").trim();

    if (!username) {
      return await sock.sendMessage(chat, {
        text: "⚡ Uso correcto:\n.tiktokstalk usuario\n\nEjemplo:\n.tiktokstalk angelchilakiles"
      }, { quoted: msg });
    }

    await sock.sendMessage(chat, {
      text: "🔎 Consultando perfil de TikTok..."
    }, { quoted: msg });

    const url = `https://api.ryuzei.xyz/stalk/tiktok?username=${encodeURIComponent(username)}`;

    const response = await axios.get(url, {
      timeout: 20000
    });

    const result = response.data;

    if (!result.status || !result.data) {
      return await sock.sendMessage(chat, {
        text: "❌ No se pudo encontrar el perfil de TikTok."
      }, { quoted: msg });
    }

    const user = result.data;

    const formatNumber = (number) =>
      Number(number || 0).toLocaleString("es-CO");

    const caption = `
╭━━━〔 🎵 TIKTOK STALK 〕━━━╮

👤 Nombre: ${user.nickname || "Desconocido"}
📛 Usuario: @${user.username || username}

📝 Biografía:
${user.description || "Sin biografía"}

╭━━━〔 📊 ESTADÍSTICAS 〕━━━╮

👥 Seguidores: ${formatNumber(user.followers)}
➡️ Siguiendo: ${formatNumber(user.followings)}
❤️ Me gusta: ${formatNumber(user.likes)}
🎬 Videos: ${formatNumber(user.videos)}

📅 Creación: ${user.createdAt || "Desconocida"}

╰━━━━━━━━━━━━━━━━━━━━━━╯
⚡ TITANBOT
    `.trim();

    if (user.avatar) {
      await sock.sendMessage(chat, {
        image: { url: user.avatar },
        caption
      }, { quoted: msg });
    } else {
      await sock.sendMessage(chat, {
        text: caption
      }, { quoted: msg });
    }

    return true;

  } catch (error) {
    console.error("Error TikTok Stalk:", error);

    await sock.sendMessage(chat, {
      text: "❌ Error consultando TikTok.\nIntenta nuevamente más tarde."
    }, { quoted: msg });

    return false;
  }
};
