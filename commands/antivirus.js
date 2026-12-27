// =====================================================
// 🛡️ ANTIVIRUS DE ENLACES — VirusTotal API v3
// Requiere: VIRUSTOTAL_API_KEY en el archivo .env
// No descarga ni abre el enlace enviado por el usuario.
// =====================================================

const historial = [];
const MAX_HISTORIAL = 8;

function esHostNoPublico(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  // Se rechazan IP literales para evitar ambigüedades con rangos privados/locales.
  if (/^[0-9.]+$/.test(host) || host.includes(":")) return true;
  return false;
}

function normalizarEnlace(valor) {
  const texto = String(valor || "").trim();
  if (!texto || texto.length > 2048) return null;
  let url;
  try {
    url = new URL(texto);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  if (url.username || url.password || esHostNoPublico(url.hostname)) return null;
  return url.toString();
}

async function vtFetch(url, apiKey, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "x-apikey": apiKey,
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(20000)
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch {}
  if (!response.ok) {
    const error = new Error(data?.error?.message || `VirusTotal respondió HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

async function antivirus(sock, chat, args = []) {
  const sub = String(args[0] || "").toLowerCase();
  const apiKey = process.env.VIRUSTOTAL_API_KEY;

  if (sub === "estado") {
    await sock.sendMessage(chat, { text:
      `╭━━━〔 🛡️ ESTADO DEL ANTIVIRUS 〕━━━╮\n\n` +
      `${apiKey ? "🟢" : "🔴"} API VirusTotal: ${apiKey ? "Clave configurada" : "Falta configurar la clave"}\n` +
      `📚 Historial en memoria: ${historial.length} análisis\n` +
      `⚠️ Este módulo revisa enlaces; no es un antivirus del teléfono.\n\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
    return true;
  }

  if (sub === "historial") {
    const lineas = historial.length
      ? historial.slice().reverse().map((x, i) => `${i + 1}. ${x.url}\n   ${x.resultado}`).join("\n\n")
      : "Todavía no hay análisis en esta sesión.";
    await sock.sendMessage(chat, { text:
      `╭━━━〔 📋 HISTORIAL DE ANÁLISIS 〕━━━╮\n\n${lineas}\n\n` +
      `ℹ️ El historial se borra cuando se reinicia el bot.\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
    return true;
  }

  const enlace = normalizarEnlace(args.join(" "));
  if (!enlace) {
    await sock.sendMessage(chat, { text:
      `╭━━━〔 🛡️ ANTIVIRUS DE ENLACES 〕━━━╮\n\n` +
      `🔎 Uso: .antivirus https://ejemplo.com\n\n` +
      `📌 .antivirus estado — Estado de la API.\n` +
      `📌 .antivirus historial — Últimos análisis.\n\n` +
      `⚠️ Solo acepta enlaces HTTP/HTTPS públicos. No envíes enlaces privados.\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
    return true;
  }

  if (!apiKey) {
    await sock.sendMessage(chat, { text:
      `🔴 Falta configurar VirusTotal.\n\nAgrega esta línea a tu archivo .env:\nVIRUSTOTAL_API_KEY=TU_CLAVE\n\n` +
      `No compartas tu clave API en el chat.`
    });
    return true;
  }

  await sock.sendMessage(chat, { text:
    `🛡️ Analizando el enlace con VirusTotal...\n\n` +
    `🔗 ${enlace}\n\n` +
    `⏳ Puede tardar unos segundos. El enlace se envía a VirusTotal para su análisis.`
  });

  try {
    const body = new URLSearchParams({ url: enlace });
    const creado = await vtFetch("https://www.virustotal.com/api/v3/urls", apiKey, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body
    });
    const analysisId = creado?.data?.id;
    if (!analysisId) throw new Error("VirusTotal no devolvió el identificador del análisis.");

    let analisis = null;
    for (let intento = 0; intento < 3; intento++) {
      await new Promise(resolve => setTimeout(resolve, 1800));
      analisis = await vtFetch(`https://www.virustotal.com/api/v3/analyses/${encodeURIComponent(analysisId)}`, apiKey);
      if (analisis?.data?.attributes?.status === "completed") break;
    }

    const attrs = analisis?.data?.attributes || {};
    if (attrs.status !== "completed") {
      historial.push({ url: enlace, resultado: "Análisis pendiente" });
      if (historial.length > MAX_HISTORIAL) historial.shift();
      await sock.sendMessage(chat, { text:
        `⏳ El análisis sigue en proceso.\n\n` +
        `VirusTotal todavía no entrega el resultado. Intenta de nuevo más tarde.\n` +
        `No significa que el enlace sea seguro ni peligroso.`
      });
      return true;
    }

    const stats = attrs.stats || {};
    const maliciosos = Number(stats.malicious || 0);
    const sospechosos = Number(stats.suspicious || 0);
    const inofensivos = Number(stats.harmless || 0);
    const sinDeteccion = Number(stats.undetected || 0);
    let veredicto;
    if (maliciosos > 0) veredicto = "🔴 DETECCIONES MALICIOSAS";
    else if (sospechosos > 0) veredicto = "🟠 RESULTADO SOSPECHOSO";
    else veredicto = "🟡 SIN DETECCIONES EN ESTE ANÁLISIS";

    const resultado = `${veredicto} (${maliciosos} maliciosos, ${sospechosos} sospechosos)`;
    historial.push({ url: enlace, resultado });
    if (historial.length > MAX_HISTORIAL) historial.shift();

    await sock.sendMessage(chat, { text:
      `╭━━━〔 🛡️ INFORME VIRUSTOTAL 〕━━━╮\n\n` +
      `🔗 Enlace: ${enlace}\n\n` +
      `📊 Resultado: ${veredicto}\n\n` +
      `🔴 Maliciosos: ${maliciosos}\n` +
      `🟠 Sospechosos: ${sospechosos}\n` +
      `🟢 Inofensivos: ${inofensivos}\n` +
      `⚪ Sin detección: ${sinDeteccion}\n\n` +
      `⚠️ Un resultado sin detecciones no garantiza que el enlace sea seguro. Evita introducir contraseñas o datos personales en páginas desconocidas.\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
  } catch (error) {
    let detalle = error?.message || "Error desconocido";
    if (error?.status === 401 || error?.status === 403) detalle = "La clave API no es válida o no tiene permisos.";
    if (error?.status === 429) detalle = "Se alcanzó el límite de consultas de VirusTotal. Espera antes de intentarlo otra vez.";
    await sock.sendMessage(chat, { text: `❌ No se pudo completar el análisis.\n\n${detalle}` });
  }

  return true;
}

module.exports = antivirus;
