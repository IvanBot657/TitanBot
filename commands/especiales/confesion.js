const {read,write,sender,sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,msgId,msg)=>{
 if(comando!=="confesion") return false;
 const text=args.join(" ").trim();
 if(!text)return sendText(sock,chat,"🤫 Escribe tu confesión: *.confesion lo que quieras contar*");
 const db=read("confesiones.json",[]);
 db.push({chat,text:text.slice(0,1200),fecha:Date.now()});write("confesiones.json",db.slice(-500));
 await sendText(sock,chat,`🤫 *CONFESIÓN ANÓNIMA*\n\n“${text.slice(0,1200)}”\n\n— Enviada mediante TITANBOT`);
 return true;
};
