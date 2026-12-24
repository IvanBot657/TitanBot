const { pick, mentionIds, sender, nameFrom, avatar, sendText } = require("./_util");
const sharp = require("sharp");
module.exports = async (sock, chat, comando, args, id, msg) => {
 if (comando !== "ship") return false;
 let users = mentionIds(msg);
 if (users.length < 2) {
   if (users.length === 1 && chat.endsWith("@g.us")) users.push(pick((await sock.groupMetadata(chat)).participants.map(p=>p.id).filter(x=>x!==users[0] && x!==sender(msg))));
   else if (users.length === 1) users.push(sender(msg));
   else if (chat.endsWith("@g.us")) {
     const p=(await sock.groupMetadata(chat)).participants.map(x=>x.id).filter(x=>x!==sender(msg));
     users=[sender(msg), pick(p)];
   } else users=[sender(msg), sender(msg)];
 }
 users=users.slice(0,2);
 if (!users[0] || !users[1]) return sendText(sock,chat,"💞 No pude encontrar dos participantes para el ship.");
 const pct=Math.floor(Math.random()*51)+50;
 const a=await avatar(sock,users[0]), b=await avatar(sock,users[1]);
 const label=`${nameFrom(users[0])} ❤ ${nameFrom(users[1])}`;
 try {
   const W=900,H=520;
   const bg=Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g"><stop stop-color="#ff7eb3"/><stop offset="1" stop-color="#8e7dff"/></linearGradient></defs><rect width="100%" height="100%" rx="36" fill="url(#g)"/><text x="450" y="70" font-size="48" text-anchor="middle" fill="white" font-weight="bold">💞 TITAN SHIP 💞</text><text x="450" y="435" font-size="36" text-anchor="middle" fill="white">${label.replace(/[<>&"]/g,"")}</text><text x="450" y="490" font-size="40" text-anchor="middle" fill="white" font-weight="bold">${pct}% COMPATIBILIDAD</text><text x="450" y="270" font-size="100" text-anchor="middle">❤</text></svg>`);
   const circle=async buf=>buf?await sharp(buf).resize(250,250).png().toBuffer():Buffer.from(`<svg width="250" height="250"><circle cx="125" cy="125" r="120" fill="#fff"/><text x="125" y="155" text-anchor="middle" font-size="90">👤</text></svg>`);
   const img=await sharp(bg).composite([{input:await circle(a),left:105,top:130},{input:await circle(b),left:545,top:130}]).png().toBuffer();
   await sock.sendMessage(chat,{image:img,caption:`💘 *Resultado del ship*\n\n👥 @${nameFrom(users[0])} + @${nameFrom(users[1])}\n💗 Compatibilidad: *${pct}%*\n\n${pct>85?"¡Pareja de novela!":pct>65?"Hay química por aquí.":"La amistad también cuenta."}`,mentions:users});
 } catch { await sendText(sock,chat,`💘 *TITAN SHIP*\n\n@${nameFrom(users[0])} + @${nameFrom(users[1])}\nCompatibilidad: *${pct}%*`,users); }
 return true;
};
