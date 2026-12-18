// ==========================================
// TITANBOT v3.1.0
// INICIO.JS
// Menú con nombres y descripciones organizados.
// No modifica la lógica de los demás módulos.
// ==========================================

const config = require("../config");
const fs = require("fs");
const path = require("path");

async function inicio(sock, chat, comando, args, id, esGrupo, esAdmin) {
  const cmd = String(comando || "").toLowerCase();

  if (cmd === "menu" || cmd === "menú") {
    await sock.sendMessage(chat, {
      text: "🎄❄️━━━━━━━━━━━━━━━━━━━━━━━━❄️🎄\n✨ 𝓣𝓘𝓣𝓐𝓝𝓑𝓞𝓣 ✨\n🎄❄️━━━━━━━━━━━━━━━━━━━━━━━━❄️🎄"
    });

    const archivoMenu = path.join(__dirname, "..", "menu.mp4");
    try {
      if (!fs.existsSync(archivoMenu)) throw new Error("No se encontró menu.mp4");
      const videoMenu = fs.readFileSync(archivoMenu);
      if (!videoMenu.length) throw new Error("menu.mp4 está vacío");
      await sock.sendMessage(chat, {
        video: videoMenu,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: "🎁✨ ¡La magia navideña de TITANBOT! ✨🎁"
      });
    } catch (error) {
      console.error("[MENU NAVIDEÑO]", error);
      await sock.sendMessage(chat, {
        text: "🎁✨ ¡La magia navideña de TITANBOT! ✨🎁"
      });
    }

    const menu = `
🎄🎁 𝕋𝕀𝕋𝔸ℕ𝔹𝕆𝕋 🎁🎄
✨ EDICIÓN ESPECIAL • NAVIDAD
🌟 Versión: 3.1.0 🌟

🕯️🎅 MENÚ PRINCIPAL 🎅🕯️
¡Bienvenido! Explora las funciones de TITANBOT.

🎄❄️══════〔 🏆 TEMPORADA TITAN 〕══════❄️🎄
.temporada — Consulta la temporada actual.
.temporadatop — Consulta el ranking de temporada.
.temporadarecompensas — Revisa los premios disponibles.
.temporadamision — Consulta las misiones de temporada.

🎄❄️══════〔 🏠 INICIO 〕══════❄️🎄
.menu — Muestra el menú de comandos.
.ping — Comprueba la conexión y respuesta del bot.
.info — Consulta la información general del bot.
.version — Muestra la versión instalada.
.owner — Muestra el contacto del creador.
.bot — Consulta el estado del bot.
.ayuda — Muestra una guía de uso.

🎄❄️══════〔 👤 USUARIOS 〕══════❄️🎄
.registrar — Crea tu perfil en TITANBOT.
.perfil — Consulta tu perfil personal.
.nivel — Muestra tu nivel actual.
.xp — Consulta tu experiencia acumulada.
.rank — Consulta tu clasificación.
.top — Muestra el ranking de usuarios.

🎄❄️══════〔 ⚔️ DUELO TITAN 〕══════❄️🎄
.duelo @usuario — Desafía a otro participante.
.aceptarduelo — Acepta un desafío pendiente.
.rechazar — Rechaza una invitación.
.atacar — Ejecuta una acción de ataque dentro del juego.
.defender — Activa una acción defensiva.
.habilidad — Consulta o utiliza tus habilidades.
.especial — Ejecuta una habilidad especial.
.curar — Recupera energía dentro del juego.
.cargar — Acumula energía.
.riesgo — Realiza una acción de riesgo del juego.

🎄❄️══════〔 🏴‍☠️ ONE PIECE 〕══════❄️🎄 .onepiece — Obtén un personaje aleatorio de One Piece. .onepie — Obtén otro personaje aleatorio. .onepiedex — Consulta tu colección de personajes. .onepieinfo — Consulta información de un personaje. .onepiebuscar — Busca personajes de One Piece. .onepietop — Ranking de coleccionistas de One Piece.

🎄❄️══════〔 ⚡ POKÉMON 〕══════❄️🎄 .pokemon — Captura un Pokémon aleatorio. .mispokemon — Consulta tu colección de Pokémon. .pokemoninfo — Consulta información de un Pokémon. .pokebuscar — Busca Pokémon por nombre o número. .toppokemon — Ranking de entrenadores Pokémon.

🎄❄️══════〔 💰 ECONOMÍA 〕══════❄️🎄
.saldo — Consulta tus monedas disponibles.
.daily — Reclama la recompensa diaria.
.trabajar — Gana monedas mediante trabajos virtuales.
.minar — Obtén minerales y recompensas.
.pescar — Consigue recursos mediante la pesca.
.inventario — Consulta tus artículos.
.mercado — Explora los artículos disponibles.
.comprar — Compra un artículo.
.transferir — Envía monedas a otro usuario.

🎄❄️══════〔 🐾 MASCOTAS 〕══════❄️🎄
.mascota — Consulta tu mascota actual.
.crearmascota — Crea o adopta una mascota.
.alimentar — Alimenta a tu mascota.
.jugar — Juega con tu mascota.
.bañar — Asea a tu mascota.
.dormir — Permite que tu mascota descanse.
.estado — Consulta sus estadísticas.
.evolucionar — Evoluciona a tu mascota.
.tienda — Explora la tienda de mascotas.
.comprar — Compra artículos disponibles.
.inventario — Consulta tus objetos.

🎄❄️══════〔 🎯 MISIONES 〕══════❄️🎄
.misiones — Consulta las misiones disponibles.
.mision — Muestra información de una misión.
.misionesinfo — Consulta detalles del sistema de misiones.
.misioncompletar — Registra una misión completada.
.misionreclamar — Reclama las recompensas obtenidas.

🎄❄️══════〔 🎮 JUEGOS 〕══════❄️🎄
.juegos — Explora los juegos disponibles.
.dado — Lanza un dado virtual.
.moneda — Lanza una moneda virtual.
.adivina — Juega a adivinar.
.ppt — Juega piedra, papel o tijera.
.trivia — Responde preguntas de cultura general.
.numero — Participa en el juego de números.
.suerte — Prueba tu suerte.
.8ball — Recibe una respuesta de la bola mágica.

🎄❄️══════〔 🔮 PREDICCIONES 〕══════❄️🎄
.prediccion — Genera una predicción aleatoria.
.amor — Recibe una predicción temática de amor.
.suerte — Consulta una predicción de fortuna.
.random — Obtén un resultado aleatorio.
.dinero — Recibe una predicción sobre dinero.
.gamer — Consulta una predicción gamer.
.social — Recibe una predicción social.
.nocturna — Genera una predicción nocturna.
.epica — Obtén una predicción épica.
.troll — Recibe una predicción humorística.

🎄❄️══════〔 🎰 RULETA 〕══════❄️🎄
.ruleta — Participa en la ruleta virtual.

🎄❄️══════〔 🎭 PERSONALIDAD 〕══════❄️🎄
.personalidad — Consulta o configura tu personalidad.
.aventurero — Selecciona el estilo aventurero.
.intelectual — Selecciona el estilo intelectual.
.gracioso — Selecciona el estilo gracioso.
.travieso — Selecciona el estilo travieso.
.heroe — Selecciona el estilo heroico.
.misterioso — Selecciona el estilo misterioso.
.energetico — Selecciona el estilo energético.
.tranquilo — Selecciona el estilo tranquilo.
.lider — Selecciona el estilo de liderazgo.
.creativo — Selecciona el estilo creativo.

🎄❄️══════〔 💍 MATRIMONIO 〕══════❄️🎄
.casar @usuario — Envía una propuesta de matrimonio.
.matrimonio — Consulta tu estado matrimonial.
.divorcio — Finaliza el vínculo matrimonial.

🎄❄️══════〔 🎭 ROLEPLAY 〕══════❄️🎄
.abrazar — Envía una acción de abrazo.
.besar — Envía una acción amistosa de beso.
.golpear — Representa una acción ficticia de golpe.
.patada — Representa una acción ficticia de patada.
.saludar — Saluda a otro participante.
.felicitar — Envía una felicitación.
.reir — Expresa risa.
.llorar — Representa tristeza.
.enojado — Expresa enojo.
.bailar — Comparte una acción de baile.

🎄❄️══════〔 🎉 DIVERSIÓN 〕══════❄️🎄
.ship — Calcula una compatibilidad ficticia entre usuarios.
.compatibilidad — Consulta una compatibilidad recreativa.
.gay — Comando recreativo de resultados aleatorios.
.crush — Descubre un resultado divertido sobre tu crush.
.suerte — Genera un resultado de suerte.
.frase — Comparte una frase.
.chiste — Cuenta un chiste.
.verdad — Recibe una pregunta de verdad.
.reto — Recibe un reto recreativo.
.8ball — Consulta la bola mágica.

🎄❄️══════〔 🛡️ ADMINISTRACIÓN TITAN 〕══════❄️🎄

⚙️ CONTROL DEL BOT .bot on — Activa el bot. .bot off — Desactiva el bot.

📜 REGLAS .reglas — Muestra las reglas del grupo. .reglas agregar texto — Agrega una regla.

🔗 ANTISPAM .antispam on — Activa el antispam. .antispam off — Desactiva el antispam. .antispam estado — Consulta su estado.

⚠️ ADVERTENCIAS .advertir @usuario — Da una advertencia. .advertir @usuario 2 — Da dos advertencias. .advertencias @usuario — Consulta sus advertencias. .delwarn @usuario 1 — Elimina una advertencia. .delwarn @usuario — Elimina todas las advertencias. 3 advertencias — Expulsión automática.

🔒 BLOQUEO TEMPORAL .bloqueo @usuario — Bloquea temporalmente a un usuario. .desbloqueo @usuario — Retira el bloqueo.

🔔 ALERTAS .alerts on — Activa las alertas de administradores. .alerts off — Desactiva las alertas de administradores.

🎄❄️════════════════════════════❄️🎄

🎄❄️══════〔 ⚔️ BATALLAS 〕══════❄️🎄
.batalla @usuario — Inicia un desafío de batalla del juego.
.aceptar — Acepta una invitación pendiente.
.rechazar — Rechaza una invitación.
.atacar — Ejecuta una acción de ataque del juego.
.defender — Ejecuta una acción de defensa del juego.
.habilidad — Consulta o utiliza habilidades.
.batallainfo — Consulta información de la batalla.
.rendirse — Abandona la batalla.

🎄❄️══════〔 👥 GRUPOS 〕══════❄️🎄
.admins — Muestra la lista de administradores.
.tagall — Menciona a todos los participantes.
.hidetag — Envía una mención general sin mostrar etiquetas.
.reglas — Muestra las reglas del grupo.
.bienvenida — Configura el mensaje de bienvenida.
.despedida — Configura el mensaje de despedida.
.antilink — Gestiona la protección contra enlaces.
.antispam — Gestiona la protección contra spam.

🎄❄️══════〔 🎅 COMANDOS ESPECIALES 〕══════❄️🎄
.dulce — Envía una interacción temática de dulzura.
.susto — Envía una interacción de susto.
.maldicion — Activa una interacción ficticia de maldición.
.asustar — Asusta a otro participante de forma recreativa.
.comer — Representa una acción de comer.
.suspiro — Comparte una reacción de suspiro.
.lunaroja — Activa una interacción temática de luna roja.
.morder — Representa una acción ficticia de mordida.
.elegancia — Comparte una reacción elegante.
.gifbailar — Envía una animación de baile.
.gifinvocar — Envía una animación de invocación.

🎄❄️══════〔 📅 EVENTOS DEL GRUPO 〕══════❄️🎄
.evento — Consulta el sistema de eventos.
.evento crear — Crea un evento.
.evento lista — Muestra los eventos disponibles.
.evento info — Consulta los detalles de un evento.
.evento participar — Registra tu participación.
.evento borrar — Elimina un evento.
.evento ayuda — Muestra la ayuda de eventos.

📊 ENCUESTAS
.encuesta — Crea o consulta una encuesta.
.votar — Registra tu voto.

🎉 SORTEOS
.sorteo — Gestiona un sorteo.

🎄❄️══════〔 📥 DESCARGAS 〕══════❄️🎄
.mediafire <enlace> — Descarga archivos de MediaFire.
.mf <enlace> — Acceso rápido a descargas de MediaFire.
.mp4 <enlace o búsqueda> — Busca o descarga un video.
.ytmp4 <enlace o búsqueda> — Descarga videos de YouTube.
.mp4doc <enlace> — Envía un video como documento.
.pinterest <búsqueda o enlace> — Busca contenido en Pinterest.
.pin <búsqueda o enlace> — Acceso rápido a Pinterest.
.pixiv <búsqueda o enlace> — Busca contenido en Pixiv.
.px <búsqueda o enlace> — Acceso rápido a Pixiv.
.pixivpdf <búsqueda o enlace> — Gestiona contenido en formato PDF.
.ytaudio <enlace o búsqueda> — Busca o descarga audio.

🎄❄️══════〔 🎨 STICKERS 〕══════❄️🎄
.sticker — Convierte una imagen o video en sticker.
.stickertexto — Crea un sticker con texto.
.toimg — Convierte un sticker en imagen.
.take — Personaliza el paquete o autor de un sticker.

🎄❄️══════〔 📖 HISTORIA 〕══════❄️🎄
.historia — Consulta tu historia.
.origen — Descubre el origen de tu personaje.
.aventura — Inicia o continúa una aventura.
.progreso — Consulta tu progreso.
.niveles — Consulta los niveles disponibles.
.logros — Revisa tus logros.
.capitulos — Consulta los capítulos.
.destino — Descubre tu destino.
.futuro — Consulta tu futuro.
.leyenda — Consulta tu leyenda.

🎄❄️══════〔 ⚔️ CLANES TITAN 〕══════❄️🎄
.crearclan <nombre> — Crea un clan.
.clan — Consulta la información de tu clan.
.claninfo — Muestra los detalles del clan.
.unirme <nombre> — Solicita unirte a un clan.
.salirclan — Abandona tu clan.
.invitarclan @usuario — Invita a alguien al clan.
.aceptarclan — Acepta una invitación.
.rechazarclan — Rechaza una invitación.
.rangoclan @usuario <rango> — Cambia el rango de un integrante.
.expulsarclan @usuario — Expulsa a un integrante.
.guerraclan <nombre> — Inicia una guerra entre clanes.
.rankingclan — Consulta el ranking de clanes.
.disolverclan — Disuelve tu clan.

🎄❄️══════〔 👑 RANKING PREMIUM 〕══════❄️🎄
.rankingpremium — Consulta la clasificación premium.
.top — Consulta los usuarios mejor posicionados.
.mi-ranking — Consulta tu posición personal.

🎄❄️══════〔 🐾 RACHA ANIMAL 〕══════❄️🎄
.racha — Registra tu racha diaria.
.rachaestado — Consulta tu racha y récord.
.rachalista — Consulta la lista de los 50 animales.

🎄❄️══════〔 🎖️ TÍTULOS 〕══════❄️🎄
.titulo — Consulta tu título actual.
.titulos — Explora los títulos disponibles.
.tituloestado — Consulta tu progreso de títulos.

🎄❄️══════〔 🃏 CARTAS 〕══════❄️🎄
.pokemon — Participa en el sistema de cartas Pokémon.
.onepiece — Participa en el sistema de cartas de One Piece.

🎄❄️══════〔 🏆 EJÉRCITO DORADO 〕══════❄️🎄
.ejercito — Consulta tu ejército.
.reclutar — Recluta integrantes.
.atacar @usuario — Inicia una acción de ataque del juego.
.defender — Protege tu ejército.
.fortaleza — Consulta tu fortaleza.
.entrenar — Entrena tus unidades.

🎄❄️══════〔 🛡️ ADMINISTRACIÓN 〕══════❄️🎄
.promote @usuario — Concede permisos de administrador.
.demote @usuario — Retira permisos de administrador.
.kick @usuario — Retira a un participante del grupo.
.add número — Invita a un número al grupo.
.mute — Restringe temporalmente la participación.
.unmute — Retira la restricción de participación.
.warn @usuario — Registra una advertencia.

🎄❄️══════〔 🏝️ ISLA 〕══════❄️🎄
.isla — Consulta tu isla.
.adoptar — Adopta un compañero o elemento disponible.
.explorar — Explora tu isla.
.construir — Construye en tu isla.
.inventario — Consulta tus recursos.
.islastats — Consulta las estadísticas de tu isla.
.islaranking — Consulta el ranking de islas.

🎄❄️══════〔 🎄📖 LIBRO PROHIBIDO 〕══════❄️🎄
.libro — Consulta el libro mágico.
.hechizo — Explora o utiliza hechizos ficticios.
.hechizo @usuario — Envía una interacción mágica a otro usuario.
.ojo — Consulta el ojo místico.
.invocar — Ejecuta una invocación ficticia.
.maldicion @usuario — Envía una interacción temática ficticia.
.proteccion — Activa una protección del juego.
.ritual — Inicia un ritual ficticio.

🎄❄️══════〔 👹 BOSS 〕══════❄️🎄
.boss — Consulta o inicia el desafío contra un jefe.
.bossestado — Consulta el estado del jefe.

🎄❄️══════〔 🎉 EVENTOS 〕══════❄️🎄
.evento — Consulta el sistema de eventos.
.eventos — Muestra los eventos disponibles.

🎄❄️══════〔 🌑 MAGICKA MÁXIMA 〕══════❄️🎄
.magicka — Consulta el sistema Magicka.
.magicka estado — Muestra tu estado Magicka.
.magicka despertar — Despierta tu poder.
.magicka entrenar — Entrena tus habilidades.
.magicka hechizo — Consulta o utiliza hechizos.
.magicka maxima — Consulta el poder máximo.
.magi — Acceso al sistema mágico.

🎄❄️══════〔 🟢 VIDA PROPIA • BÁSICOS 〕══════❄️🎄
.vidapropia — Consulta el sistema Vida Propia.
.vidapropia ayuda — Muestra la guía de comandos.
.vidapropia estado — Consulta el estado del sistema.
.vidapropia activar — Activa el sistema.
.vidapropia desactivar — Desactiva el sistema.
.vidapropia demo — Ejecuta una demostración.
.vidapropia memoria — Consulta la memoria.
.vidapropia eventos — Consulta los eventos registrados.
.vidapropia ideas — Muestra las ideas disponibles.
.vidapropia acciones — Consulta las acciones permitidas.
.vidapropia estadisticas — Muestra las estadísticas.

🎄❄️══════〔 🔴 VIDA PROPIA • AVANZADOS 〕══════❄️🎄
.vidapropia diagnostico — Ejecuta una revisión del sistema.
.vidapropia informe — Genera un informe del sistema.
.vidapropia seguridad — Consulta la configuración de seguridad.
.vidapropia recordar <texto> — Guarda un dato en la memoria.
.vidapropia olvidar <texto> — Solicita olvidar un dato guardado.
.vidapropia personalidad <tipo> — Cambia el estilo de personalidad.
.vidapropia personalidades — Muestra los estilos disponibles.
.vidapropia tono <texto> — Configura el tono de conversación.
.vidapropia probabilidad <0-50> — Ajusta la probabilidad de intervención.
.vidapropia idea <propuesta> — Envía una propuesta.
.vidapropia revisar — Revisa propuestas pendientes.

🎄❄️══════〔 ⚙️ CONFIGURACIÓN DEL GRUPO 〕══════❄️🎄
.linkgrupo — Muestra el enlace del grupo.
.setnombre — Cambia el nombre del grupo.
.setdescripcion — Cambia la descripción del grupo.
.grupo — Consulta información del grupo.
.cerrar — Restringe el envío de mensajes.
.abrir — Permite nuevamente el envío de mensajes.

🎄❄️══════〔 🛠️ HERRAMIENTAS 〕══════❄️🎄
.hora — Muestra la hora actual.
.fecha — Muestra la fecha actual.
.id — Muestra el identificador del chat o usuario.
.random — Genera un resultado aleatorio.
.calculadora — Realiza operaciones matemáticas.
.mayusculas — Convierte texto a mayúsculas.
.minusculas — Convierte texto a minúsculas.
.ping — Comprueba la conexión del bot.

🎄❄️══════〔 ⚙️ AJUSTES 〕══════❄️🎄
.configgrupo — Consulta la configuración del grupo.
.estadogrupo — Muestra el estado del grupo.
.bienvenidaestado — Consulta el estado de bienvenida.
.despedidaestado — Consulta el estado de despedida.
.antilinkestado — Consulta el estado del filtro de enlaces.
.antispamestado — Consulta el estado del filtro antispam.

🎄❄️══════〔 👑 OWNER 〕══════❄️🎄
.botstatus — Consulta el estado técnico del bot.
.broadcast — Envía un aviso a los chats autorizados.
.shutdown — Solicita apagar el bot.

🎄❄️━━━━━━━━━━━━━━━━━━━━━━━━❄️🎄
🎅 ${config.nombre} • NAVIDAD 🎄
🌟 Sistema v3.1.0
🎁 Que la magia de la Navidad comience...
🎄❄️━━━━━━━━━━━━━━━━━━━━━━━━❄️🎄
`;

    await sock.sendMessage(chat, { text: menu });
    return true;
  }

  if (cmd === "ping") {
    await sock.sendMessage(chat, {
      text: `🏓 PONG!\n\n🤖 ${config.nombre}\n⚡ Bot activo\n🚀 Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "info") {
    await sock.sendMessage(chat, {
      text: `╔════════════════════╗\n🤖 ${config.nombre}\n╚════════════════════╝\n\n📌 Información del bot\n\n⚡ Versión: ${config.version}\n💰 Moneda: ${config.moneda}\n🔧 Prefijo: ${config.prefijo}\n🌐 Web: ${config.web}\n\n📡 Estado: 🟢 Online`
    });
    return true;
  }

  if (cmd === "version") {
    await sock.sendMessage(chat, {
      text: `🤖 ${config.nombre}\n\n📦 Versión actual:\n${config.version}\n\n🟢 Estado: Funcionando\n⚡ Sistema: TITANBOT v3.1`
    });
    return true;
  }

  if (cmd === "owner") {
    await sock.sendMessage(chat, {
      text: `👑 CREADOR DE ${config.nombre}\n\n📞 Contacto:\n+${config.creador}\n\n🤖 Bot: ${config.nombre}\n⚡ Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "bot") {
    await sock.sendMessage(chat, {
      text: `🤖 ${config.nombre}\n\n🟢 El bot está funcionando correctamente.\n⚡ Versión: ${config.version}`
    });
    return true;
  }

  if (cmd === "ayuda" || cmd === "help") {
    await sock.sendMessage(chat, {
      text: `📚 AYUDA - ${config.nombre}\n\n.menu — Muestra todos los comandos.\n.ping — Comprueba la conexión.\n.info — Muestra información del bot.\n.version — Consulta la versión.\n.owner — Muestra el contacto del creador.`
    });
    return true;
  }

  return false;
}

module.exports = inicio;
module.exports.inicio = inicio;
