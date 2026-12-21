// TITANBOT GACHA — CommonJS, persistencia independiente en database/gacha.json
const fs = require('fs');
const path = require('path');
const { loadCharacters } = require('./gacha-characters');
const { TTLCache } = require('./native-utils');
const protection = require('./gacha-protection');
const group = require('./gacha-group');
const usuarios = require('../usuario');

const DB_FILE = path.join(__dirname, '../../database/gacha.json');
const cooldowns = new TTLCache({ stdTTL: 45, max: 5000 });
const activeDrops = new Map();
const DENY_SOURCE = /hentai|18\s*\+|adult|uncensored|junyuu|junyuu-chuu|ero manga|porn/i;

function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
      fs.writeFileSync(DB_FILE, JSON.stringify({ harem: {}, waifus_venta: {}, gacha_cooldowns: {} }, null, 2));
    }
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return { harem: data.harem || {}, waifus_venta: data.waifus_venta || {}, gacha_cooldowns: data.gacha_cooldowns || {} };
  } catch (e) {
    console.error('[GACHA] Error leyendo gacha.json:', e);
    return { harem: {}, waifus_venta: {} };
  }
}
function writeDB(data) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
// Adaptador para que gacha-group.js use el almacenamiento JSON de TITANBOT.
function section(name) { return readDB()[name] || {}; }
global.db = global.db || {};
global.db.getSection = name => section(name);
global.db.replaceSection = async (name, rows) => { const db = readDB(); db[name] = rows || {}; writeDB(db); };
global.db.write = async () => {};

function clean(value, max = 100) { return String(value ?? '').replace(/[\r\n]/g, ' ').trim().slice(0, max); }
function getUser(id) {
  if (typeof usuarios.obtenerUsuario === 'function') return usuarios.obtenerUsuario(id);
  const db = usuarios.cargarUsuarios();
  if (!db[id]) db[id] = { dinero: 500, banco: 0 };
  usuarios.guardarUsuarios(db);
  return db[id];
}
function saveUser(id, user) {
  const db = usuarios.cargarUsuarios(); db[id] = user; usuarios.guardarUsuarios(db);
}
function money(n) { return Math.max(0, Number(n) || 0).toLocaleString('es-CO'); }
const USER_GACHA_COOLDOWN = 20 * 60 * 1000;
function getGachaCooldown(userId) {
  const db = readDB();
  const expiresAt = Number(db.gacha_cooldowns[userId] || 0);
  const remaining = expiresAt - Date.now();
  if (remaining <= 0 && expiresAt) {
    delete db.gacha_cooldowns[userId];
    writeDB(db);
  }
  return Math.max(0, remaining);
}
function setGachaCooldown(userId) {
  const db = readDB();
  db.gacha_cooldowns[userId] = Date.now() + USER_GACHA_COOLDOWN;
  writeDB(db);
}
function formatRemaining(ms) {
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? `${hours} h ${minutes} min` : `${minutes} min`;
}
const DECORATION_LINE = '*°.⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸⎯ܴ⎯̶᳞͇ࠝ⎯⃘̶⎯̸.°*';
function mention(jid) { return `@${String(jid).split('@')[0].split(':')[0]}`; }
function safeCharacters(list) {
  // El archivo de origen mezcla títulos de contenido adulto. Se excluyen esos registros
  // y nunca se envían vídeos; el Gacha solo publica nombre, ID y franquicia.
  return list.filter(c => c && c.id && c.name && !DENY_SOURCE.test(`${c.name} ${c.source || ''}`));
}
async function send(sock, chat, text, quoted) {
  return sock.sendMessage(chat, { text }, quoted ? { quoted } : {});
}

async function gacha(sock, chat, comando, args = [], id, msg) {
  const cmd = String(comando || '').toLowerCase();
  const isGroup = String(chat).endsWith('@g.us');
  const userId = String(id || msg?.key?.participant || msg?.key?.remoteJid || '');
  if (!userId) return false;
  const characters = safeCharacters(await loadCharacters());

  if (['gacha', 'invocar', 'buscarwaifu'].includes(cmd)) {
    if (!isGroup) return send(sock, chat, '⚠️ El Gacha solo está disponible en grupos.', msg);
    const userWait = getGachaCooldown(userId);
    if (userWait > 0) {
      return send(sock, chat, `⏳ Ya reclamaste un personaje. Podrás sacar otro en ${formatRemaining(userWait)}.`, msg);
    }
    const key = `drop:${chat}`;
    if (cooldowns.has(key)) return send(sock, chat, '⏳ Ya apareció un personaje hace poco. Espera un momento.', msg);
    if (!characters.length) return send(sock, chat, '❌ No hay personajes disponibles en el catálogo seguro.', msg);
    const character = characters[Math.floor(Math.random() * characters.length)];
    cooldowns.set(key, true);
    activeDrops.set(chat, { id: String(character.id), expiresAt: Date.now() + 45000 });
    const value = Math.max(0, Number(character.value) || 0);
    const caption =
      `𖹭.╭╭ִ╼ׅ࣪ﮩ٨ـﮩ𝗧𝗜𝗧𝗔𝗡𝗕𝗢𝗧-𝗣𝗟𝗔𝗬ﮩ٨ـﮩׅ╾࣪╮╮.𖹭\n\n` +
      `> ♡ Título: ${clean(character.name)}\n` +
      `${DECORATION_LINE}\n` +
      `♡ Serie › ${clean(character.source || 'Desconocida')}\n` +
      `${DECORATION_LINE}\n` +
      `♡ ID › ${clean(character.id, 20)}\n` +
      `${DECORATION_LINE}\n` +
      `♡ Valor › ${money(value)} monedas\n` +
      `${DECORATION_LINE}\n` +
      `♡ Reclamo › .claim ${clean(character.id, 20)}\n` +
      `⏱️ Tienes 45 segundos para reclamarlo.\n` +
      `⏝ּׅ︣︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢ۛ۫۫۫۫۫۫ۜ⏝ּׅ︢ۛ۫۫۫۫۫۫ۜ`;

    // characters.json guarda las imágenes en character.img (arreglo de URLs).
    const imageUrls = Array.isArray(character.img)
      ? character.img.filter(url => typeof url === 'string' && url.startsWith('http'))
      : [];
    if (imageUrls.length) {
      const imageUrl = imageUrls[Math.floor(Math.random() * imageUrls.length)];
      try {
        const response = await fetch(imageUrl, { signal: AbortSignal.timeout(15000) });
        const contentType = response.headers.get('content-type') || '';
        if (!response.ok || !contentType.startsWith('image/')) {
          throw new Error(`Imagen no válida (HTTP ${response.status}, ${contentType})`);
        }
        const imageBuffer = Buffer.from(await response.arrayBuffer());
        if (!imageBuffer.length || imageBuffer.length > 10 * 1024 * 1024) {
          throw new Error('Imagen vacía o demasiado grande');
        }
        return sock.sendMessage(chat, { image: imageBuffer, caption }, msg ? { quoted: msg } : {});
      } catch (error) {
        console.error('[GACHA] No se pudo enviar la imagen:', error.message);
      }
    }
    // Si falla la URL, el personaje aparece en texto para no bloquear el juego.
    return send(sock, chat, caption, msg);
  }

  if (['claim', 'reclamar'].includes(cmd)) {
    if (!isGroup) return send(sock, chat, '⚠️ Reclama personajes desde un grupo.', msg);
    const charId = String(args[0] || '').trim();
    if (!charId) return send(sock, chat, 'Usa: .claim ID', msg);
    const drop = activeDrops.get(chat);
    if (!drop || drop.expiresAt < Date.now() || drop.id !== charId) return send(sock, chat, '❌ Ese no es el personaje que está disponible ahora. Invoca uno con .gacha.', msg);
    const character = characters.find(c => String(c.id) === charId);
    if (!character) return send(sock, chat, '❌ No encontré ese personaje en el catálogo disponible.', msg);
    const userWait = getGachaCooldown(userId);
    if (userWait > 0) {
      return send(sock, chat, `⏳ Ya reclamaste un personaje. Podrás reclamar otro en ${formatRemaining(userWait)}.`, msg);
    }
    const harem = await group.loadHarem();
    if (group.findClaim(harem, chat, charId)) return send(sock, chat, '❌ Ese personaje ya fue reclamado en este grupo.', msg);
    const entry = group.addOrUpdateClaim(harem, chat, userId, charId);
    entry.name = clean(character.name);
    await group.saveHarem(harem);
    setGachaCooldown(userId);
    activeDrops.delete(chat); cooldowns.del(`drop:${chat}`);
    return send(sock, chat, `🎉 ¡Personaje reclamado!\n👤 ${clean(character.name)}\n🆔 ${charId}\n🙋 Dueño: ${mention(userId)}\n⏳ Podrás sacar otro personaje en 20 minutos.`, msg);
  }

  if (['harem', 'colecciongacha', 'miswaifus'].includes(cmd)) {
    const harem = await group.loadHarem();
    const mine = group.getUserClaims(harem, chat, userId);
    if (!mine.length) return send(sock, chat, 'Todavía no tienes personajes en este grupo. Usa .gacha para invocar uno.', msg);
    const lines = mine.slice(0, 40).map((e, i) => `${i + 1}. ${clean(e.name || 'Personaje')} — ID ${e.characterId}${protection.isProtectionActive(e) ? ' 🔒' : ''}`);
    return send(sock, chat, `🎴 TU COLECCIÓN (${mine.length})\n\n${lines.join('\n')}`, msg);
  }

  if (['waifus', 'gachalista'].includes(cmd)) {
    const harem = await group.loadHarem();
    const rows = harem.filter(e => e.groupId === chat).slice(0, 50);
    if (!rows.length) return send(sock, chat, 'Este grupo todavía no tiene personajes reclamados.', msg);
    return send(sock, chat, `🎴 PERSONAJES DEL GRUPO\n\n${rows.map((e,i)=>`${i+1}. ${clean(e.name || 'Personaje')} (ID ${e.characterId}) — ${mention(e.userId)}`).join('\n')}`, msg);
  }

  if (['gachavender'].includes(cmd)) {
    if (!isGroup) return false;
    const charId = String(args[0] || '').trim();
    const price = Math.floor(Number(args[1]));
    if (!charId || !Number.isSafeInteger(price) || price < 1) return send(sock, chat, 'Usa: .vender ID precio', msg);
    const harem = await group.loadHarem();
    const claim = group.findClaimByUserAndChar(harem, chat, userId, charId);
    if (!claim) return send(sock, chat, '❌ Ese personaje no está en tu colección.', msg);
    if (protection.isProtectionActive(claim)) return send(sock, chat, '🔒 Este personaje está protegido y no se puede vender.', msg);
    const character = characters.find(c => String(c.id) === charId);
    const ventas = await group.loadVentas();
    if (group.findVenta(ventas, chat, charId)) return send(sock, chat, 'Ese personaje ya está en el mercado.', msg);
    group.addOrUpdateVenta(ventas, chat, { id: charId, name: character?.name || claim.name, vendedor: userId, precio: price, fecha: Date.now() });
    await group.saveVentas(ventas);
    return send(sock, chat, `🏷️ ${clean(character?.name || claim.name)} publicado por ${money(price)} monedas.`, msg);
  }

  if (['mercadogacha'].includes(cmd)) {
    const ventas = (await group.loadVentas()).filter(v => v.groupId === chat);
    if (!ventas.length) return send(sock, chat, '🛒 El mercado de este grupo está vacío.', msg);
    return send(sock, chat, `🛒 MERCADO GACHA\n\n${ventas.slice(0,40).map(v=>`ID ${v.id} — ${clean(v.name)}\n💰 ${money(v.precio)} monedas`).join('\n\n')}\n\nCompra con: .comprar ID`, msg);
  }

  if (['gachacomprar'].includes(cmd)) {
    if (!isGroup) return false;
    const charId = String(args[0] || '').trim();
    const ventas = await group.loadVentas();
    const sale = group.findVenta(ventas, chat, charId);
    if (!sale) return send(sock, chat, '❌ No encontré ese personaje en el mercado.', msg);
    if (group.isSameUserId(sale.vendedor, userId)) return send(sock, chat, 'No puedes comprar tu propia publicación.', msg);
    const harem = await group.loadHarem();
    if (group.findClaim(harem, chat, charId)?.userId !== sale.vendedor) return send(sock, chat, '❌ La publicación ya no está disponible.', msg);
    const buyer = getUser(userId), seller = getUser(sale.vendedor), price = Math.max(0, Number(sale.precio) || 0);
    if ((Number(buyer.dinero)||0) < price) return send(sock, chat, `Te faltan monedas. Necesitas ${money(price)}.`, msg);
    buyer.dinero -= price; seller.dinero = (Number(seller.dinero)||0) + price;
    saveUser(userId, buyer); saveUser(sale.vendedor, seller);
    group.removeClaim(harem, chat, sale.vendedor, charId);
    group.addOrUpdateClaim(harem, chat, userId, charId);
    await group.saveHarem(harem);
    group.removeVenta(ventas, chat, charId); await group.saveVentas(ventas);
    return send(sock, chat, `✅ Compra realizada: ${clean(sale.name)}\n💸 Pagaste ${money(price)} monedas.`, msg);
  }

  if (['gachaproteger'].includes(cmd)) {
    if (!isGroup) return false;
    const charId = String(args[0] || '').trim();
    const duration = protection.normalizeProtectionDuration(args[1] || '3');
    if (!charId || !duration) return send(sock, chat, 'Usa: .proteger ID días (1 a 30).', msg);
    const harem = await group.loadHarem();
    const claim = group.findClaimByUserAndChar(harem, chat, userId, charId);
    if (!claim) return send(sock, chat, 'Ese personaje no está en tu colección.', msg);
    if (protection.isProtectionActive(claim)) return send(sock, chat, 'Ya tiene protección activa.', msg);
    const cost = protection.calculateProtectionCost({ duration });
    const user = getUser(userId);
    if ((Number(user.dinero)||0) + (Number(user.banco)||0) < cost) return send(sock, chat, `Necesitas ${money(cost)} monedas entre billetera y banco.`, msg);
    const spent = protection.spendUserFunds(user, cost);
    if (spent.totalLeft < 0) return send(sock, chat, 'No tienes fondos suficientes.', msg);
    protection.applyProtection(claim, duration, { extra: { owner: userId } });
    saveUser(userId, user); await group.saveHarem(harem);
    return send(sock, chat, `🔒 Personaje protegido durante ${duration.days} día(s).\n💰 Costo: ${money(cost)} monedas.`, msg);
  }

  if (['gachaayuda', 'ayudagacha'].includes(cmd)) {
    return send(sock, chat, `🎴 TITANBOT GACHA\n\n.gacha — Invocar personaje (grupo)\n.claim ID — Reclamarlo\n.harem — Ver tu colección\n.waifus — Ver personajes del grupo\n.gachavender ID precio — Publicar personaje\n.mercadogacha — Ver mercado\n.gachacomprar ID — Comprar personaje\n.gachaproteger ID días — Proteger (1-30 días)\n\nLa colección y el mercado se guardan en database/gacha.json.`, msg);
  }
  return false;
}

module.exports = gacha;
