const axios=require("axios");const {sendText}=require("./_util");
module.exports=async(sock,chat,comando,args)=>{
 if(comando!=="definir")return false;
 const word=args.join(" ").trim();if(!word)return sendText(sock,chat,"📖 Uso: *.definir palabra*");
 try{
  const r=await axios.get("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(word),{timeout:9000});
  const d=r.data?.[0], meanings=d?.meanings||[];
  const out=meanings.slice(0,3).map(m=>`• *${m.partOfSpeech||"Definición"}*: ${m.definitions?.[0]?.definition||"Sin definición"}`).join("\n");
  await sendText(sock,chat,`📖 *${d.word}*\n\n${out||"No encontré una definición."}\n\n🌐 Fuente: Free Dictionary API`);return true;
 }catch{await sendText(sock,chat,"📖 No encontré esa palabra. Por ahora el diccionario integrado consulta definiciones en inglés.");return true;}
};
