
const fs = require("fs");
const path = require("path");

const DATA = path.join(process.cwd(), "database", "especiales");
function read(name, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8")); }
  catch { return fallback; }
}
function write(name, value) {
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(path.join(DATA, name), JSON.stringify(value, null, 2));
}
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function mentionIds(msg) {
  const ctx = msg?.message?.extendedTextMessage?.contextInfo ||
    msg?.message?.imageMessage?.contextInfo || {};
  return (ctx.mentionedJid || []).map(x => x.replace(/:\d+@/, "@"));
}
function sender(msg) {
  return msg?.key?.participant || msg?.key?.remoteJid || "";
}
function nameFrom(jid) { return (jid || "").split("@")[0] || "Usuario"; }
async function avatar(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    const axios = require("axios");
    const r = await axios.get(url, { responseType: "arraybuffer", timeout: 10000 });
    return Buffer.from(r.data);
  } catch { return null; }
}
async function sendText(sock, chat, text, mentions = []) {
  return sock.sendMessage(chat, { text, mentions });
}
module.exports = { fs, path, DATA, read, write, pick, mentionIds, sender, nameFrom, avatar, sendText };
