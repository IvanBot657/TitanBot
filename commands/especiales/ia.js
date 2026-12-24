const {sendText}=require("./_util");
module.exports=async(sock,chat,comando,args)=>{
 if(comando!=="ia")return false;
 const prompt=args.join(" ").trim();if(!prompt)return sendText(sock,chat,"🤖 Escribe tu pregunta: *.ia explícame la fotosíntesis*");
 const key=process.env.GROQ_API_KEY;
 if(!key)return sendText(sock,chat,"🤖 El asistente está creado, pero falta configurar GROQ_API_KEY en las variables de entorno para activarlo.");
 try{
  const Groq=require("groq-sdk");const groq=new Groq({apiKey:key});
  const res=await groq.chat.completions.create({model:"llama-3.3-70b-versatile",messages:[{role:"system",content:"Eres TITANBOT IA. Responde en español, claro y útil. Mantén contenido apropiado para adolescentes. No facilites actividades peligrosas, ilegales ni contenido sexual explícito."},{role:"user",content:prompt}],temperature:0.6,max_tokens:900});
  await sendText(sock,chat,`🤖 *TITANBOT IA*\n\n${res.choices?.[0]?.message?.content||"No pude generar una respuesta."}`);return true;
 }catch(e){console.error("Error .ia:",e.message);await sendText(sock,chat,"⚠️ No pude consultar la IA ahora. Revisa la clave GROQ_API_KEY y vuelve a intentarlo.");return true;}
};
