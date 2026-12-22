"use strict";
const retos = [
  "✍️ Escribe una mini historia de 3 líneas que incluya un dragón y una bicicleta.",
  "🧠 Di tres cosas que tengan algo en común en menos de 30 segundos.",
  "🎨 Inventa un nombre y un lema para un planeta imaginario.",
  "🔤 Escribe una frase de 8 palabras sin usar la letra A.",
  "🌟 Menciona una habilidad que te gustaría aprender y por qué.",
  "😂 Cuenta un chiste sano en una sola frase.",
  "🧩 Nombra cinco animales en diez segundos.",
  "🚀 Inventa un superpoder útil para ayudar a tu comunidad."
];
module.exports = async function manejar(sock, chat, comando, args = [], id, msg) {
  if (comando !== "reto") return false;
  const reto = retos[Math.floor(Math.random() * retos.length)];
  return sock.sendMessage(chat, { text: `🎯 *RETO TITANBOT*\n\n${reto}\n\n⏱️ ¡Tienes 60 segundos!` }, { quoted: msg });
};
