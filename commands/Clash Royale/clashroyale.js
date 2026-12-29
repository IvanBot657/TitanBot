// =====================================================
// ⚔️ CLASH ROYALE 2.0 - TITANBOT
// API oficial de Supercell. Requiere CLASH_ROYALE_API_KEY.
// =====================================================

const BASE = String(process.env.CLASH_ROYALE_API_BASE || "https://api.clashroyale.com/v1").replace(/\/+$/, "");
const limpiar = v => String(v ?? "—").replace(/[<>]/g, "").trim() || "—";
const numero = v => Number(v || 0).toLocaleString("es-CO");
const normalizarTag = v => String(v || "").trim().replace(/^#/, "").replace(/O/g, "0").toUpperCase();
const tagValido = tag => /^[0289CGJLPQRUVY]{3,15}$/.test(tag);

async function pedir(endpoint) {
  const token = process.env.CLASH_ROYALE_API_KEY;
  if (!token) { const e = new Error("Falta CLASH_ROYALE_API_KEY en .env"); e.code = "NO_KEY"; throw e; }
  const r = await fetch(`${BASE}${endpoint}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(18000)
  });
  let data = {}; try { data = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(data?.message || data?.reason || `HTTP ${r.status}`); e.status = r.status; throw e; }
  return data;
}
function errorTexto(e) {
  if (e.code === "NO_KEY") return "⚙️ Falta configurar CLASH_ROYALE_API_KEY en el .env de TITANBOT.";
  if ([401,403].includes(e.status)) return "🔐 Supercell rechazó la clave o la IP de FadeHost. Revisa la clave y la IP autorizada en el portal oficial.";
  if (e.status === 404) return "❌ No encontré ese jugador o clan. Revisa su etiqueta.";
  if (e.status === 429) return "⏳ Límite de consultas alcanzado. Inténtalo más tarde.";
  return `❌ Error consultando Clash Royale: ${limpiar(e.message)}`;
}
function pie(titulo, cuerpo) { return `╭━━━〔 ${titulo} 〕━━━╮\n\n${cuerpo}\n\n╰━━━━━━━━━━━━━━━━━━━━╯`; }
function argsTag(args) { return normalizarTag(Array.isArray(args) ? args.join(" ") : args); }
function batallaLinea(b, i) {
  const yo = b.team?.[0] || {}, rival = b.opponent?.[0] || {};
  const resultado = (yo.crowns ?? 0) > (rival.crowns ?? 0) ? "🏆 Victoria" : (yo.crowns ?? 0) < (rival.crowns ?? 0) ? "❌ Derrota" : "🤝 Empate";
  return `${i + 1}. ${resultado}\n   ${numero(yo.crowns)} - ${numero(rival.crowns)} coronas\n   🎮 ${limpiar(b.gameMode?.name || b.type)}`;
}
async function jugadorPorTag(tag) { return pedir(`/players/${encodeURIComponent(`#${tag}`)}`); }

async function ejecutar(sock, chat, comando, args) {
  const cmd = String(comando || "").toLowerCase();
  const jugadorCmd = ["crperfil", "crcopas", "crcartas", "crmazo", "crbatallas", "crestadisticas"];
  const clanCmd = ["crclan", "crmiembros"];
  const todos = [...jugadorCmd, ...clanCmd, "crranking"];
  if (!todos.includes(cmd)) return false;

  if (cmd === "crranking") {
    try {
      const data = await pedir("/locations/global/rankings/players?limit=10");
      const lista = (data.items || []).slice(0, 10).map((p, i) => `${i + 1}. ${limpiar(p.name)} — 🏆 ${numero(p.trophies)}\n   🏷️ ${limpiar(p.tag)}`).join("\n\n") || "No hay ranking disponible.";
      await sock.sendMessage(chat, { text: pie("🌍 TOP MUNDIAL DE JUGADORES", lista) });
    } catch (e) { await sock.sendMessage(chat, { text: errorTexto(e) }); }
    return true;
  }

  const tag = argsTag(args);
  if (!tag) {
    await sock.sendMessage(chat, { text: pie("⚔️ CLASH ROYALE 2.0", "Usa la etiqueta del jugador o clan (con o sin #).\n\n👤 .crperfil #TAG\n🏆 .crcopas #TAG\n📊 .crestadisticas #TAG\n🃏 .crcartas #TAG\n🎴 .crmazo #TAG\n⚔️ .crbatallas #TAG\n🏰 .crclan #TAG\n👥 .crmiembros #TAG\n🌍 .crranking") });
    return true;
  }
  if (!tagValido(tag)) { await sock.sendMessage(chat, { text: "❌ Etiqueta no válida. Ejemplo: .crperfil #2ABCDEF" }); return true; }

  try {
    const enc = encodeURIComponent(`#${tag}`);
    if (clanCmd.includes(cmd)) {
      const clan = await pedir(`/clans/${enc}`);
      if (cmd === "crmiembros") {
        const data = await pedir(`/clans/${enc}/members`);
        const miembros = (data.items || []).slice(0, 50).map((m, i) => `${i + 1}. ${limpiar(m.name)} · 🏆 ${numero(m.trophies)} · ${limpiar(m.role)}`).join("\n") || "Sin miembros disponibles.";
        await sock.sendMessage(chat, { text: pie(`👥 ${limpiar(clan.name).toUpperCase()}`, `🏷️ ${limpiar(clan.tag)}\n\n${miembros}`) });
      } else {
        await sock.sendMessage(chat, { text: pie("🏰 CLAN CLASH ROYALE", `🏰 Nombre: ${limpiar(clan.name)}\n🏷️ Etiqueta: ${limpiar(clan.tag)}\n🏆 Puntuación: ${numero(clan.clanScore)}\n👥 Miembros: ${numero(clan.members)}/50\n⚔️ Trofeos de guerra: ${numero(clan.clanWarTrophies)}\n📌 Requisito: ${numero(clan.requiredTrophies)} copas\n🔓 Tipo: ${limpiar(clan.type)}\n\n📝 ${limpiar(clan.description).slice(0, 400)}`) });
      }
      return true;
    }

    const p = await jugadorPorTag(tag);
    if (cmd === "crcopas") {
      await sock.sendMessage(chat, { text: pie("🏆 COPAS Y ARENA", `👤 ${limpiar(p.name)}\n🏷️ ${limpiar(p.tag)}\n🏆 Trofeos: ${numero(p.trophies)}\n🏅 Récord: ${numero(p.bestTrophies)}\n🏟️ Arena: ${limpiar(p.arena?.name)}`) });
      return true;
    }
    if (cmd === "crperfil") {
      const clan = p.clan;
      const texto = pie("👤 PERFIL CLASH ROYALE", `👤 Nombre: ${limpiar(p.name)}\n🏷️ Etiqueta: ${limpiar(p.tag)}\n⭐ Nivel de rey: ${numero(p.expLevel)}\n🏆 Trofeos: ${numero(p.trophies)}\n🏅 Récord: ${numero(p.bestTrophies)}\n🏟️ Arena: ${limpiar(p.arena?.name)}\n🃏 Cartas desbloqueadas: ${numero(p.cards?.length)}\n🏰 Clan: ${limpiar(clan?.name || "Sin clan")}\n🏷️ Tag clan: ${limpiar(clan?.tag || "—")}`);
      const icon = p.iconUrls?.medium || p.iconUrls?.large;
      if (icon) await sock.sendMessage(chat, { image: { url: icon }, caption: texto });
      else await sock.sendMessage(chat, { text: texto });
      return true;
    }
    if (cmd === "crcartas" || cmd === "crmazo") {
      const cards = cmd === "crmazo" ? (p.currentDeck || []) : (p.cards || []);
      const lista = cards.slice(0, cmd === "crmazo" ? 8 : 40).map((c, i) => `${i + 1}. ${limpiar(c.name)} · Nivel ${numero(c.level)}${c.maxLevel ? `/${c.maxLevel}` : ""}`).join("\n") || "No hay datos disponibles.";
      const avg = cards.length ? (cards.reduce((sum, c) => sum + Number(c.elixirCost || 0), 0) / cards.length).toFixed(1) : "—";
      await sock.sendMessage(chat, { text: pie(cmd === "crmazo" ? "🎴 MAZO ACTUAL" : "🃏 COLECCIÓN", `👤 ${limpiar(p.name)} · ${limpiar(p.tag)}\n\n${lista}\n\n📚 Cartas mostradas: ${numero(cards.length)}${cmd === "crmazo" ? `\n🧪 Coste medio de elixir: ${avg}` : ""}`) });
      return true;
    }
    const battles = await pedir(`/players/${enc}/battlelog`);
    if (cmd === "crbatallas") {
      const lista = (battles || []).slice(0, 10).map(batallaLinea).join("\n\n") || "No hay batallas recientes disponibles.";
      await sock.sendMessage(chat, { text: pie("⚔️ ÚLTIMAS BATALLAS", `👤 ${limpiar(p.name)} · ${limpiar(p.tag)}\n\n${lista}`) });
      return true;
    }
    const total = battles.length;
    let wins = 0, losses = 0, draws = 0, crowns = 0, rivalCrowns = 0;
    for (const b of battles) {
      const a = Number(b.team?.[0]?.crowns || 0), r = Number(b.opponent?.[0]?.crowns || 0);
      crowns += a; rivalCrowns += r;
      if (a > r) wins++; else if (a < r) losses++; else draws++;
    }
    const pct = total ? ((wins / total) * 100).toFixed(1) : "0.0";
    await sock.sendMessage(chat, { text: pie("📊 ESTADÍSTICAS RECIENTES", `👤 ${limpiar(p.name)} · ${limpiar(p.tag)}\n\n⚔️ Batallas analizadas: ${numero(total)}\n🏆 Victorias: ${numero(wins)}\n❌ Derrotas: ${numero(losses)}\n🤝 Empates: ${numero(draws)}\n📈 Porcentaje de victorias: ${pct}%\n👑 Coronas conseguidas: ${numero(crowns)}\n🛡️ Coronas recibidas: ${numero(rivalCrowns)}\n\n📌 Datos calculados con el historial reciente disponible en la API.`) });
    return true;
  } catch (e) {
    await sock.sendMessage(chat, { text: errorTexto(e) });
    return true;
  }
}

module.exports = ejecutar;
module.exports.ejecutar = ejecutar;
