// =====================================================
// 🤖 IA TITAN — Groq
// Uso:
//   .ia pregunta aquí       -> consulta individual
//   .ia iniciar             -> activa conversación continua
//   .ia salir               -> termina la conversación
//   .ia limpiar             -> borra el contexto de esta conversación
//
// La conversación continua se guarda en memoria RAM por chat/usuario.
// No modifica bases de datos ni archivos de sesión.
// =====================================================

const sesiones = new Map();
const MAX_MENSAJES = 12;
const MAX_TEXTO = 6000;
const MODELO = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const comandos = new Set(["ia"]);

function claveSesion(chat, usuario) {
  return `${chat}:${usuario}`;
}

function obtenerTextoRespuesta(data) {
  return data?.choices?.[0]?.message?.content?.trim() || "";
}

async function consultarGroq(mensajes) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Falta configurar GROQ_API_KEY en el archivo .env.");
  }

  const respuesta = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODELO,
      messages: [
        {
          role: "system",
          content:
            "Eres TITANBOT IA, un asistente virtual útil, claro y amable. " +
            "Responde en español salvo que el usuario pida otro idioma. " +
            "Explica con claridad y adapta el nivel de detalle a la pregunta. " +
            "No inventes datos; si no sabes algo, dilo. " +
            "Mantén un trato respetuoso y apropiado para adolescentes. " +
            "No ayudes a realizar actividades peligrosas, ilegales o dañinas."
        },
        ...mensajes
      ],
      temperature: 0.7,
      max_tokens: 900
    })
  });

  let data;
  try {
    data = await respuesta.json();
  } catch {
    throw new Error("Groq devolvió una respuesta que no se pudo leer.");
  }

  if (!respuesta.ok) {
    const detalle = data?.error?.message || `Error HTTP ${respuesta.status}`;
    throw new Error(detalle);
  }

  const texto = obtenerTextoRespuesta(data);
  if (!texto) throw new Error("La IA no devolvió una respuesta.");
  return texto.slice(0, MAX_TEXTO);
}

async function generarRespuesta(texto, historial = []) {
  return consultarGroq([
    ...historial,
    { role: "user", content: String(texto).slice(0, MAX_TEXTO) }
  ]);
}

async function manejarMensajeLibre(sock, chat, usuario, texto, msg) {
  const key = claveSesion(chat, usuario);
  if (!sesiones.has(key)) return false;

  const contenido = String(texto || "").trim();
  if (!contenido) return false;

  const historial = sesiones.get(key) || [];
  try {
    const respuesta = await generarRespuesta(contenido, historial);
    historial.push({ role: "user", content: contenido.slice(0, MAX_TEXTO) });
    historial.push({ role: "assistant", content: respuesta });
    sesiones.set(key, historial.slice(-MAX_MENSAJES));

    await sock.sendMessage(chat, {
      text: `🤖 *TITANBOT IA*\n\n${respuesta}`
    }, { quoted: msg });
  } catch (error) {
    await sock.sendMessage(chat, {
      text: `❌ *TITANBOT IA*\n\nNo pude responder en este momento.\n\n${String(error.message || error).slice(0, 250)}`
    }, { quoted: msg });
  }
  return true;
}

async function ejecutar(sock, chat, comando, args, usuario, msg) {
  if (comando !== "ia") return false;

  const key = claveSesion(chat, usuario);
  const entrada = String(args.join(" ") || "").trim();

  if (/^(salir|detener|cerrar)$/i.test(entrada)) {
    const estabaActiva = sesiones.has(key);
    sesiones.delete(key);
    await sock.sendMessage(chat, {
      text: estabaActiva
        ? "🤖 *TITANBOT IA*\n\n✅ Conversación finalizada. Para volver a hablar, escribe *.ia iniciar*."
        : "🤖 No tenías una conversación continua activa."
    }, { quoted: msg });
    return true;
  }

  if (/^(limpiar|borrar)$/i.test(entrada)) {
    const activa = sesiones.has(key);
    if (activa) sesiones.set(key, []);
    await sock.sendMessage(chat, {
      text: activa
        ? "🧹 Se borró el contexto de tu conversación. Puedes seguir hablando."
        : "No tienes una conversación activa para limpiar."
    }, { quoted: msg });
    return true;
  }

  if (/^(iniciar|inicio|conversar)$/i.test(entrada)) {
    sesiones.set(key, []);
    await sock.sendMessage(chat, {
      text:
        "🤖 *TITANBOT IA — CONVERSACIÓN ACTIVADA*\n\n" +
        "¡Hola! Ya puedes escribirme normalmente, sin prefijo.\n\n" +
        "Para terminar: *.ia salir*\n" +
        "Para borrar el contexto: *.ia limpiar*"
    }, { quoted: msg });
    return true;
  }

  if (!entrada) {
    await sock.sendMessage(chat, {
      text:
        "🤖 *TITANBOT IA*\n\n" +
        "Puedes preguntarme directamente:\n" +
        "• *.ia ¿Qué es la inteligencia artificial?*\n\n" +
        "O iniciar una conversación continua:\n" +
        "• *.ia iniciar*\n\n" +
        "Finalizar: *.ia salir*\n" +
        "Borrar contexto: *.ia limpiar*"
    }, { quoted: msg });
    return true;
  }

  try {
    const respuesta = await generarRespuesta(entrada);
    await sock.sendMessage(chat, {
      text: `🤖 *TITANBOT IA*\n\n${respuesta}`
    }, { quoted: msg });
  } catch (error) {
    await sock.sendMessage(chat, {
      text:
        "❌ *TITANBOT IA*\n\n" +
        "No pude responder en este momento.\n" +
        `${String(error.message || error).slice(0, 250)}`
    }, { quoted: msg });
  }

  return true;
}

module.exports = {
  comandos,
  ejecutar,
  manejarMensajeLibre
};
