// =====================================================
// ⚖️ TÉRMINOS Y CRÉDITOS — TITANBOT
// Texto propio. La licencia de cada dependencia conserva sus
// propios términos; no se atribuye una licencia no verificada al bot.
// =====================================================

module.exports = async function terminos(sock, chat, comando, args, id, msg) {
  if (!["terminos", "terms", "licencia"].includes(String(comando || "").toLowerCase())) {
    return false;
  }

  const texto =
    "╭━━━━━━━━〔 ⚖️ TÉRMINOS DE TITANBOT 〕━━━━━━━━╮\n\n" +
    "🤖 *TITANBOT · Asistente multifuncional*\n\n" +
    "1. *Uso responsable*\n" +
    "Utiliza el bot de forma respetuosa y evita el spam, el acoso o cualquier actividad que perjudique a otros participantes.\n\n" +
    "2. *Contenido y derechos*\n" +
    "No uses TITANBOT para distribuir contenido sin autorización. Cada usuario es responsable de los enlaces y archivos que comparte o solicita.\n\n" +
    "3. *Servicios externos*\n" +
    "Algunas funciones pueden depender de APIs, plataformas o servicios de terceros. Su disponibilidad, condiciones y políticas pueden cambiar sin previo aviso.\n\n" +
    "4. *Privacidad*\n" +
    "No compartas contraseñas, códigos de verificación ni información privada en los comandos. El funcionamiento y almacenamiento de datos depende de cada módulo y de la configuración del servidor.\n\n" +
    "5. *Disponibilidad*\n" +
    "Las funciones pueden presentar interrupciones, límites o errores. No se garantiza disponibilidad permanente ni resultados de servicios externos.\n\n" +
    "6. *Marcas y atribuciones*\n" +
    "TITANBOT no está afiliado, patrocinado ni respaldado por WhatsApp, Instagram o Meta. Las marcas y servicios de terceros pertenecen a sus respectivos titulares. Las dependencias utilizadas conservan sus licencias y avisos originales.\n\n" +
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n" +
    "⚡ *TITANBOT* · Información de uso\n" +
    "Al utilizar el bot, aceptas usar sus funciones de manera responsable.\n" +
    "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯";

  await sock.sendMessage(chat, { text: texto }, { quoted: msg });
  return true;
};
