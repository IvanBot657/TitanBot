const {sendText,pick}=require("./_util");
module.exports=async(sock,chat,comando,args)=>{
 if(comando!=="moneda")return false;
 const side=pick(["Cara 🪙","Cruz 🪙"]);
 await sendText(sock,chat,`🪙 *LANZAMIENTO DE MONEDA*\n\nLa moneda giró...\n\n✨ *${side}*\n\nTITANBOT ha hablado.`);return true;
};
