const { read, write, mentionIds, sender, nameFrom, sendText } = require("./_util");

function tabla(t) {
  return t.participantes
    .slice()
    .sort((a, b) => (t.stats[b]?.xp || 0) - (t.stats[a]?.xp || 0))
    .map((u, i) => `${i + 1}. @${nameFrom(u)}  | ⭐ ${t.stats[u]?.xp || 0} XP | 🏆 ${t.stats[u]?.wins || 0} V | ☠️ ${t.stats[u]?.losses || 0} D`)
    .join("\n") || "Sin participantes.";
}

function crearSiguienteRonda(t) {
  const winners = t.rondaActual.filter(m => m.winner).map(m => m.winner);
  if (winners.length === 1) {
    t.estado = "finalizado";
    t.campeon = winners[0];
    return `\n\n👑 *CAMPEÓN DEL TORNEO:* @${nameFrom(t.campeon)}`;
  }
  t.ronda++;
  t.rondaActual = [];
  for (let i = 0; i < winners.length; i += 2) {
    if (winners[i + 1]) t.rondaActual.push({ a: winners[i], b: winners[i + 1], winner: null });
    else t.rondaActual.push({ a: winners[i], b: null, winner: winners[i] });
  }
  return "\n\n⚔️ *SIGUIENTE RONDA*\n" + t.rondaActual.map((m, i) => `${i + 1}. @${nameFrom(m.a)} vs ${m.b ? "@" + nameFrom(m.b) : "Pase automático"}`).join("\n");
}

module.exports = async (sock, chat, comando, args, id, msg) => {
  if (comando !== "torneo") return false;
  const db = read("torneos.json", {});
  const accion = (args[0] || "ayuda").toLowerCase();
  const t = db[chat];

  if (accion === "crear") {
    if (t && !["finalizado", "cancelado"].includes(t.estado)) return sendText(sock, chat, "🏆 Ya existe un torneo activo en este grupo.");
    db[chat] = { estado: "inscripcion", creador: sender(msg), participantes: [], stats: {}, ronda: 0, rondaActual: [], historial: [] };
    write("torneos.json", db);
    return sendText(sock, chat, "🏆 *TORNEO TITAN CREADO*\n\nInscripciones abiertas.\nUsa *.torneo unirse* para participar.");
  }
  if (!t) return sendText(sock, chat, "🏆 No hay torneo activo. Crea uno con *.torneo crear*.");

  if (accion === "unirse") {
    if (t.estado !== "inscripcion") return sendText(sock, chat, "Las inscripciones ya terminaron.");
    const u = sender(msg);
    if (!t.participantes.includes(u)) {
      t.participantes.push(u);
      t.stats[u] = { xp: 0, wins: 0, losses: 0 };
    }
    write("torneos.json", db);
    return sendText(sock, chat, `✅ @${nameFrom(u)} se inscribió. Total: ${t.participantes.length}.`, [u]);
  }
  if (accion === "salir") {
    if (t.estado !== "inscripcion") return sendText(sock, chat, "Solo puedes salir mientras las inscripciones estén abiertas.");
    t.participantes = t.participantes.filter(u => u !== sender(msg));
    write("torneos.json", db);
    return sendText(sock, chat, "🚪 Has salido del torneo.");
  }
  if (accion === "participantes" || accion === "tabla") {
    return sendText(sock, chat, `🏆 *TABLA GENERAL TITAN*\n\n${tabla(t)}\n\n📍 Estado: ${t.estado}\n🔁 Ronda: ${t.ronda || 0}`, t.participantes);
  }
  if (accion === "iniciar") {
    if (sender(msg) !== t.creador) return sendText(sock, chat, "Solo quien creó el torneo puede iniciarlo.");
    if (t.estado !== "inscripcion") return sendText(sock, chat, "El torneo ya fue iniciado.");
    if (t.participantes.length < 2) return sendText(sock, chat, "Se necesitan al menos dos participantes.");
    const pool = [...t.participantes].sort(() => Math.random() - 0.5);
    t.estado = "en_curso"; t.ronda = 1; t.rondaActual = [];
    for (let i = 0; i < pool.length; i += 2) t.rondaActual.push({ a: pool[i], b: pool[i + 1] || null, winner: pool[i + 1] ? null : pool[i] });
    write("torneos.json", db);
    return sendText(sock, chat, `⚔️ *RONDA 1 — EMPAREJAMIENTOS*\n\n${t.rondaActual.map((m, i) => `${i + 1}. @${nameFrom(m.a)} vs ${m.b ? "@" + nameFrom(m.b) : "Pase automático"}`).join("\n")}\n\nAl terminar cada duelo usa *.torneo resultado @ganador @perdedor*.`, t.participantes);
  }
  if (accion === "resultado") {
    if (t.estado !== "en_curso") return sendText(sock, chat, "No hay una ronda en curso.");
    const m = mentionIds(msg);
    if (m.length < 2) return sendText(sock, chat, "Uso: *.torneo resultado @ganador @perdedor*");
    const [winner, loser] = m;
    const match = t.rondaActual.find(x => !x.winner && ((x.a === winner && x.b === loser) || (x.a === loser && x.b === winner)));
    if (!match) return sendText(sock, chat, "Esos usuarios no forman un enfrentamiento pendiente de esta ronda.");
    match.winner = winner;
    t.stats[winner].wins++; t.stats[winner].xp += 20;
    t.stats[loser].losses++; t.stats[loser].xp += 5;
    t.historial.push({ ronda: t.ronda, winner, loser, fecha: Date.now() });
    const rondaCompleta = t.rondaActual.every(x => x.winner);
    let extra = "";
    if (rondaCompleta) extra = crearSiguienteRonda(t);
    write("torneos.json", db);
    return sendText(sock, chat, `⚔️ *RESULTADO REGISTRADO*\n\n🏅 Ganador: @${nameFrom(winner)} (+20 XP)\n☠️ Derrota: @${nameFrom(loser)} (+5 XP)${extra}\n\n📊 *TABLA*\n${tabla(t)}`, [winner, loser, ...t.participantes]);
  }
  if (accion === "cancelar") {
    if (sender(msg) !== t.creador) return sendText(sock, chat, "Solo quien creó el torneo puede cancelarlo.");
    t.estado = "cancelado"; write("torneos.json", db);
    return sendText(sock, chat, "🛑 Torneo cancelado.");
  }
  return sendText(sock, chat, "🏆 *COMANDOS DEL TORNEO*\n\n.crear — Crear torneo\n.unirse — Inscribirse\n.salir — Salir de inscripciones\n.participantes — Ver tabla\n.iniciar — Crear emparejamientos\n.resultado @ganador @perdedor — Registrar duelo\n.tabla — Ver XP, victorias y derrotas\n.cancelar — Cancelar torneo");
};
