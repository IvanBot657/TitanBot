const {pick,mentionIds,sender,nameFrom,sendText}=require("./_util");
module.exports=async(sock,chat,comando,args,id,msg)=>{
 if(comando!=="iq") return false;
 const u=mentionIds(msg)[0]||sender(msg), n=Math.floor(Math.random()*121)+70;
 await sendText(sock,chat,`🧠 *MEDIDOR IQ TITAN*\n\n👤 @${nameFrom(u)}\n📊 Resultado ficticio: *${n} IQ*\n💬 ${pick(["Genio para los memes 😂","Cerebro en modo turbo ⚡","Hoy las neuronas están de vacaciones 🏖️","Nivel estratega 🧩"])}\n\n⚠️ Es un juego aleatorio, no una prueba de inteligencia.`,[u]); return true;
};
