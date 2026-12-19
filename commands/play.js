// commands/play.js
// TITANBOT - Busca música con licencia de descarga y la envía como audio.
// Fuente: Jamendo API. Requiere JAMENDO_CLIENT_ID en las variables de entorno.

const MAX_AUDIO_MB = 25;

function formatoDuracion(segundos) {
  const total = Number(segundos);
  if (!Number.isFinite(total) || total <= 0) return 'Desconocida';
  const min = Math.floor(total / 60);
  const seg = String(Math.floor(total % 60)).padStart(2, '0');
  return `${min}:${seg}`;
}

function crearCaption(track) {
  const titulo = track.name || 'Desconocido';
  const canal = track.artist_name || 'Desconocido';
  const dur = formatoDuracion(track.duration);
  const fecha = track.releasedate || 'Desconocido';
  const url = track.shareurl || track.shorturl || 'No disponible';

  return (
    `*𖹭.╭╭ִ╼ׅ࣪ﮩ٨ـﮩ𝗒𝗈𝗎𝗍𝗎𝗏𝖾-𝗉꯭𝗅꯭𝖺꯭𝗒ﮩ٨ـﮩׅ╾࣪╮╮.𖹭*\n` +
    `> ♡ *Título:* ${titulo}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Canal › ${canal}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Duración › ${dur}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Vistas › No disponibles\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ *Publicado:* ${fecha}\n` +
    `*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*\n` +
    `> ♡ Enlace › ${url}\n` +
    `*⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢︣ׄۛ۫۫۫۫۫۫ۜ*`
  );
}

async function buscarTrack(query, clientId) {
  const params = new URLSearchParams({
    client_id: clientId,
    format: 'json',
    namesearch: query,
    limit: '20',
    audiodlformat: 'mp32',
    imagesize: '300'
  });

  const response = await fetch(`https://api.jamendo.com/v3.0/tracks/?${params}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) throw new Error(`Jamendo respondió HTTP ${response.status}`);
  const data = await response.json();
  if (data.headers?.status === 'failed') throw new Error(data.headers.error_message || 'Error de Jamendo');

  const tracks = Array.isArray(data.results) ? data.results : [];
  return tracks.find(track => track.audiodownload_allowed === true && track.audiodownload) || null;
}

async function descargarAudio(track) {
  const response = await fetch(track.audiodownload, {
    redirect: 'follow',
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error(`No se pudo obtener el audio (HTTP ${response.status})`);

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('audio') && !contentType.includes('octet-stream')) {
    throw new Error('La fuente no devolvió un archivo de audio válido');
  }

  const length = Number(response.headers.get('content-length') || 0);
  if (length && length > MAX_AUDIO_MB * 1024 * 1024) {
    throw new Error(`El audio supera el límite de ${MAX_AUDIO_MB} MB`);
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_AUDIO_MB * 1024 * 1024) {
    throw new Error(`El audio supera el límite de ${MAX_AUDIO_MB} MB`);
  }
  if (!arrayBuffer.byteLength) throw new Error('El archivo de audio llegó vacío');
  return Buffer.from(arrayBuffer);
}

async function play(sock, chat, comando, args, id, msg) {
  try {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim();
    if (!query) {
      await sock.sendMessage(chat, {
        text: '🎵 *TITANBOT PLAY*\n\nEscribe el nombre de una canción.\n\nEjemplo: .play música instrumental'
      }, { quoted: msg });
      return true;
    }

    const clientId = process.env.JAMENDO_CLIENT_ID;
    if (!clientId) {
      await sock.sendMessage(chat, {
        text: '⚙️ Falta configurar JAMENDO_CLIENT_ID en las variables de entorno de TITANBOT.\n\nCrea una aplicación en https://devportal.jamendo.com/ y agrega su Client ID en Render.'
      }, { quoted: msg });
      return true;
    }

    await sock.sendMessage(chat, { text: `🔎 Buscando audio autorizado: ${query}...` }, { quoted: msg });

    const track = await buscarTrack(query, clientId);
    if (!track) {
      await sock.sendMessage(chat, {
        text: '❌ No encontré una canción descargable para esa búsqueda. Prueba con otro título o artista.'
      }, { quoted: msg });
      return true;
    }

    const caption = crearCaption(track);
    if (track.image) {
      await sock.sendMessage(chat, { image: { url: track.image }, caption }, { quoted: msg });
    } else {
      await sock.sendMessage(chat, { text: caption }, { quoted: msg });
    }

    const audioBuffer = await descargarAudio(track);
    const safeName = `${track.name || 'titanbot-audio'}`
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '')
      .slice(0, 80);

    await sock.sendMessage(chat, {
      audio: audioBuffer,
      mimetype: 'audio/mpeg',
      ptt: false,
      fileName: `${safeName || 'titanbot-audio'}.mp3`
    }, { quoted: msg });

    return true;
  } catch (error) {
    console.error('[TITANBOT PLAY ERROR]', error);
    await sock.sendMessage(chat, {
      text: `❌ No pude enviar el audio.\n_${String(error.message || error).slice(0, 250)}_`
    }, { quoted: msg }).catch(() => {});
    return true;
  }
}

module.exports = play;
