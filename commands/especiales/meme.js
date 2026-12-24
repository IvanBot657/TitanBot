const { sendText, pick } = require("./_util");
const sharp=require("sharp");
module.exports=async(sock,chat,comando,args)=>{
 if(comando!=="meme") return false;
 const top=(args.join(" ")||"Cuando el bot por fin funciona").slice(0,90);
 const bottom=pick(["Y aparece otro error 😭","Pero nadie sabe por qué 😂","Misión cumplida... creo 🗿","El grupo no estaba preparado 💀"]);
 const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const svg=`<svg width="900" height="700"><rect width="100%" height="100%" fill="#222"/><rect x="25" y="25" width="850" height="650" rx="24" fill="#f5f5f5"/><text x="450" y="110" text-anchor="middle" font-size="46" font-weight="bold" fill="#111">${esc(top)}</text><text x="450" y="390" text-anchor="middle" font-size="130">😂</text><text x="450" y="600" text-anchor="middle" font-size="44" font-weight="bold" fill="#111">${esc(bottom)}</text></svg>`;
 await sock.sendMessage(chat,{image:await sharp(Buffer.from(svg)).png().toBuffer(),caption:"😂 *Meme creado por TITANBOT*"});
 return true;
};
