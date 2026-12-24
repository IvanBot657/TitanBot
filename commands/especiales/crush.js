const {pick,mentionIds,sender,nameFrom,sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="crush") return false;
 let target=mentionIds(msg)[0]||sender(msg);
 let people=[];
 if(chat.endsWith("@g.us")) people=(await sock.groupMetadata(chat)).participants.map(p=>p.id).filter(x=>x!==target);
 else people=[sender(msg)];
 const crush=pick(people.length?people:[target]);
 return sendText(sock,chat,`💘 *RADAR DE CRUSH*\n\n👤 Persona analizada: @${nameFrom(target)}\n💞 Posible crush: @${nameFrom(crush)}\n\n🔎 Resultado solo por diversión; no revela sentimientos reales.`,[target,crush]).then(()=>true);
};
