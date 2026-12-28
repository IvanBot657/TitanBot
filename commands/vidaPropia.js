// TITANBOT - VIDA PROPIA
// Mantiene el contrato del handler existente. Requiere commands/vida.js (motor VIDA).
'use strict';

const core = require('./vida');
const {
  storage: db, safety, memory, actions, conversation,
  events, analytics, moderation, personality, diagnostico,
  informe, seguridad
} = core;

const COMMANDS = new Set(['vidapropia', 'vida-propia', 'vidatitan']);
const MAX_TEXT = 500;

function clean(value, limit = MAX_TEXT) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit);
}
function isGroup(chat) {
  return Boolean(safety && typeof safety.isGroup === 'function' && safety.isGroup(chat));
}
function safeError(err) {
  return safety && typeof safety.safeError === 'function'
    ? safety.safeError(err) : String(err?.message || err || 'error').slice(0, 180);
}
async function send(sock, chat, text, msg) {
  const body = clean(text, 3000);
  await sock.sendMessage(chat, { text: `🤖 *TITANBOT · VIDA PROPIA*\n\n${body}` }, msg ? { quoted: msg } : {});
}
function config(chat) {
  const all = db.read('config', {});
  return all && all[chat] ? all[chat] : { enabled: false };
}
function setEnabled(chat, enabled, actor) {
  db.update('config', {}, all => {
    const c = all[chat] || (all[chat] = {});
    c.enabled = Boolean(enabled);
    c.enabledBy = clean(actor, 100);
    c.updatedAt = typeof db.now === 'function' ? db.now() : Date.now();
  });
}
function help() {
  return `⚡ *VIDA PROPIA · CENTRO DE CONTROL*

*Control*
.vidapropia estado
.vidapropia activar
.vidapropia desactivar
.vidapropia demo

*Memoria del grupo*
.vidapropia memoria
.vidapropia recordar <dato>
.vidapropia olvidar <texto>

*Personalidad*
.vidapropia personalidad <titan|amigable|sabio|comediante|moderador>
.vidapropia personalidades
.vidapropia tono <descripción>
.vidapropia probabilidad <0-50>

*Actividad*
.vidapropia estadisticas
.vidapropia eventos
.vidapropia ideas
.vidapropia idea <propuesta>
.vidapropia revisar

*Sistema*
.vidapropia acciones
.vidapropia diagnostico
.vidapropia informe
.vidapropia seguridad
.vidapropia ayuda

La participación automática solo funciona en grupos activados. No ejecuta sanciones ni cambios de administración por su cuenta.`;
}

async function manejarMensaje(sock, chat, text, name = 'miembro', actor = '') {
  if (!isGroup(chat) || !text || safety.isCommand(text)) return false;
  if (!config(chat).enabled) return false;
  try {
    return Boolean(await conversation.process(sock, chat, clean(text), clean(name, 80), clean(actor, 100)));
  } catch (err) {
    console.error('[VIDA PROPIA]', safeError(err));
    if (analytics?.increment) analytics.increment(chat, 'errors');
    return false;
  }
}

async function execute(sock, chat, comando, args = [], id, msg) {
  if (!COMMANDS.has(String(comando || '').toLowerCase())) return false;
  if (!isGroup(chat)) {
    await send(sock, chat, 'Este sistema está diseñado para funcionar dentro de grupos.', msg);
    return true;
  }

  const action = clean(args[0] || 'estado', 40).toLowerCase();
  const tail = clean(args.slice(1).join(' '));
  try {
    if (['ayuda', 'help', 'comandos'].includes(action)) {
      await send(sock, chat, help(), msg); return true;
    }
    if (['activar', 'on'].includes(action)) {
      setEnabled(chat, true, id);
      await send(sock, chat, '✅ VIDA PROPIA quedó activada en este grupo. Puedes desactivarla cuando quieras con `.vidapropia desactivar`.', msg);
      return true;
    }
    if (['desactivar', 'off'].includes(action)) {
      setEnabled(chat, false, id);
      await send(sock, chat, '🛑 VIDA PROPIA quedó desactivada. La memoria guardada no se borra.', msg);
      return true;
    }
    if (['estado', 'status'].includes(action)) {
      const c = config(chat), m = memory.stats(chat), a = analytics.report(chat);
      await send(sock, chat,
        `📡 *ESTADO DEL SISTEMA*\n\n` +
        `Funcionamiento: ${c.enabled ? '🟢 ACTIVADO' : '🔴 DESACTIVADO'}\n` +
        `Personalidad: ${c.personality || personality.presets().titan}\n` +
        `Recuerdos guardados: ${m.facts}\n` +
        `Mensajes atendidos: ${a.messages}\n` +
        `Acciones permitidas registradas: ${actions.list().length}\n` +
        `Pausa entre intervenciones: ${Math.round((c.cooldownMs || 600000) / 60000)} min\n\n` +
        `Usa \`.vidapropia ayuda\` para ver todos los comandos.`, msg);
      return true;
    }
    if (['diagnostico', 'diagnóstico'].includes(action)) {
      await send(sock, chat, diagnostico.ejecutar(core), msg); return true;
    }
    if (['informe', 'informe-general'].includes(action)) {
      await send(sock, chat, informe.ejecutar(core, chat, config(chat)), msg); return true;
    }
    if (['seguridad', 'security'].includes(action)) {
      await send(sock, chat, seguridad.ejecutar(core, chat), msg); return true;
    }
    if (['demo', 'demostracion'].includes(action)) {
      analytics.record(chat, 'demo', { actor: clean(id, 100) });
      await send(sock, chat, '🧪 *PRUEBA DEL SISTEMA*\n\n✅ Motor cargado\n✅ Memoria consultable\n✅ Registro de acciones disponible\n✅ Límites de seguridad activos\n\nEsta prueba no modifica permisos ni ejecuta acciones externas.', msg);
      return true;
    }
    if (action === 'memoria') {
      const s = memory.stats(chat), facts = memory.listFacts(chat).slice(-10);
      await send(sock, chat,
        `🧠 *MEMORIA DEL GRUPO*\n\nRecuerdos: ${s.facts}\nConversaciones registradas: ${s.turns}\nPreferencias: ${s.preferences}\n\n` +
        (facts.map((f, i) => `${i + 1}. ${clean(f.text, 180)}`).join('\n') || 'Todavía no hay recuerdos.') +
        '\n\nAñade datos no sensibles con `.vidapropia recordar <dato>`.', msg);
      return true;
    }
    if (action === 'recordar') {
      if (tail.length < 3) { await send(sock, chat, 'Uso: `.vidapropia recordar <dato no sensible>`', msg); return true; }
      const r = memory.addFact(chat, tail, 'comando');
      await send(sock, chat, r.ok ? '🧠 Dato guardado en la memoria de este grupo.' : `No se guardó: ${clean(r.reason, 180)}`, msg);
      return true;
    }
    if (action === 'olvidar') {
      if (!tail) { await send(sock, chat, 'Uso: `.vidapropia olvidar <texto del recuerdo>`', msg); return true; }
      const ok = memory.removeFact(chat, tail);
      await send(sock, chat, ok ? '🧹 Recuerdo eliminado.' : 'No encontré un recuerdo que coincida.', msg);
      return true;
    }
    if (action === 'personalidad') {
      const ok = personality.setPreset(chat, tail.toLowerCase());
      await send(sock, chat, ok ? `🎭 Personalidad configurada: ${tail}.` : `Opciones disponibles: ${Object.keys(personality.presets()).join(', ')}`, msg);
      return true;
    }
    if (action === 'personalidades') {
      await send(sock, chat, '🎭 *PERSONALIDADES*\n' + Object.entries(personality.presets()).map(([k, v]) => `• ${k}: ${v}`).join('\n'), msg);
      return true;
    }
    if (action === 'tono') {
      if (tail.length < 12) { await send(sock, chat, 'Describe el tono con al menos 12 caracteres.', msg); return true; }
      const ok = personality.setPersonality(chat, tail);
      await send(sock, chat, ok ? '🎨 Tono personalizado guardado.' : 'No se pudo guardar el tono. Revisa la descripción.', msg);
      return true;
    }
    if (action === 'probabilidad') {
      if (!/^(0|[1-9]|[1-4][0-9]|50)$/.test(tail)) {
        await send(sock, chat, 'Usa un número entero entre 0 y 50. Ejemplo: `.vidapropia probabilidad 15`.', msg); return true;
      }
      const n = Number(tail), ok = personality.setProbability(chat, n / 100);
      await send(sock, chat, ok ? `🎚️ Probabilidad configurada en ${n}%. Se mantienen los límites de frecuencia.` : 'No se pudo cambiar la probabilidad.', msg);
      return true;
    }
    if (action === 'acciones') {
      await send(sock, chat, '🛡️ *ACCIONES PERMITIDAS*\n' + actions.list().map((x, i) => `${i + 1}. ${clean(x, 150)}`).join('\n'), msg);
      return true;
    }
    if (['estadisticas', 'stats'].includes(action)) {
      const a = analytics.report(chat), d = analytics.daily(chat);
      await send(sock, chat,
        `📊 *ESTADÍSTICAS*\n\nMensajes atendidos: ${a.messages}\nRespuestas últimas 24 h: ${d.speeches}\nErrores registrados: ${a.errors}\nÚltima intervención: ${a.lastSpoke || 'ninguna'}\n\n*Acciones más usadas*\n` +
        (analytics.topActions(chat).map(x => `• ${clean(x.action, 80)}: ${x.count}`).join('\n') || 'Sin acciones registradas.'), msg);
      return true;
    }
    if (action === 'eventos') {
      const list = events.list(chat).slice(0, 10);
      await send(sock, chat, '📅 *EVENTOS DEL GRUPO*\n\n' + (list.map(e => `• ${clean(e.title, 100)} — ${clean(e.when, 60)} [${clean(e.status, 30)}]`).join('\n') || 'No hay eventos guardados.'), msg);
      return true;
    }
    if (action === 'ideas') {
      const list = events.ideas(chat).slice(0, 10);
      await send(sock, chat, '💡 *IDEAS DEL GRUPO*\n\n' + (list.map(e => `• ${clean(e.text, 180)} — ${e.votes} votos [${e.id}]`).join('\n') || 'Todavía no hay ideas.'), msg);
      return true;
    }
    if (action === 'idea') {
      if (tail.length < 5) { await send(sock, chat, 'Uso: `.vidapropia idea <propuesta>`', msg); return true; }
      const idea = events.addIdea(chat, tail, clean(id, 100) || 'miembro');
      await send(sock, chat, `💡 *PROPUESTA REGISTRADA*\n${clean(idea.text, 250)}\n\nCódigo: ${idea.id}`, msg);
      return true;
    }
    if (action === 'revisar') {
      const items = moderation.list(chat).filter(x => x.status === 'review').slice(0, 8);
      await send(sock, chat, '🔎 *ALERTAS PARA REVISAR*\n\n' + (items.map(x => `• ${clean((x.reasons || []).join(', '), 150)} — ${x.id}`).join('\n') || 'No hay alertas pendientes.') + '\n\nEsta función informa; no sanciona automáticamente.', msg);
      return true;
    }
    await send(sock, chat, help(), msg);
    return true;
  } catch (err) {
    console.error('[VIDA:COMANDO]', safeError(err));
    try { if (analytics?.increment) analytics.increment(chat, 'errors'); } catch {}
    await send(sock, chat, '⚠️ No pude completar esa operación. Revisa que el motor `vida.js` y sus módulos estén instalados.', msg);
    return true;
  }
}

module.exports = execute;
module.exports.manejarMensaje = manejarMensaje;
module.exports.help = help;
module.exports.core = core;
