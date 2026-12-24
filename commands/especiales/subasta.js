const {read,write,sender,sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="subasta")return false;
 const db=read("subastas.json",{}), action=args[0]?.toLowerCase(), key=chat;
 let s=db[key];
 if(action==="crear"){
   const precio=Number(args[1]);const item=args.slice(2).join(" ");
   if(!Number.isFinite(precio)||precio<1||!item)return sendText(sock,chat,"Uso: *.subasta crear 100 nombre_del_articulo*");
   db[key]={item,precio,oferta:precio,creador:sender(msg),lider:null,activa:true};write("subastas.json",db);
   return sendText(sock,chat,`🔨 *SUBASTA ABIERTA*\n\n📦 ${item}\n💰 Oferta inicial: ${precio}\nUsa *.subasta ofertar cantidad*`);
 }
 if(action==="ver"){if(!s)return sendText(sock,chat,"No hay subasta.");return sendText(sock,chat,`🔨 *SUBASTA*\n📦 ${s.item}\n💰 Oferta actual: ${s.oferta}\n👤 Mejor postor: ${s.lider?"@"+s.lider.split("@")[0]:"Sin ofertas"}\nEstado: ${s.activa?"Abierta":"Cerrada"}`,s.lider?[s.lider]:[]);}
 if(action==="ofertar"){
   const n=Number(args[1]);if(!s?.activa)return sendText(sock,chat,"No hay subasta abierta.");if(!Number.isFinite(n)||n<=s.oferta)return sendText(sock,chat,`La oferta debe superar ${s.oferta}.`);
   s.oferta=n;s.lider=sender(msg);write("subastas.json",db);return sendText(sock,chat,`💸 Nueva oferta: *${n}*\nPostor: @${s.lider.split("@")[0]}`,[s.lider]);
 }
 if(action==="cerrar"){if(!s?.activa)return sendText(sock,chat,"No hay subasta abierta.");if(s.creador!==sender(msg))return sendText(sock,chat,"Solo quien creó la subasta puede cerrarla.");s.activa=false;write("subastas.json",db);return sendText(sock,chat,`🔔 *SUBASTA CERRADA*\nGanador: ${s.lider?"@"+s.lider.split("@")[0]:"Sin ofertas"}\nOferta: ${s.oferta}`,s.lider?[s.lider]:[]);}
 return sendText(sock,chat,"🔨 *.subasta crear precio artículo* · *.subasta ver* · *.subasta ofertar cantidad* · *.subasta cerrar*");
};
