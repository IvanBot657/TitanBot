const {sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="adivinafoto")return false;
 const quoted=msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
 const has=!!(msg?.message?.imageMessage||quoted?.imageMessage);
 if(!has)return sendText(sock,chat,"🕵️ Responde a una foto con *.adivinafoto* para iniciar el reto. El grupo debe adivinar qué aparece.");
 const answer=args.join(" ").trim();
 if(answer)return sendText(sock,chat,`🕵️ *PISTA DEL RETO*\n\n${answer}\n\n¡Que comiencen las apuestas de ideas!`);
 return sendText(sock,chat,"🕵️ *RETO ADIVINA LA FOTO*\n\n📸 ¡Hay una imagen para descubrir!\nEscribe tu respuesta en el grupo. Quien inició el reto puede dar pistas con *.adivinafoto pista texto*.");
};
