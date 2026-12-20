// commands/anime.js
// TITANBOT - Imágenes de anime, personajes, banners, mangas y actores de voz
// API: AniList GraphQL (https://graphql.anilist.co)
// Firma compatible con index.js: anime(sock, chat, comando, args, id, msg)

const ANILIST_URL = 'https://graphql.anilist.co';
const REQUEST_GAP_MS = 1150;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ITEMS = 120;

let lastRequestAt = 0;
let requestQueue = Promise.resolve();
const cache = new Map();

const QUERIES = {
  media: `query ($search: String!, $type: MediaType!) {
    Media(search: $search, type: $type) {
      id
      title { romaji english native }
      coverImage { extraLarge large }
      bannerImage
      description(asHtml: false)
      episodes
      chapters
      volumes
      status
      siteUrl
    }
  }`,
  character: `query ($search: String!) {
    Character(search: $search) {
      id
      name { full native }
      image { large }
      description(asHtml: false)
      siteUrl
      voiceActors(language: JAPANESE) {
        name { full }
        image { large }
        languageV2
        siteUrl
      }
      media(perPage: 5, sort: POPULARITY_DESC) {
        edges { node { title { romaji english } type } }
      }
    }
  }`
};

function cleanText(value, max = 900) {
  return String(value || 'Sin información disponible.')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[\r\t]+/g, ' ')
    .trim()
    .slice(0, max);
}

function getTitle(media) {
  return media?.title?.english || media?.title?.romaji || media?.title?.native || 'Título desconocido';
}

function cacheGet(key) {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() - item.time > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return item.value;
}

function cacheSet(key, value) {
  if (cache.size >= MAX_CACHE_ITEMS) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, time: Date.now() });
}

async function anilistRequest(query, variables, cacheKey) {
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const execute = async () => {
    const wait = Math.max(0, REQUEST_GAP_MS - (Date.now() - lastRequestAt));
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    lastRequestAt = Date.now();

    let response;
    try {
      response = await fetch(ANILIST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'TITANBOT/1.0' },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(20000)
      });
    } catch (error) {
      throw new Error(`No se pudo conectar con AniList: ${error.message || 'error de red'}`);
    }

    let body;
    try { body = await response.json(); }
    catch { throw new Error(`AniList devolvió una respuesta inválida (HTTP ${response.status}).`); }

    if (response.status === 429) {
      const retry = response.headers.get('Retry-After') || '60';
      throw new Error(`AniList está limitando las consultas. Espera ${retry} segundos e inténtalo de nuevo.`);
    }
    if (!response.ok || body.errors?.length) {
      const message = body.errors?.[0]?.message || `HTTP ${response.status}`;
      throw new Error(`AniList: ${message}`);
    }
    cacheSet(cacheKey, body.data);
    return body.data;
  };

  const pending = requestQueue.then(execute, execute);
  requestQueue = pending.catch(() => {});
  return pending;
}

async function searchMedia(search, type) {
  const key = `media:${type}:${search.toLowerCase()}`;
  const data = await anilistRequest(QUERIES.media, { search, type }, key);
  return data?.Media || null;
}

async function searchCharacter(search) {
  const key = `character:${search.toLowerCase()}`;
  const data = await anilistRequest(QUERIES.character, { search }, key);
  return data?.Character || null;
}

async function downloadImage(url) {
  if (!url || !/^https:\/\//i.test(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) return null;
    const type = response.headers.get('content-type') || '';
    if (!type.startsWith('image/')) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > 15 * 1024 * 1024) return null;
    return buffer;
  } catch (error) {
    console.error('[TITANBOT AniList] Error descargando imagen:', error.message);
    return null;
  }
}

async function sendImage(sock, chat, url, caption, msg) {
  const quoted = msg ? { quoted: msg } : {};
  const buffer = await downloadImage(url);
  if (!buffer) {
    await sock.sendMessage(chat, { text: `${caption}\n\n⚠️ No fue posible descargar la imagen. Inténtalo nuevamente.` }, quoted);
    return;
  }
  await sock.sendMessage(chat, { image: buffer, caption }, quoted);
}

async function sendText(sock, chat, text, msg) {
  await sock.sendMessage(chat, { text }, msg ? { quoted: msg } : {});
}

function helpText() {
  return [
    '🎴 *ANIME Y MANGA - TITANBOT*',
    '',
    '🖼️ *.anime nombre* — Portada de anime',
    '👤 *.personaje nombre* — Imagen e información del personaje',
    '🌆 *.banner nombre* — Banner del anime',
    '📚 *.mangaportada nombre* — Portada del manga',
    '🎙️ *.voz nombre* — Actores de voz japoneses del personaje',
    '',
    'Ejemplos:',
    '• .anime Naruto',
    '• .personaje Satoru Gojo',
    '• .banner One Piece',
    '• .mangaportada Berserk',
    '• .voz Goku',
    '',
    '🌐 Datos e imágenes: AniList'
  ].join('\n');
}

async function anime(sock, chat, comando, args = [], id, msg) {
  comando = String(comando || '').toLowerCase().replace(/^\./, '').trim();
  args = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean);
  const query = args.join(' ').trim();

  try {
    if (comando === 'animemenu' || (comando === 'anime' && !query)) {
      await sendText(sock, chat, helpText(), msg);
      return true;
    }

    if (!['anime', 'personaje', 'banner', 'mangaportada', 'voz'].includes(comando)) return false;
    if (!query) {
      const examples = {
        anime: '.anime Naruto',
        personaje: '.personaje Satoru Gojo',
        banner: '.banner One Piece',
        mangaportada: '.mangaportada Berserk',
        voz: '.voz Goku'
      };
      await sendText(sock, chat, `Escribe un nombre para buscar.\nEjemplo: *${examples[comando]}*`, msg);
      return true;
    }

    await sendText(sock, chat, `🔎 Buscando *${query}* en AniList...`, msg);

    if (comando === 'anime' || comando === 'banner' || comando === 'mangaportada') {
      const type = comando === 'mangaportada' ? 'MANGA' : 'ANIME';
      const media = await searchMedia(query, type);
      if (!media) {
        await sendText(sock, chat, `❌ No encontré *${query}* en AniList. Revisa el nombre e inténtalo otra vez.`, msg);
        return true;
      }

      const title = cleanText(getTitle(media), 180);
      const site = media.siteUrl ? `\n🔗 ${media.siteUrl}` : '';
      if (comando === 'banner') {
        if (!media.bannerImage) {
          await sendText(sock, chat, `⚠️ *${title}* no tiene un banner registrado en AniList.${site}`, msg);
          return true;
        }
        await sendImage(sock, chat, media.bannerImage, `🌆 *BANNER DE ANIME*\n\n🎬 ${title}${site}\n\n🌐 AniList`, msg);
        return true;
      }

      const image = comando === 'mangaportada'
        ? (media.coverImage?.extraLarge || media.coverImage?.large)
        : (media.coverImage?.extraLarge || media.coverImage?.large);
      if (!image) {
        await sendText(sock, chat, `❌ AniList no tiene una imagen disponible para *${title}*.`, msg);
        return true;
      }
      const label = comando === 'mangaportada' ? 'PORTADA DE MANGA' : 'PORTADA DE ANIME';
      await sendImage(sock, chat, image, `🎴 *${label}*\n\n${title}${site}\n\n🌐 AniList`, msg);
      return true;
    }

    const character = await searchCharacter(query);
    if (!character) {
      await sendText(sock, chat, `❌ No encontré al personaje *${query}* en AniList.`, msg);
      return true;
    }

    const name = cleanText(character.name?.full || query, 160);
    if (comando === 'personaje') {
      const description = cleanText(character.description, 1100);
      const mediaTitles = (character.media?.edges || [])
        .map(edge => getTitle(edge.node))
        .filter(Boolean)
        .slice(0, 4);
      const related = mediaTitles.length ? `\n\n🎬 Anime/manga: ${mediaTitles.join(', ')}` : '';
      const caption = `👤 *${name}*\n\n${description}${related}\n\n🌐 AniList`;
      await sendImage(sock, chat, character.image?.large, caption, msg);
      return true;
    }

    const actors = Array.isArray(character.voiceActors) ? character.voiceActors : [];
    if (!actors.length) {
      await sendText(sock, chat, `🎙️ AniList no tiene actores de voz japoneses registrados para *${name}*.`, msg);
      return true;
    }

    const actorLines = actors.slice(0, 8).map((actor, index) =>
      `${index + 1}. *${cleanText(actor.name?.full || 'Nombre no disponible', 120)}* (${cleanText(actor.languageV2 || 'Japonés', 40)})`
    );
    const firstWithImage = actors.find(actor => actor.image?.large);
    const caption = `🎙️ *ACTORES DE VOZ DE ${name.toUpperCase()}*\n\n${actorLines.join('\n')}\n\n🌐 AniList`;
    if (firstWithImage) {
      await sendImage(sock, chat, firstWithImage.image.large, `${caption}\n\n🖼️ Imagen del primer actor listado.`, msg);
    } else {
      await sendText(sock, chat, caption, msg);
    }
    return true;
  } catch (error) {
    console.error('[TITANBOT] Error en módulo AniList:', error);
    await sendText(sock, chat, `❌ No se pudo completar la búsqueda.\n${error.message || 'Error desconocido'}`, msg);
    return true;
  }
}

module.exports = anime;
