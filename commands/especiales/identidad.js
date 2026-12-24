const {mentionIds,sender,nameFrom,avatar,sendText}=require("./_util");
const sharp=require("sharp");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="identidad")return false;
 const u=mentionIds(msg)[0]||sender(msg), pic=await avatar(sock,u);
 const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const svg=`<svg width="900" height="540"><rect width="900" height="540" rx="35" fill="#14213d"/><rect x="20" y="20" width="860" height="500" rx="28" fill="none" stroke="#fca311" stroke-width="8"/><text x="450" y="90" text-anchor="middle" fill="#fca311" font-size="48" font-weight="bold">TITANBOT • IDENTIDAD</text><text x="390" y="250" fill="white" font-size="40">TITULAR</text><text x="390" y="320" fill="white" font-size="48" font-weight="bold">${esc(nameFrom(u))}</text><text x="390" y="410" fill="#fca311" font-size="30">ID: TB-${u.replace(/\D/g,"").slice(-8)}</text><text x="450" y="485" text-anchor="middle" fill="white" font-size="24">TARJETA FICTICIA • NO OFICIAL</text></svg>`;
 const layers=[{input:Buffer.from(svg)}];
 if(pic)layers.push({input:await sharp(pic).resize(230,230).png().toBuffer(),left:90,top:170});
 const out=await sharp({create:{width:900,height:540,channels:4,background:"#14213d"}}).composite(layers).png().toBuffer();
 await sock.sendMessage(chat,{image:out,caption:`🪪 Identidad de @${nameFrom(u)}`,mentions:[u]});return true;
};
