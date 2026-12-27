// ==========================================
// TITANBOT v3.1
// HERRAMIENTAS.JS
// Herramientas generales del bot.
// ==========================================

const QRCode = require("qrcode");

async function herramientas(sock, chat, comando, args = [], id) {
  const cmd = String(comando || "").toLowerCase();

  // ========================================
  // MENÚ DE HERRAMIENTAS
  // ========================================

  if (cmd === "herramientas" || cmd === "herramienta") {
    await sock.sendMessage(chat, {
      text:
`╔══════════════════════════╗
       🛠️ *HERRAMIENTAS*
╚══════════════════════════╝

🕐 .hora
📅 .fecha
🆔 .id
🎲 .random
🧮 .calculadora
🔠 .mayusculas
🔡 .minusculas
🌐 .traducir <idioma> <texto>
🔊 .tts <texto>
📱 .qr <texto o enlace>
🖼️ .toimg (también está en Stickers)

⚡ *TitanBot v3.1*`
    });
    return true;
  }

  // ========================================
  // HORA
  // ========================================

  if (cmd === "hora") {
    const ahora = new Date();
    const hora = ahora.toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZone: "America/Bogota"
    });

    await sock.sendMessage(chat, {
      text: `🕐 *HORA ACTUAL*\n\n🇨🇴 Colombia: ${hora}`
    });
    return true;
  }

  // ========================================
  // FECHA
  // ========================================

  if (cmd === "fecha") {
    const ahora = new Date();
    const fecha = ahora.toLocaleDateString("es-CO", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "America/Bogota"
    });

    await sock.sendMessage(chat, {
      text: `📅 *FECHA ACTUAL*\n\n🇨🇴 ${fecha}`
    });
    return true;
  }

  // ========================================
  // ID
  // ========================================

  if (cmd === "id") {
    await sock.sendMessage(chat, {
      text: `🆔 *ID DEL CHAT*\n\n${chat}\n\n👤 Tu ID:\n${id}`
    });
    return true;
  }

  // ========================================
  // RANDOM
  // ========================================

  if (cmd === "random") {
    const minimo = Number.parseInt(args[0], 10) || 1;
    const maximo = Number.parseInt(args[1], 10) || 100;

    if (minimo >= maximo) {
      await sock.sendMessage(chat, {
        text: "❌ El primer número debe ser menor que el segundo."
      });
      return true;
    }

    const numero = Math.floor(Math.random() * (maximo - minimo + 1)) + minimo;
    await sock.sendMessage(chat, {
      text: `🎲 *NÚMERO ALEATORIO*\n\n🔢 Resultado: *${numero}*`
    });
    return true;
  }

  // ========================================
  // CALCULADORA
  // ========================================

  if (cmd === "calculadora" || cmd === "calc") {
    if (!args.length) {
      await sock.sendMessage(chat, {
        text:
`🧮 *CALCULADORA*

Uso:
.calculadora 10 + 5
.calculadora 20 * 4
.calculadora 100 / 5
.calculadora 50 - 20`
      });
      return true;
    }

    const expresion = args.join(" ");
    if (!/^[0-9+\-*/().%\s]+$/.test(expresion)) {
      await sock.sendMessage(chat, {
        text: "❌ Solo puedes utilizar números y operaciones matemáticas básicas."
      });
      return true;
    }

    try {
      const resultado = Function(`"use strict"; return (${expresion})`)();
      if (!Number.isFinite(resultado)) throw new Error("Resultado inválido");

      await sock.sendMessage(chat, {
        text: `🧮 *CALCULADORA*\n\n📌 Operación:\n${expresion}\n\n✅ Resultado:\n*${resultado}*`
      });
    } catch {
      await sock.sendMessage(chat, {
        text: "❌ No pude calcular esa operación."
      });
    }
    return true;
  }

  // ========================================
  // MAYÚSCULAS
  // ========================================

  if (cmd === "mayusculas" || cmd === "mayus") {
    if (!args.length) {
      await sock.sendMessage(chat, {
        text: "❌ Escribe un texto.\n\nEjemplo:\n.mayusculas hola mundo"
      });
      return true;
    }

    await sock.sendMessage(chat, {
      text: `🔠 *MAYÚSCULAS*\n\n${args.join(" ").toUpperCase()}`
    });
    return true;
  }

  // ========================================
  // MINÚSCULAS
  // ========================================

  if (cmd === "minusculas" || cmd === "minus") {
    if (!args.length) {
      await sock.sendMessage(chat, {
        text: "❌ Escribe un texto.\n\nEjemplo:\n.minusculas HOLA MUNDO"
      });
      return true;
    }

    await sock.sendMessage(chat, {
      text: `🔡 *MINÚSCULAS*\n\n${args.join(" ").toLowerCase()}`
    });
    return true;
  }

  // ========================================
  // TRADUCIR
  // Uso: .traducir en Hola, ¿cómo estás?
  // ========================================

  if (cmd === "traducir" || cmd === "translate") {
    if (args.length < 2) {
      await sock.sendMessage(chat, {
        text:
`🌐 *TRADUCTOR TITANBOT*

Uso:
.traducir <idioma> <texto>

Ejemplos:
.traducir en Hola, ¿cómo estás?
.traducir es Good morning
.traducir fr Te deseo un buen día

Puedes usar códigos como es, en, fr, pt, it o de.`
      });
      return true;
    }

    const idioma = String(args[0]).toLowerCase();
    const texto = args.slice(1).join(" ").trim();

    if (!/^[a-z]{2,5}(-[a-z]{2,5})?$/i.test(idioma) || !texto) {
      await sock.sendMessage(chat, {
        text: "❌ Indica un idioma válido y el texto que quieres traducir."
      });
      return true;
    }

    if (texto.length > 1500) {
      await sock.sendMessage(chat, {
        text: "⚠️ El texto es demasiado largo. El límite es de 1500 caracteres."
      });
      return true;
    }

    try {
      const url = new URL("https://translate.googleapis.com/translate_a/single");
      url.searchParams.set("client", "gtx");
      url.searchParams.set("sl", "auto");
      url.searchParams.set("tl", idioma);
      url.searchParams.set("dt", "t");
      url.searchParams.set("q", texto);

      const respuesta = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 TITANBOT" },
        signal: AbortSignal.timeout(15000)
      });

      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const datos = await respuesta.json();
      const traduccion = Array.isArray(datos?.[0])
        ? datos[0].map(parte => parte?.[0] || "").join("")
        : "";

      if (!traduccion) throw new Error("No se recibió traducción");

      await sock.sendMessage(chat, {
        text:
`╭━━━〔 🌐 TRADUCTOR TITANBOT 〕━━━╮

📝 *Texto original:*
${texto}

🔄 *Traducción (${idioma}):*
${traduccion}

╰━━━━━━━━━━━━━━━━━━━━━━╯`
      });
    } catch (error) {
      console.error("Error en .traducir:", error?.message || error);
      await sock.sendMessage(chat, {
        text: "❌ No pude realizar la traducción. Comprueba tu conexión e inténtalo de nuevo."
      });
    }
    return true;
  }

  // ========================================
  // TEXTO A VOZ
  // Uso: .tts Hola, bienvenidos a TITANBOT
  // ========================================

  if (cmd === "tts" || cmd === "textoavoz") {
    const texto = args.join(" ").trim();

    if (!texto) {
      await sock.sendMessage(chat, {
        text: "🔊 *TEXTO A VOZ*\n\nUso:\n.tts Hola, bienvenidos a TITANBOT"
      });
      return true;
    }

    if (texto.length > 180) {
      await sock.sendMessage(chat, {
        text: "⚠️ El texto es demasiado largo. El límite para el audio es de 180 caracteres."
      });
      return true;
    }

    try {
      const url = new URL("https://translate.google.com/translate_tts");
      url.searchParams.set("ie", "UTF-8");
      url.searchParams.set("q", texto);
      url.searchParams.set("tl", "es");
      url.searchParams.set("client", "tw-ob");

      const respuesta = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0",
          "Referer": "https://translate.google.com/"
        },
        signal: AbortSignal.timeout(20000)
      });

      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const audio = Buffer.from(await respuesta.arrayBuffer());

      if (!audio.length || audio.length < 100) {
        throw new Error("Audio vacío");
      }

      await sock.sendMessage(chat, {
        audio,
        mimetype: "audio/mpeg",
        fileName: "titanbot-voz.mp3",
        ptt: false
      });
    } catch (error) {
      console.error("Error en .tts:", error?.message || error);
      await sock.sendMessage(chat, {
        text: "❌ No pude generar el audio en este momento. Comprueba la conexión e inténtalo de nuevo."
      });
    }
    return true;
  }

  // ========================================
  // GENERAR CÓDIGO QR
  // ========================================

  if (cmd === "qr" || cmd === "qrcode") {
    const contenido = args.join(" ").trim();

    if (!contenido) {
      await sock.sendMessage(chat, {
        text: "📱 *GENERADOR QR*\n\nUso:\n.qr https://ejemplo.com\n.qr Hola, este es mi código"
      });
      return true;
    }

    if (contenido.length > 2000) {
      await sock.sendMessage(chat, {
        text: "⚠️ El contenido es demasiado largo. El límite es de 2000 caracteres."
      });
      return true;
    }

    try {
      const imagen = await QRCode.toBuffer(contenido, {
        type: "png",
        errorCorrectionLevel: "M",
        margin: 2,
        width: 700
      });

      await sock.sendMessage(chat, {
        image: imagen,
        caption:
`╭━━━〔 📱 CÓDIGO QR 〕━━━╮

✅ Tu código QR está listo.
Escanéalo con la cámara para leer su contenido.

╰━━━━━━━━━━━━━━━━━━━━━━╯`
      });
    } catch (error) {
      console.error("Error en .qr:", error?.message || error);
      await sock.sendMessage(chat, {
        text: "❌ No pude generar el código QR."
      });
    }
    return true;
  }

  // ========================================
  // PING (alias; el módulo inicio también lo maneja)
  // ========================================

  if (cmd === "ping") {
    const inicio = Date.now();
    await sock.sendMessage(chat, { text: "🏓 Calculando velocidad..." });
    const velocidad = Date.now() - inicio;

    await sock.sendMessage(chat, {
      text: `🏓 *PONG*\n\n⚡ Procesamiento del envío: *${velocidad} ms*\n🟢 Estado: ONLINE`
    });
    return true;
  }

  return false;
}

module.exports = herramientas;
module.exports.herramientas = herramientas;
