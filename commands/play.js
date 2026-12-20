// TITANBOT - PLAY MP3 con EvoGB (contenido propio o autorizado)
// CommonJS | Node.js 18+
const yts = require('yt-search');

const MAX_MB = 25;
const cleanName = (s) => String(s || 'titanbot-audio')
  .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '').slice(0, 90) || 'titanbot-audio';

function getApi() {
  const base = String(global.api?.url2 || process.env.EVOGB_URL || 'https://api.evogb.org').replace(/\/+$/, '');
  const key = global.api?.key2 || process.env.EVOGB_KEY;
  if (!key) throw new Error('Falta configurar EVOGB_KEY en el entorno o global.api.key2 en settings.js.');
  return { base, key };
}

async function fetchJson(url, timeout = 60000) {
  const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`EvoGB respondió HTTP ${res.status}.`);
  return res.json();
}

async function play(sock, chat, comando, args, id, msg) {
  try {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim();
    if (!query) {
      await sock.sendMessage(chat, { text: '🎵 *TITANBOT PLAY*\nEscribe el nombre o enlace de contenido que tengas derecho a descargar.' }, { quoted: msg });
      return true;
    }

    const search = await yts(query);
    const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/);
    const video = match
      ? (search.videos || []).find(v => v.videoId === match[1]) || (search.videos || [])[0]
      : (search.videos || [])[0];
    if (!video?.url) throw new Error('No encontré información del video.');

    const { base, key } = getApi();
    const endpoint = new URL(`${base}/dl/ytmp3`);
    endpoint.searchParams.set('url', video.url);
    endpoint.searchParams.set('key', key);

    await sock.sendMessage(chat, {
      text: `🎵 *TITANBOT PLAY*\n\n*${video.title || 'Audio'}*\nCanal: ${video.author?.name || 'Desconocido'}\nDuración: ${video.timestamp || 'Desconocida'}\n\nPreparando el audio...`
    }, { quoted: msg });

    const data = await fetchJson(endpoint, 90000);
    const downloadUrl = data?.data?.dl;
    if (!data?.status || !downloadUrl || !/^https?:\/\//i.test(downloadUrl)) {
      throw new Error(data?.message || 'EvoGB no devolvió un enlace de audio válido.');
    }

    const audioRes = await fetch(downloadUrl, { signal: AbortSignal.timeout(120000), redirect: 'follow' });
    if (!audioRes.ok) throw new Error(`No se pudo obtener el audio (HTTP ${audioRes.status}).`);
    const type = audioRes.headers.get('content-type') || '';
    if (/text\/html|application\/json/i.test(type)) throw new Error('El enlace no devolvió un archivo de audio.');
    const buffer = Buffer.from(await audioRes.arrayBuffer());
    if (!buffer.length) throw new Error('El archivo de audio llegó vacío.');
    if (buffer.length > MAX_MB * 1024 * 1024) throw new Error(`El audio supera el límite de ${MAX_MB} MB.`);

    await sock.sendMessage(chat, {
      audio: buffer,
      mimetype: 'audio/mpeg',
      ptt: false,
      fileName: `${cleanName(data.data.title || video.title)}.mp3`
    }, { quoted: msg });
    return true;
  } catch (e) {
    console.error('[TITANBOT PLAY]', e);
    await sock.sendMessage(chat, { text: `❌ No pude enviar el audio.\n${String(e.message || e).slice(0, 220)}` }, { quoted: msg }).catch(() => {});
    return true;
  }
}

module.exports = play;
