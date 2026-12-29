// ==========================================
// VIOLET EVERGARDEN
// INICIO.JS
// Menú con nombres y descripciones organizados.
// No modifica la lógica de los demás módulos.
// ==========================================

const config = require("../config");
const fs = require("fs");
const path = require("path");

async function inicio(sock, chat, comando, args, id, esGrupo, esAdmin) {
  const inicioComando = process.hrtime.bigint();
  const cmd = String(comando || "").toLowerCase();

  if (cmd === "menu" || cmd === "menú") {
    // Un solo mensaje: GIF y menú completo en el caption.
    const archivoMenu = path.join(__dirname, "..", "menu.mp4");

    const menu = `
╭━━━━━━━━━━━━━━〔 🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡 〕━━━━━━━━━━━━━━╮
│
│                 ¡Hola! Soy Violet Evergarden 🌸
│             Tu asistente multifuncional de WhatsApp.
│
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━━━━━━━━━━━━━━━〔 ✦ 𝗜𝗡𝗙𝗢 𝗗𝗘 𝗟𝗔 𝗕𝗢𝗧 ✦ 〕━━━━━━━━━━━━━━━━╮
│ ✧ 🌸 TEMÁTICA: VIOLET EVERGARDEN
│ ✧ 🚩 MODO: MULTIFUNCIONAL
│ ✧ 🤖 NOMBRE: ${config.nombre}
│ ✧ 📦 VERSIÓN: ${config.version}
│ ✧ 💰 MONEDA: ${config.moneda}
│ ✧ 🟢 ESTADO: ONLINE
│ ✧ 🔹 PREFIJO: ${config.prefijo}
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

             ╭──────〔 𝗠𝗘𝗡Ú 𝗗𝗘 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 〕──────╮
                    ✧ Elige una función ✧

╭┈➤ 〔 🏆 𝗧𝗘𝗠𝗣𝗢𝗥𝗔𝗗𝗔 𝗧𝗜𝗧𝗔𝗡 〕
│ ✧ *Temporada*
│   Consulta la información y las recompensas de temporada.
│ ✧ *Temporadatop*
│   Consulta la información y las recompensas de temporada.
│ ✧ *Temporadarecompensas*
│   Consulta la información y las recompensas de temporada.
│ ✧ *Temporadamision*
│   Consulta tu misión diaria y su progreso.
│ ✧ *Temporadareclamar*
│   Reclama las recompensas pendientes.
│ ✧ *Temporadaweb*
│   Abre la página web con los 12 mundos y el historial.

╭┈➤ 〔 🏠 𝗜𝗡𝗜𝗖𝗜𝗢 〕
│ ✧ *Menu*
│   Muestra el menú completo de Violet Evergarden.
│ ✧ *Ping*
│   Muestra el tiempo de procesamiento del comando.
│ ✧ *Infobot*
│   Muestra la información general de TITANBOT.
│ ✧ *Runtime*
│   Muestra cuánto tiempo lleva encendido el bot.
│ ✧ *Info*
│   Muestra la información del bot.
│ ✧ *Version*
│   Consulta la versión instalada.
│ ✧ *Owner*
│   Muestra el contacto del creador.
│ ✧ *Bot*
│   Comprueba el estado del bot.
│ ✧ *Ayuda*
│   Muestra ayuda para usar los comandos.
│ ✧ *Terminos*
│   Consulta las condiciones de uso y los créditos de TITANBOT.

╭┈➤ 〔 👤 𝗨𝗦𝗨𝗔𝗥𝗜𝗢𝗦 〕
│ ✧ *Registrar*
│   Registra tu cuenta en el bot.
│ ✧ *Perfil*
│   Muestra tu perfil de usuario.
│ ✧ *Nivel*
│   Consulta tu nivel actual.
│ ✧ *Xp*
│   Muestra tu experiencia acumulada.
│ ✧ *Rank*
│   Consulta tu posición en el ranking.
│ ✧ *Top*
│   Muestra los usuarios destacados.

╭┈➤ 〔 🎮 𝗥𝗢𝗕𝗟𝗢𝗫 〕
│ ✧ *Roblox <usuario>*
│   Consulta el perfil público de Roblox.
│ ✧ *Robloxavatar <usuario>*
│   Muestra el avatar de un usuario.
│ ✧ *Robloxid <usuario>*
│   Consulta el ID de una cuenta.
│ ✧ *Robloxamigos <usuario>*
│   Consulta cuántos amigos tiene.
│ ✧ *Robloxjuegos <usuario>*
│   Muestra sus juegos favoritos públicos.
│ ✧ *Robloxgrupo <ID>*
│   Consulta la información de un grupo.
│ ✧ *Robloxjuego <ID de universo>*
│   Consulta estadísticas de un juego.

╭┈➤ 〔 🏆 𝗖𝗟𝗔𝗦𝗛 𝗥𝗢𝗬𝗔𝗟𝗘 〕
│ ✧ *Crperfil #TAG*
│   Consulta el perfil y las estadísticas de un jugador.
│ ✧ *Crcopas #TAG*
│   Muestra las copas, récord y arena.
│ ✧ *Crcartas #TAG*
│   Consulta las cartas del jugador.
│ ✧ *Crmazo #TAG*
│   Muestra su mazo actual.
│ ✧ *Crbatallas #TAG*
│   Consulta sus diez batallas recientes.
│ ✧ *Crestadisticas #TAG*
│   Muestra victorias, derrotas y rendimiento reciente.
│ ✧ *Crcomparar #TAG1 #TAG2*
│   Compara las copas y niveles de dos jugadores.
│ ✧ *Crranking*
│   Consulta el top mundial de jugadores.
│ ✧ *Crclan #TAG*
│   Muestra la información y los datos de un clan.
│ ✧ *Crmiembros #TAG*
│   Lista los miembros y sus copas.

╭┈➤ 〔 ⚔️ 𝗗𝗨𝗘𝗟𝗢 𝗧𝗜𝗧𝗔𝗡 〕
│ ✧ *Duelo @usuario*
│   Reta a otro usuario a un duelo.
│ ✧ *Aceptarduelo*
│   Acepta el duelo recibido.
│ ✧ *Rechazar*
│   Rechaza el desafío recibido.
│ ✧ *Atacar*
│   Realiza un ataque durante el combate.
│ ✧ *Defender*
│   Reduce el daño recibido.
│ ✧ *Habilidad*
│   Consulta o utiliza una habilidad.
│ ✧ *Especial*
│   Ejecuta un movimiento especial.
│ ✧ *Curar*
│   Recupera puntos de vida.
│ ✧ *Cargar*
│   Prepara energía para el combate.
│ ✧ *Riesgo*
│   Realiza una acción de riesgo.

╭┈➤ 〔 🏴‍☠️ 𝗢𝗡𝗘 𝗣𝗜𝗘𝗖𝗘 〕 
│ ✧ *Onepiece*
│   Abre las funciones de One Piece.
│ ✧ *Onepie*
│   Consulta contenido de One Piece.
│ ✧ *Onepiedex*
│   Muestra la colección de personajes.
│ ✧ *Onepieinfo*
│   Consulta información de un personaje.
│ ✧ *Onepiebuscar*
│   Busca personajes de One Piece.
│ ✧ *Onepietop*
│   Muestra el ranking de One Piece.

╭┈➤ 〔 ⚡ 𝗣𝗢𝗞É𝗠𝗢𝗡 〕 
│ ✧ *Pokemon*
│   Abre las funciones de Pokémon.
│ ✧ *Mispokemon*
│   Muestra tus Pokémon.
│ ✧ *Pokemoninfo*
│   Consulta información de un Pokémon.
│ ✧ *Pokebuscar*
│   Busca un Pokémon.
│ ✧ *Toppokemon*
│   Muestra el ranking Pokémon.

╭┈➤ 〔 💰 𝗘𝗖𝗢𝗡𝗢𝗠Í𝗔 〕
│ ✧ *Saldo*
│   Consulta tu efectivo, banco y fortuna total.
│ ✧ *Bal*
│   Alias de Saldo; muestra tu cuenta.
│ ✧ *Daily*
│   Reclama tu recompensa cada 24 horas.
│ ✧ *Trabajar*
│   Realiza un trabajo y gana TitanCoins.
│ ✧ *Crime*
│   Participa en un evento ficticio y gana o pierde monedas.
│ ✧ *Dall*
│   Recibe una recompensa aleatoria de TitanCoins.
│ ✧ *Robar*
│   Juega una ronda con posibilidad de ganar o perder monedas.
│ ✧ *W*
│   Completa un encargo y recibe una recompensa.
│ ✧ *Slut*
│   Participa en un evento ficticio de fama y consigue un premio.
│ ✧ *Minar*
│   Encuentra minerales, agrégalos al inventario y gana monedas.
│ ✧ *Pescar*
│   Consigue peces, agrégalos al inventario y gana monedas.
│ ✧ *Transferir @usuario cantidad*
│   Envía TitanCoins a otro usuario.
│ ✧ *Depositar cantidad*
│   Guarda TitanCoins en tu cuenta bancaria.
│ ✧ *Retirar cantidad*
│   Pasa TitanCoins del banco a tu efectivo.
│ ✧ *Inventario*
│   Consulta los objetos que tienes.
│ ✧ *Mercado*
│   Explora los artículos disponibles y sus precios.
│ ✧ *Comprar artículo*
│   Compra un artículo del mercado.

╭┈➤ 〔 🐾 𝗠𝗔𝗦𝗖𝗢𝗧𝗔𝗦 〕
│ ✧ *Mascota*
│   Muestra información de tu mascota.
│ ✧ *Crearmascota*
│   Crea una nueva mascota.
│ ✧ *Alimentar*
│   Alimenta a tu mascota.
│ ✧ *Jugar*
│   Juega con tu mascota.
│ ✧ *Bañar*
│   Baña a tu mascota.
│ ✧ *Dormir*
│   Envía a tu mascota a descansar.
│ ✧ *Estado*
│   Consulta el estado actual.
│ ✧ *Evolucionar*
│   Evoluciona a tu mascota.
│ ✧ *Tienda*
│   Muestra los artículos de la tienda.
│ ✧ *Comprar*
│   Compra un artículo disponible.
│ ✧ *Inventario*
│   Muestra los objetos que tienes.

╭┈➤ 〔 🎯 𝗠𝗜𝗦𝗜𝗢𝗡𝗘𝗦 〕
│ ✧ *Misiones*
│   Muestra tus misiones disponibles.
│ ✧ *Mision*
│   Consulta una misión.
│ ✧ *Misionesinfo*
│   Muestra detalles de las misiones.
│ ✧ *Misioncompletar*
│   Marca una misión como completada.
│ ✧ *Misionreclamar*
│   Reclama la recompensa de una misión.

╭┈➤ 〔 🎮 𝗝𝗨𝗘𝗚𝗢𝗦 〕
│ ✧ *Juegos*
│   Muestra los juegos disponibles.
│ ✧ *Dado*
│   Lanza un dado.
│ ✧ *Moneda*
│   Lanza una moneda al azar.
│ ✧ *Adivina*
│   Juega a adivinar el resultado.
│ ✧ *Piedrapapeltijera <piedra/papel/tijera>*
│   Juega piedra, papel o tijera contra TITANBOT.
│ ✧ *Ppt <piedra/papel/tijera>*
│   Atajo para jugar piedra, papel o tijera.
│ ✧ *Ppttop*
│   Consulta el TOP 10 de victorias de piedra, papel o tijera.
│ ✧ *Adivinanumero*
│   Inicia el reto de adivinar un número del 1 al 100.
│ ✧ *Intento <número>*
│   Envía tu intento para descubrir el número secreto.
│ ✧ *Cancelaradivinanumero*
│   Cancela la partida activa de adivinar el número.
│ ✧ *Trivia*
│   Responde preguntas de trivia.
│ ✧ *Numero*
│   Juega a adivinar un número.
│ ✧ *Suerte*
│   Prueba tu suerte.
│ ✧ *8ball*
│   Obtén una respuesta al azar.

╭┈➤ 〔 ✨ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 𝗘𝗦𝗣𝗘𝗖𝗜𝗔𝗟𝗘𝗦 〕
│ ✧ *Ship @usuario1 @usuario2*
│   Crea una pareja y muestra su compatibilidad con las fotos.
│ ✧ *Meme*
│   Crea y comparte memes divertidos.
│ ✧ *Crush*
│   Descubre un crush de forma aleatoria y divertida.
│ ✧ *Personalidad*
│   Genera un resultado divertido de personalidad.
│ ✧ *Iq*
│   Muestra un resultado de IQ solo por entretenimiento.
│ ✧ *Torneo*
│   Organiza torneos, participantes y eliminatorias.
│ ✧ *Confesion*
│   Envía o consulta confesiones del grupo.
│ ✧ *Subasta*
│   Crea y participa en subastas.
│ ✧ *Adivinafoto*
│   Adivina qué persona u objeto aparece en una foto.
│ ✧ *Pasaporte*
│   Genera tu pasaporte visual de TITANBOT.
│ ✧ *Identidad*
│   Crea una tarjeta de identificación con tu perfil.
│ ✧ *Expediente*
│   Muestra un expediente ficticio con datos y estadísticas.
│ ✧ *Definir <palabra>*
│   Busca el significado y ejemplos de una palabra.
│ ✧ *Moneda*
│   Lanza una moneda virtual: cara o cruz.
│ ✧ *Ia <pregunta>*
│   Consulta al asistente inteligente de TITANBOT.

╭┈➤ 〔 🎰 𝗥𝗨𝗟𝗘𝗧𝗔 〕
│ ✧ *Ruleta*
│   Gira la ruleta y descubre el resultado.

╭┈➤ 〔 🎭 𝗣𝗘𝗥𝗦𝗢𝗡𝗔𝗟𝗜𝗗𝗔𝗗 〕
│ ✧ *Personalidad*
│   Descubre un tipo de personalidad.
│ ✧ *Aventurero*
│   Utiliza la función de aventurero.
│ ✧ *Intelectual*
│   Utiliza la función de intelectual.
│ ✧ *Gracioso*
│   Utiliza la función de gracioso.
│ ✧ *Travieso*
│   Utiliza la función de travieso.
│ ✧ *Heroe*
│   Utiliza la función de heroe.
│ ✧ *Misterioso*
│   Utiliza la función de misterioso.
│ ✧ *Energetico*
│   Utiliza la función de energetico.
│ ✧ *Tranquilo*
│   Utiliza la función de tranquilo.
│ ✧ *Lider*
│   Utiliza la función de lider.
│ ✧ *Creativo*
│   Utiliza la función de creativo.

╭┈➤ 〔 💍 𝗠𝗔𝗧𝗥𝗜𝗠𝗢𝗡𝗜𝗢 〕
│ ✧ *Casar @usuario*
│   Propón matrimonio a otro usuario.
│ ✧ *Matrimonio*
│   Consulta tu matrimonio.
│ ✧ *Divorcio*
│   Finaliza un matrimonio.

╭┈➤ 〔 🎭 𝗥𝗢𝗟𝗘𝗣𝗟𝗔𝗬 〕
│ ✧ *Abrazar*
│   Envía un abrazo a otro usuario.
│ ✧ *Besar*
│   Envía un beso a otro usuario.
│ ✧ *Golpear*
│   Golpea a otro usuario en el rol.
│ ✧ *Patada*
│   Da una patada en el rol.
│ ✧ *Saludar*
│   Saluda a otro usuario.
│ ✧ *Felicitar*
│   Felicita a otro usuario.
│ ✧ *Reir*
│   Ríe con otro usuario.
│ ✧ *Llorar*
│   Expresa tristeza en el chat.
│ ✧ *Enojado*
│   Muestra una reacción de enojo.
│ ✧ *Bailar*
│   Muestra una animación de baile.

╭┈➤ 〔 🎉 𝗗𝗜𝗩𝗘𝗥𝗦𝗜Ó𝗡 〕
│ ✧ *Ship*
│   Calcula la compatibilidad de dos usuarios.
│ ✧ *Compatibilidad*
│   Calcula la compatibilidad entre usuarios.
│ ✧ *Gay*
│   Genera un porcentaje aleatorio de broma.
│ ✧ *Crush*
│   Muestra un resultado sobre tu crush.
│ ✧ *Suerte*
│   Prueba tu suerte.
│ ✧ *Frase*
│   Comparte una frase aleatoria.
│ ✧ *Chiste*
│   Cuenta un chiste.
│ ✧ *Verdad*
│   Propone una pregunta de verdad.
│ ✧ *Reto*
│   Propone un reto.
│ ✧ *8ball*
│   Obtén una respuesta al azar.

╭┈➤ 〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 𝗧𝗜𝗧𝗔𝗡 〕

⚙️ CONTROL DEL BOT 
│ ✧ *Bot on*
│   Comprueba el estado del bot.
│ ✧ *Bot off*
│   Comprueba el estado del bot.

📜 REGLAS 
│ ✧ *Reglas*
│   Muestra las reglas del grupo.
│ ✧ *Reglas agregar texto*
│   Muestra las reglas del grupo.

🔗 ANTISPAM
│ ✧ *Antispam on*
│   Configura la protección contra spam.
│ ✧ *Antispam off*
│   Configura la protección contra spam.
│ ✧ *Antispam estado*
│   Configura la protección contra spam.

⚠️ ADVERTENCIAS 
│ ✧ *Advertir @usuario*
│   Gestiona las advertencias de un participante.
│ ✧ *Advertir @usuario 2*
│   Gestiona las advertencias de un participante.
│ ✧ *Advertencias @usuario*
│   Gestiona las advertencias de un participante.
│ ✧ *Delwarn @usuario 1*
│   Elimina una advertencia de un participante.
│ ✧ *Delwarn @usuario*
│   Elimina una advertencia de un participante.

🔒 BLOQUEO TEMPORAL
│ ✧ *Bloqueo @usuario*
│   Utiliza la función de bloqueo.
│ ✧ *Desbloqueo @usuario*
│   Utiliza la función de desbloqueo.

🔔 ALERTAS 
│ ✧ *Alerts on*
│   Activa o desactiva las alertas del grupo.
│ ✧ *Alerts off*
│   Activa o desactiva las alertas del grupo.

✦════════════════════════════✦✦

╭┈➤ 〔 ⚔️ 𝗧𝗜𝗧𝗔𝗡 𝗪𝗔𝗥 — 𝗚𝗨𝗘𝗥𝗥𝗔 𝗗𝗘 𝗖𝗟𝗔𝗡𝗘𝗦 〕
│ ✧ *Titanwar*
│   Consulta la temporada y la fase actual de TITAN WAR.
│ ✧ *Registrarclan <nombre>*
│   Registra este grupo como un clan.
│ ✧ *Clanesmundial*
│   Muestra los clanes participantes y sus puntos.
│ ✧ *Clanwar*
│   Consulta el estado de la guerra de clanes.
│ ✧ *Gruposdisponibles*
│   Muestra los grupos donde está el bot que pueden recibir invitación.
│ ✧ *Invitarclan <grupo>*
│   Envía una invitación TITAN WAR a otro grupo.
│ ✧ *Aceptarguerra*
│   Acepta una invitación o desafío recibido por el grupo.
│ ✧ *Rechazarguerra*
│   Rechaza una invitación o desafío recibido.
│ ✧ *Unirmeclan*
│   Registra tu participación en el clan de este grupo.
│ ✧ *Salirclan*
│   Sale de tu clan registrado.
│ ✧ *Guerra <nombre del clan>*
│   Envía un desafío formal a otro clan.
│ ✧ *Alianza <clan> | <nombre>*
│   Propone una alianza a otro clan.
│ ✧ *Alianzaaceptar <clan>*
│   Acepta una propuesta de alianza.
│ ✧ *Representante @usuario*
│   El líder elige al representante de su clan.
│ ✧ *Batalla @usuario*
│   Inicia una batalla de roleplay entre clanes distintos.
│ ✧ *Fin*
│   Declara tu rendición y concede la victoria al rival.
│ ✧ *Merindo*
│   Declara tu rendición y concede la victoria al rival.
│ ✧ *Batallasemanal @representante*
│   Inicia la batalla semanal por 250 puntos.
│ ✧ *Rankingclanes*
│   Muestra la clasificación de los clanes.
│ ✧ *Rankingalianzas*
│   Muestra la clasificación de las alianzas.
│ ✧ *Estadisticasclan*
│   Muestra los datos del clan de este grupo.
│ ✧ *Historialguerra*
│   Consulta los resultados de las batallas registradas.

╭┈➤ 〔 👥 𝗚𝗥𝗨𝗣𝗢𝗦 〕
│ ✧ *Admins*
│   Muestra los administradores del grupo.
│ ✧ *Tagall*
│   Menciona a todos los integrantes.
│ ✧ *Hidetag*
│   Menciona al grupo sin mostrar etiquetas.
│ ✧ *Reglas*
│   Muestra las reglas del grupo.
│ ✧ *Bienvenida*
│   Configura o consulta la bienvenida.
│ ✧ *Despedida*
│   Configura o consulta la despedida.
│ ✧ *Antienlace on/off/estado*
│   Activa o desactiva el control de enlaces.
│ ✧ *Antilink on/off/estado*
│   Alias del control de enlaces.
│ ✧ *Antispam on/off/estado*
│   Configura la protección contra spam.
│ ✧ *Antillamadas on/off/estado*
│   Rechaza llamadas entrantes al número de TITANBOT (global).

╭┈➤ 〔 ✦ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 𝗘𝗦𝗣𝗘𝗖𝗜𝗔𝗟𝗘𝗦 〕
│ ✧ *Dulce*
│   Envía un GIF de Halloween de dulce.
│ ✧ *Susto*
│   Envía una reacción de susto.
│ ✧ *Maldicion*
│   Lanza una maldición.
│ ✧ *Asustar*
│   Asusta a otro usuario.
│ ✧ *Comer*
│   Muestra una animación de comer.
│ ✧ *Suspiro*
│   Envía una reacción de suspiro.
│ ✧ *Lunaroja*
│   Utiliza la función de lunaroja.
│ ✧ *Morder*
│   Muestra una animación de mordida.
│ ✧ *Elegancia*
│   Envía una animación elegante.
│ ✧ *Gifbailar*
│   Envía un GIF de baile.
│ ✧ *Gifinvocar*
│   Envía un GIF de invocación.

╭┈➤ 〔 📅 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕
│ ✧ *Evento*
│   Muestra la información de eventos.
│ ✧ *Evento crear*
│   Muestra la información de eventos.
│ ✧ *Evento lista*
│   Muestra la información de eventos.
│ ✧ *Evento info*
│   Muestra la información de eventos.
│ ✧ *Evento participar*
│   Muestra la información de eventos.
│ ✧ *Evento borrar*
│   Muestra la información de eventos.
│ ✧ *Evento ayuda*
│   Muestra la información de eventos.

📊 ENCUESTAS
│ ✧ *Encuesta*
│   Crea o consulta una encuesta.
│ ✧ *Votar*
│   Registra tu voto en una encuesta.

🎉 SORTEOS
│ ✧ *Sorteo*
│   Inicia o consulta un sorteo.

╭┈➤ 〔 📥 𝗗𝗘𝗦𝗖𝗔𝗥𝗚𝗔𝗦 〕
│ ✧ *Mediafire <enlace>*
│   Descarga un archivo de MediaFire.
│ ✧ *Mf <enlace>*
│   Descarga un archivo de MediaFire.
│ ✧ *Mp4 <enlace o búsqueda>*
│   Busca o descarga un video MP4.
│ ✧ *Ytmp4 <enlace o búsqueda>*
│   Descarga un video de YouTube.
│ ✧ *Mp4doc <enlace>*
│   Envía un video como documento.
│ ✧ *Pinterest <búsqueda o enlace>*
│   Busca imágenes en Pinterest.
│ ✧ *Pin <búsqueda o enlace>*
│   Busca una imagen.
│ ✧ *Pixiv <búsqueda o enlace>*
│   Busca contenido en Pixiv.
│ ✧ *Px <búsqueda o enlace>*
│   Atajo para buscar en Pixiv.
│ ✧ *Pixivpdf <búsqueda o enlace>*
│   Obtiene contenido de Pixiv en PDF.
│ ✧ *Ytaudio <enlace o búsqueda>*
│   Descarga el audio de YouTube.
│ ✧ *Instagram <enlace>*
│   Descarga un reel, video o imagen pública de Instagram.
│ ✧ *Ig <enlace>*
│   Alias para descargar contenido de Instagram.
│ ✧ *Reel <enlace>*
│   Descarga un reel de Instagram.

╭┈➤ 〔 🎨 𝗦𝗧𝗜𝗖𝗞𝗘𝗥𝗦 〕
│ ✧ *Sticker*
│   Convierte una imagen o video en sticker.
│ ✧ *Stickertexto*
│   Crea un sticker con texto.
│ ✧ *Toimg*
│   Convierte un sticker en imagen.
│ ✧ *Take*
│   Extrae o adapta un sticker.

╭┈➤ 〔 🛠️ 𝗛𝗘𝗥𝗥𝗔𝗠𝗜𝗘𝗡𝗧𝗔𝗦 〕
│ ✧ *Antivirus <enlace>*
│   Analiza la reputación de un enlace con VirusTotal.
│ ✧ *Antivirus estado*
│   Comprueba si la conexión con VirusTotal está configurada.
│ ✧ *Antivirus historial*
│   Muestra los últimos análisis realizados durante esta sesión.
│ ✧ *Traducir <idioma> <texto>*
│   Traduce un texto al idioma indicado.
│ ✧ *Tts <texto>*
│   Convierte un texto en audio.
│ ✧ *Qr <texto o enlace>*
│   Genera un código QR.
│ ✧ *Toimg*
│   Convierte un sticker en imagen (también disponible en Stickers).

╭┈➤ 〔 📖 𝗛𝗜𝗦𝗧𝗢𝗥𝗜𝗔 〕
│ ✧ *Historia*
│   Muestra tu historia.
│ ✧ *Origen*
│   Consulta el origen de tu historia.
│ ✧ *Aventura*
│   Continúa tu aventura.
│ ✧ *Progreso*
│   Muestra tu progreso.
│ ✧ *Niveles*
│   Consulta los niveles disponibles.
│ ✧ *Logros*
│   Muestra tus logros.
│ ✧ *Capitulos*
│   Consulta los capítulos.
│ ✧ *Destino*
│   Descubre tu destino.
│ ✧ *Futuro*
│   Consulta tu futuro.
│ ✧ *Leyenda*
│   Muestra la leyenda.

╭┈➤ 〔 ⚔️ 𝗖𝗟𝗔𝗡𝗘𝗦 𝗧𝗜𝗧𝗔𝗡 〕
│ ✧ *Crearclan <nombre>*
│   Crea un clan nuevo.
│ ✧ *Clan*
│   Muestra la información de tu clan.
│ ✧ *Claninfo*
│   Consulta los detalles del clan.
│ ✧ *Unirme <nombre>*
│   Solicita unirte a un clan.
│ ✧ *Salirclan*
│   Abandona tu clan actual.
│ ✧ *Invitarclan @usuario*
│   Utiliza la función de invitarclan.
│ ✧ *Aceptarclan*
│   Acepta una invitación de clan.
│ ✧ *Rechazarclan*
│   Rechaza una invitación de clan.
│ ✧ *Rangoclan @usuario <rango>*
│   Cambia el rango de un integrante.
│ ✧ *Expulsarclan @usuario*
│   Expulsa a un integrante del clan.
│ ✧ *Guerraclan <nombre>*
│   Inicia una guerra entre clanes.
│ ✧ *Rankingclan*
│   Muestra el ranking de clanes.
│ ✧ *Disolverclan*
│   Disuelve tu clan.

╭┈➤ 〔 👑 𝗥𝗔𝗡𝗞𝗜𝗡𝗚 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 〕
│ ✧ *Rankingpremium*
│   Utiliza la función de rankingpremium.
│ ✧ *Top*
│   Muestra los usuarios destacados.
│ ✧ *Mi-ranking*
│   Utiliza la función de mi-ranking.

╭┈➤ 〔 🐾 𝗥𝗔𝗖𝗛𝗔 𝗔𝗡𝗜𝗠𝗔𝗟 〕
│ ✧ *Racha*
│   Utiliza la función de racha.
│ ✧ *Rachaestado*
│   Utiliza la función de rachaestado.
│ ✧ *Rachalista*
│   Utiliza la función de rachalista.

╭┈➤ 〔 🎖️ 𝗧Í𝗧𝗨𝗟𝗢𝗦 〕
│ ✧ *Titulo*
│   Utiliza la función de titulo.
│ ✧ *Titulos*
│   Utiliza la función de titulos.
│ ✧ *Tituloestado*
│   Utiliza la función de tituloestado.

╭┈➤ 〔 🃏 𝗖𝗔𝗥𝗧𝗔𝗦 〕
│ ✧ *Pokemon*
│   Abre las funciones de Pokémon.
│ ✧ *Onepiece*
│   Abre las funciones de One Piece.

╭┈➤ 〔 🏆 𝗘𝗝É𝗥𝗖𝗜𝗧𝗢 𝗗𝗢𝗥𝗔𝗗𝗢 〕
│ ✧ *Ejercito*
│   Utiliza la función de ejercito.
│ ✧ *Reclutar*
│   Utiliza la función de reclutar.
│ ✧ *Atacar @usuario*
│   Realiza un ataque durante el combate.
│ ✧ *Defender*
│   Reduce el daño recibido.
│ ✧ *Fortaleza*
│   Utiliza la función de fortaleza.
│ ✧ *Entrenar*
│   Utiliza la función de entrenar.

╭┈➤ 〔 🛡️ 𝗔𝗗𝗠𝗜𝗡𝗜𝗦𝗧𝗥𝗔𝗖𝗜Ó𝗡 〕
│ ✧ *Promote @usuario*
│   Otorga permisos de administrador.
│ ✧ *Demote @usuario*
│   Retira permisos de administrador.
│ ✧ *Kick @usuario*
│   Expulsa a un integrante del grupo.
│ ✧ *Add número*
│   Añade un participante al grupo.
│ ✧ *Mute*
│   Silencia el chat del grupo.
│ ✧ *Unmute*
│   Permite volver a escribir en el grupo.
│ ✧ *Warn @usuario*
│   Advierte a un participante.

╭┈➤ 〔 🏝️ 𝗜𝗦𝗟𝗔 〕
│ ✧ *Isla*
│   Muestra tu isla.
│ ✧ *Adoptar*
│   Adopta un compañero.
│ ✧ *Explorar*
│   Explora nuevas zonas.
│ ✧ *Construir*
│   Construye en tu isla.
│ ✧ *Inventario*
│   Muestra los objetos que tienes.
│ ✧ *Islastats*
│   Utiliza la función de islastats.
│ ✧ *Islaranking*
│   Muestra el ranking de islas.

╭┈➤ 〔 ✦📖 𝗟𝗜𝗕𝗥𝗢 𝗣𝗥𝗢𝗛𝗜𝗕𝗜𝗗𝗢 〕
│ ✧ *Libro*
│   Abre el Libro Prohibido.
│ ✧ *Hechizo*
│   Consulta o utiliza un hechizo.
│ ✧ *Hechizo @usuario*
│   Consulta o utiliza un hechizo.
│ ✧ *Ojo*
│   Activa la función del ojo.
│ ✧ *Invocar*
│   Invoca una entidad.
│ ✧ *Maldicion @usuario*
│   Lanza una maldición.
│ ✧ *Proteccion*
│   Activa una protección.
│ ✧ *Ritual*
│   Realiza un ritual.

╭┈➤ 〔 👹 𝗕𝗢𝗦𝗦 〕
│ ✧ *Boss*
│   Muestra el jefe disponible.
│ ✧ *Bossestado*
│   Consulta el estado del jefe.

╭┈➤ 〔 🎉 𝗘𝗩𝗘𝗡𝗧𝗢𝗦 〕
│ ✧ *Evento*
│   Muestra la información de eventos.
│ ✧ *Eventos*
│   Gestiona la información y participación del evento.

╭┈➤ 〔 🌑 𝗠𝗔𝗚𝗜𝗖𝗞𝗔 𝗠Á𝗫𝗜𝗠𝗔 〕
│ ✧ *Magicka*
│   Abre el sistema Magicka.
│ ✧ *Magicka estado*
│   Abre el sistema Magicka.
│ ✧ *Magicka despertar*
│   Abre el sistema Magicka.
│ ✧ *Magicka entrenar*
│   Abre el sistema Magicka.
│ ✧ *Magicka hechizo*
│   Abre el sistema Magicka.
│ ✧ *Magicka maxima*
│   Abre el sistema Magicka.
│ ✧ *Magi*
│   Utiliza la función de magi.

╭┈➤ 〔 🟢 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗕Á𝗦𝗜𝗖𝗢𝗦 〕
│ ✧ *Vidapropia*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia ayuda*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia estado*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia activar*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia desactivar*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia demo*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia memoria*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia eventos*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia ideas*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia acciones*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia estadisticas*
│   Abre el sistema Vida Propia.

╭┈➤ 〔 🔴 𝗩𝗜𝗗𝗔 𝗣𝗥𝗢𝗣𝗜𝗔 • 𝗔𝗩𝗔𝗡𝗭𝗔𝗗𝗢𝗦 〕
│ ✧ *Vidapropia diagnostico*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia informe*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia seguridad*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia recordar <texto>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia olvidar <texto>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia personalidad <tipo>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia personalidades*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia tono <texto>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia probabilidad <0-50>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia idea <propuesta>*
│   Abre el sistema Vida Propia.
│ ✧ *Vidapropia revisar*
│   Abre el sistema Vida Propia.

╭┈➤ 〔 ⚙️ 𝗖𝗢𝗡𝗙𝗜𝗚𝗨𝗥𝗔𝗖𝗜Ó𝗡 𝗗𝗘𝗟 𝗚𝗥𝗨𝗣𝗢 〕
│ ✧ *Linkgrupo*
│   Muestra el enlace del grupo.
│ ✧ *Setnombre*
│   Cambia el nombre del grupo.
│ ✧ *Setdescripcion*
│   Cambia la descripción del grupo.
│ ✧ *Grupo*
│   Muestra información del grupo.
│ ✧ *Cerrar*
│   Cierra el grupo para participantes.
│ ✧ *Abrir*
│   Abre el grupo para participantes.

╭┈➤ 〔 🛠️ 𝗛𝗘𝗥𝗥𝗔𝗠𝗜𝗘𝗡𝗧𝗔𝗦 〕
│ ✧ *Hora*
│   Muestra la hora actual.
│ ✧ *Fecha*
│   Muestra la fecha actual.
│ ✧ *Id*
│   Muestra el identificador del chat.
│ ✧ *Random*
│   Genera un resultado aleatorio.
│ ✧ *Calculadora*
│   Realiza un cálculo matemático.
│ ✧ *Mayusculas*
│   Convierte texto a mayúsculas.
│ ✧ *Minusculas*
│   Convierte texto a minúsculas.
│ ✧ *Ping*
│   Comprueba si el bot está respondiendo.

╭┈➤ 〔 ⚙️ 𝗔𝗝𝗨𝗦𝗧𝗘𝗦 〕
│ ✧ *Configgrupo*
│   Utiliza la función de configgrupo.
│ ✧ *Estadogrupo*
│   Utiliza la función de estadogrupo.
│ ✧ *Bienvenidaestado*
│   Consulta o configura los mensajes automáticos del grupo.
│ ✧ *Despedidaestado*
│   Consulta o configura los mensajes automáticos del grupo.
│ ✧ *Antilinkestado*
│   Utiliza la función de antilinkestado.
│ ✧ *Antispamestado*
│   Consulta o cambia la protección contra spam.

╭┈➤ 〔 👑 𝗢𝗪𝗡𝗘𝗥 〕
│ ✧ *Botstatus*
│   Utiliza la función de botstatus.
│ ✧ *Broadcast*
│   Envía un anuncio a los chats permitidos.
│ ✧ *Shutdown*
│   Apaga el bot.
✧━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✧
🌸 𝗩𝗜𝗢𝗟𝗘𝗧 𝗘𝗩𝗘𝗥𝗚𝗔𝗥𝗗𝗘𝗡
✧ Sistema • Violet Evergarden
✧ Que comience una nueva aventura.
✧━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✧`;

    // GIF y menú se envían juntos en un único mensaje. No se utiliza PNG.
    try {
      if (!fs.existsSync(archivoMenu)) throw new Error("No se encontró menu.mp4");
      const videoMenu = fs.readFileSync(archivoMenu);
      if (!videoMenu.length) throw new Error("menu.mp4 está vacío");
      await sock.sendMessage(chat, {
        video: videoMenu,
        mimetype: "video/mp4",
        gifPlayback: true,
        caption: menu
      });
    } catch (error) {
      console.error("[MENU]", error);
      await sock.sendMessage(chat, { text: menu });
    }
    return true;
  }

  if (cmd === "ping") {
    const tiempoMs = Number(process.hrtime.bigint() - inicioComando) / 1e6;
    await sock.sendMessage(chat, {
      text:
        `╭━━━〔 ⚡ ${String(config.nombre || "TITANBOT").toUpperCase()} PING ⚡ 〕━━━╮\n\n` +
        `🏓 ¡PONG!\n\n` +
        `🟢 Estado: ONLINE\n` +
        `🚀 Procesamiento: ${tiempoMs.toFixed(2)} ms\n` +
        `📦 Versión: ${config.version}\n\n` +
        `✨ ¡Sistema listo para recibir comandos!\n` +
        `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
    return true;
  }

  if (cmd === "info" || cmd === "infobot") {
    await sock.sendMessage(chat, {
      text:
        `╭━━━〔 🤖 INFORMACIÓN DEL BOT 〕━━━╮\n\n` +
        `🌸 Nombre: ${config.nombre}\n` +
        `📦 Versión: ${config.version}\n` +
        `💰 Moneda: ${config.moneda}\n` +
        `🔧 Prefijo: ${config.prefijo}\n` +
        `🌐 Web: ${config.web || "No configurada"}\n` +
        `🟢 Estado: ONLINE\n\n` +
        `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    });
    return true;
  }

  if (cmd === "runtime") {
    const total = Math.floor(process.uptime());
    const dias = Math.floor(total / 86400);
    const horas = Math.floor((total % 86400) / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = total % 60;
    const duracion = `${dias}d ${horas}h ${minutos}m ${segundos}s`;
    await sock.sendMessage(chat, {
      text:
        `╭━━━〔 ⏱️ TIEMPO ACTIVO 〕━━━╮\n\n` +
        `🤖 Bot: ${config.nombre}\n` +
        `🟢 Estado: ONLINE\n` +
        `⏳ Tiempo encendido: ${duracion}\n\n` +
        `╰━━━━━━━━━━━━━━━━━━━━━━━━╯`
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
      text: `📚 AYUDA - ${config.nombre}\n\n.menu — Muestra todos los comandos.\n.ping — Muestra el tiempo de procesamiento.\n.infobot — Muestra información general del bot.\n.runtime — Muestra cuánto tiempo lleva encendido.\n.info — Muestra información del bot.\n.version — Consulta la versión.\n.owner — Muestra el contacto del creador.`
    });
    return true;
  }

  return false;
}

module.exports = inicio;
module.exports.inicio = inicio;
