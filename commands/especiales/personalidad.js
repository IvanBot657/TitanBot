const {pick,mentionIds,sender,nameFrom,sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="personalidad") return false;
 const u=mentionIds(msg)[0]||sender(msg);
 const p=pick(["El estratega 🧠: siempre tiene un plan.","El alma del grupo 🎉: convierte cualquier chat en fiesta.","El misterioso 🌙: habla poco, observa todo.","El protector 🛡️: siempre ayuda a los demás.","El creativo 🎨: tiene ideas inesperadas.","El aventurero 🚀: nunca le teme a probar algo nuevo."]);
 await sendText(sock,chat,`🎭 *ANÁLISIS DE PERSONALIDAD*\n\n👤 @${nameFrom(u)}\n\n✨ ${p}\n\n📌 Resultado recreativo, no es un diagnóstico.`,[u]); return true;
};
