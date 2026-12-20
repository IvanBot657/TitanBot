// TITANBOT - PLAY2 MP4 con EvoGB (contenido propio o autorizado)
// CommonJS | Node.js 18+
const yts = require('yt-search');

const MAX_MB = 60;
const cleanName = (s) => String(s || 'titanbot-video')
  .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '').slice(0, 90) || 'titanbot-video';

function getApi() {
  const base = String(global.api?.url2 || process.env.EVOGB_URL || 'https://api.evogb.org').replace(/\/+$/, '');
  const key = global.api?.key2 || process.env.EVOGB_KEY;
  if (!key) throw new Error('Falta configurar EVOGB_KEY en el entorno o global.api.key2 en settings.js.');
  return { base, key };
}

async function play2(sock, chat, comando, args, id, msg) {
  try {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim();
    if (!query) {
      await sock.sendMessage(chat, { text: '🎬 *TITANBOT PLAY2*\nEscribe el nombre o enlace de contenido que tengas derecho a descargar.' }, { quoted: msg });
      return true;
    }

    const search = await yts(query);
    const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([a-zA-Z0-9_-]{11})/);
    const video = match
      ? (search.videos || []).find(v => v.videoId === match[1]) || (search.videos || [])[0]
      : (search.videos || [])[0];
    if (!video?.url) throw new Error('No encontré información del video.');

    const { base, key } = getApi();
    const endpoint = new URL(`${base}/dl/ytmp4`);
    endpoint.searchParams.set('url', video.url);
    endpoint.searchParams.set('key', key);

    await sock.sendMessage(chat, {
      text: `🎬 *TITANBOT PLAY2*\n\n*${video.title || 'Video'}*\nCanal: ${video.author?.name || 'Desconocido'}\nDuración: ${video.timestamp || 'Desconocida'}\n\nPreparando el video...`
    }, { quoted: msg });

    const data = await (async () => {
      const res = await fetch(endpoint, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(90000) });
      if (!res.ok) throw new Error(`EvoGB respondió HTTP ${res.status}.`);
      return res.json();
    })();

    const downloadUrl = data?.result?.downloadUrl || data?.result?.download?.url ||
      data?.data?.download?.url || data?.downloads?.url || data?.data?.dl || data?.result?.url;
    if (!downloadUrl || !/^https?:\/\//i.test(downloadUrl)) {
      throw new Error(data?.message || 'EvoGB no devolvió un enlace de video válido.');
    }

    const fileRes = await fetch(downloadUrl, { redirect: 'follow', signal: AbortSignal.timeout(150000) });
    if (!fileRes.ok) throw new Error(`No se pudo obtener el video (HTTP ${fileRes.status}).`);
    const type = fileRes.headers.get('content-type') || '';
    if (/text\/html|application\/json/i.test(type)) throw new Error('El enlace no devolvió un archivo de video.');
    const buffer = Buffer.from(await fileRes.arrayBuffer());
    if (!buffer.length) throw new Error('El archivo de video llegó vacío.');
    if (buffer.length > MAX_MB * 1024 * 1024) throw new Error(`El video supera el límite de ${MAX_MB} MB.`);

    await sock.sendMessage(chat, {
      video: buffer,
      fileName: `${cleanName(data?.result?.title || data?.data?.title || video.title)}.mp4`,
      mimetype: 'video/mp4'
    }, { quoted: msg });
    return true;
  } catch (e) {
    console.error('[TITANBOT PLAY2]', e);
    await sock.sendMessage(chat, { text: `❌ No pude enviar el video.\n${String(e.message || e).slice(0, 220)}` }, { quoted: msg }).catch(() => {});
    return true;
  }
}

module.exports = play2;
