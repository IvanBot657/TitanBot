// =========================================
// ⚡ TITANBOT - TEMPORADAS TITAN 2.0
// Mantiene compatibilidad con el handler y las funciones auxiliares anteriores.
// =========================================
const fs = require('fs');
const path = require('path');
const databaseDir = path.join(__dirname, '..', 'database');
const databasePath = path.join(databaseDir, 'temporada.json');
const DURACION_TEMPORADA = 30 * 24 * 60 * 60 * 1000;
const DURACION_MISION = 24 * 60 * 60 * 1000;
const TOTAL_TEMPORADAS = 12;
const TOTAL_NIVELES = 50;
const PT_POR_NIVEL = 400;
const WEB_URL = process.env.TEMPORADA_WEB_URL || '';
const mundos = [
  {numero:1,nombre:'El Despertar TITAN',icono:'🌌',descripcion:'Un mundo antiguo despierta y el poder comienza a reunirse.'},
  {numero:2,nombre:'La Era del Fuego',icono:'🔥',descripcion:'Pruebas de valor en un reino de fuego.'},
  {numero:3,nombre:'Reino Helado',icono:'❄️',descripcion:'Una dimensión congelada que premia la constancia.'},
  {numero:4,nombre:'Bosque Oscuro',icono:'🌲',descripcion:'Secretos escondidos entre árboles ancestrales.'},
  {numero:5,nombre:'Imperio del Mar',icono:'🌊',descripcion:'Un imperio oceánico lleno de desafíos.'},
  {numero:6,nombre:'Tormenta TITAN',icono:'⚡',descripcion:'La energía de la tormenta cambia el destino.'},
  {numero:7,nombre:'Reino Perdido',icono:'🏜️',descripcion:'Ruinas y misterios de una civilización olvidada.'},
  {numero:8,nombre:'Eclipse',icono:'🌑',descripcion:'La luz y la sombra compiten por el dominio.'},
  {numero:9,nombre:'Dimensión TITAN',icono:'🌠',descripcion:'Un mundo donde los límites desaparecen.'},
  {numero:10,nombre:'Reino de los Dragones',icono:'🐉',descripcion:'Una tierra legendaria de criaturas míticas.'},
  {numero:11,nombre:'Imperio Cristal',icono:'💎',descripcion:'Un imperio brillante que exige precisión.'},
  {numero:12,nombre:'La Gran Era TITAN',icono:'👑',descripcion:'La gran final de cada ciclo TITAN.'}
];
const contratosBase = [
  {id:'duelista',nombre:'Duelista TITAN',detalle:'Gana 3 duelos',objetivo:3,tipo:'victorias',pt:180,monedas:500},
  {id:'explorador',nombre:'Explorador dimensional',detalle:'Completa 2 investigaciones',objetivo:2,tipo:'misterios',pt:140,monedas:400},
  {id:'constante',nombre:'Voluntad inquebrantable',detalle:'Consigue 500 PT de temporada',objetivo:500,tipo:'pt',pt:120,monedas:350}
];
const misterios = [
  {pregunta:'¿Qué aparece una vez en cada temporada y permanece en la historia?',respuesta:'campeon',pista:'Su nombre queda escrito en el Salón de la Fama.',pt:80},
  {pregunta:'No soy una moneda, pero puedo subir tu posición en el ranking. ¿Qué soy?',respuesta:'pt',pista:'Son las siglas de Puntos TITAN.',pt:80},
  {pregunta:'¿Qué se conserva cuando termina una temporada?',respuesta:'progreso',pista:'No es la clasificación competitiva.',pt:80}
];
function crearMisionDiaria(){return {tipo:'duelos',objetivo:2,progreso:0,recompensaPT:100,recompensaMonedas:300,completada:false,reclamada:false,inicio:Date.now()};}
function crearDatabase(){return {version:2,ciclo:1,temporadaActual:1,inicioTemporada:Date.now(),jugadores:{},historialTemporadas:[],historialCiclos:[],eventos:[]};}
function calcularNivel(pt){return Math.min(Math.floor(Math.max(0,Number(pt)||0)/PT_POR_NIVEL)+1,TOTAL_NIVELES);}
function normalizarDatabase(db){
 if(!db||typeof db!=='object'||Array.isArray(db)) throw new Error('Base de datos de temporada inválida');
 db.version=2; db.ciclo=Math.max(1,Number(db.ciclo)||1); db.temporadaActual=Math.min(TOTAL_TEMPORADAS,Math.max(1,Number(db.temporadaActual)||1));
 if(!Number.isFinite(Number(db.inicioTemporada))) db.inicioTemporada=Date.now();
 if(!db.jugadores||typeof db.jugadores!=='object'||Array.isArray(db.jugadores)) db.jugadores={};
 if(!Array.isArray(db.historialTemporadas)) db.historialTemporadas=[];
 if(!Array.isArray(db.historialCiclos)) db.historialCiclos=[];
 if(!Array.isArray(db.eventos)) db.eventos=[];
 for(const [id,j] of Object.entries(db.jugadores)){
  j.id=j.id||id; j.nombre=j.nombre||id; j.pt=Math.max(0,Number(j.pt)||0); j.nivel=calcularNivel(j.pt);
  // Migración: el progreso anterior pasa a los contadores históricos antes de separar temporadas.
  j.ptHistorico=Math.max(0,Number(j.ptHistorico)||Number(j.ptTotal)||j.pt);
  j.nivelHistorico=Math.max(1,Number(j.nivelHistorico)||Number(j.nivelTotal)||calcularNivel(j.ptHistorico));
  j.ptTotal=j.ptHistorico; j.nivelTotal=j.nivelHistorico;
  j.ptTemporada=j.pt; j.nivelTemporada=j.nivel;
  j.victoriasTemporada=Math.max(0,Number(j.victoriasTemporada)||0);
  j.victoriasHistoricas=Math.max(0,Number(j.victoriasHistoricas)||j.victoriasTemporada);
  j.misionesCompletadas=Math.max(0,Number(j.misionesCompletadas)||0); j.monedasTemporada=Math.max(0,Number(j.monedasTemporada)||0);
  if(!Array.isArray(j.recompensasPendientes)) j.recompensasPendientes=[];
  if(!Array.isArray(j.titulos)) j.titulos=[]; if(!Array.isArray(j.logros)) j.logros=[];
  if(!j.misionDiaria||typeof j.misionDiaria!=='object') j.misionDiaria=crearMisionDiaria();
  if(!j.contrato||typeof j.contrato!=='object') j.contrato=null;
  if(!j.misteriosResueltos||typeof j.misteriosResueltos!=='object') j.misteriosResueltos={};
 }
 return db;
}
function guardarDatabase(db){
 try{fs.mkdirSync(databaseDir,{recursive:true});const tmp=databasePath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(db,null,2),'utf8');fs.renameSync(tmp,databasePath);return true;}
 catch(e){console.error('❌ Error guardando temporada:',e);return false;}
}
function cargarDatabase(){
 fs.mkdirSync(databaseDir,{recursive:true});
 if(!fs.existsSync(databasePath)){const db=crearDatabase();guardarDatabase(db);return db;}
 try{const raw=fs.readFileSync(databasePath,'utf8');if(!raw.trim()) throw new Error('Archivo JSON vacío');return normalizarDatabase(JSON.parse(raw));}
 catch(e){
  console.error('❌ No se modificó temporada.json porque está dañado:',e.message);
  // No se reemplaza una base corrupta. Se conserva intacta para recuperación manual.
  throw new Error('No se pudo leer database/temporada.json. El archivo original se conservó; restaura una copia válida antes de continuar.');
 }
}
function obtenerJugador(db,id,nombre){
 if(!db.jugadores[id]) db.jugadores[id]={id,nombre,pt:0,nivel:1,ptHistorico:0,nivelHistorico:1,ptTotal:0,nivelTotal:1,victoriasTemporada:0,victoriasHistoricas:0,misionesCompletadas:0,monedasTemporada:0,recompensasPendientes:[],titulos:[],logros:[],misionDiaria:crearMisionDiaria(),contrato:null,misteriosResueltos:{}};
 const j=db.jugadores[id];j.nombre=nombre||j.nombre;return j;
}
function asegurarMision(j){if(!j.misionDiaria||Date.now()-j.misionDiaria.inicio>=DURACION_MISION)j.misionDiaria=crearMisionDiaria();return j.misionDiaria;}
function otorgarPT(j,cantidad){const n=Math.max(0,Math.floor(Number(cantidad)||0));if(!n)return j;const antes=j.nivel; j.pt+=n;j.ptHistorico+=n;j.ptTotal=j.ptHistorico;j.nivel=calcularNivel(j.pt);j.nivelTemporada=j.nivel;j.nivelHistorico=calcularNivel(j.ptHistorico);j.nivelTotal=j.nivelHistorico;
 for(let nivel=antes+1;nivel<=j.nivel;nivel++)j.recompensasPendientes.push({nivel,monedas:nivel*100,titulo:`TITAN NIVEL ${nivel}`});
 if(j.contrato?.tipo==='pt'){j.contrato.progreso=Math.min(j.contrato.objetivo,(j.contrato.progreso||0)+n);if(j.contrato.progreso>=j.contrato.objetivo)j.contrato.completado=true;}return j;}
function agregarPT(id,nombre,cantidad){const db=cargarDatabase();comprobarTemporada(db);const j=obtenerJugador(db,id,nombre);otorgarPT(j,cantidad);guardarDatabase(db);return j;}
function registrarVictoria(id,nombre,pt=50){const db=cargarDatabase();comprobarTemporada(db);const j=obtenerJugador(db,id,nombre);j.victoriasTemporada++;j.victoriasHistoricas++;if(j.contrato?.tipo==='victorias'){j.contrato.progreso++;if(j.contrato.progreso>=j.contrato.objetivo)j.contrato.completado=true;}const m=asegurarMision(j);if(!m.completada){m.progreso=Math.min(m.objetivo,m.progreso+1);if(m.progreso>=m.objetivo)m.completada=true;}otorgarPT(j,pt);guardarDatabase(db);return j;}
function registrarVictoriaDuelo(id,nombre){const db=cargarDatabase();comprobarTemporada(db);const j=obtenerJugador(db,id,nombre);const m=asegurarMision(j);if(!m.completada){m.progreso=Math.min(m.objetivo,m.progreso+1);m.completada=m.progreso>=m.objetivo;}if(j.contrato?.tipo==='victorias'){j.contrato.progreso++;j.contrato.completado=j.contrato.progreso>=j.contrato.objetivo;}guardarDatabase(db);return {jugador:j,mision:m};}
function reclamarMision(id,nombre){const db=cargarDatabase();comprobarTemporada(db);const j=obtenerJugador(db,id,nombre),m=asegurarMision(j);if(!m.completada||m.reclamada)return {ok:false,mensaje:m.reclamada?'❌ Ya reclamaste esta misión.':'❌ Primero completa la misión.'};otorgarPT(j,m.recompensaPT);j.monedasTemporada+=m.recompensaMonedas;m.reclamada=true;j.misionesCompletadas++;guardarDatabase(db);return {ok:true,jugador:j,mensaje:`🎁 Misión completada: +${m.recompensaPT} PT y +${m.recompensaMonedas} monedas.`};}
function tiempoRestante(db){const ms=Math.max(0,db.inicioTemporada+DURACION_TEMPORADA-Date.now());return `${Math.floor(ms/86400000)}d ${Math.floor(ms%86400000/3600000)}h`;}
function ranking(db){return Object.values(db.jugadores).sort((a,b)=>b.pt-a.pt||a.nombre.localeCompare(b.nombre));}
function finalizarTemporada(db){
 const numero=db.temporadaActual,actual=mundos[numero-1],lista=ranking(db),premios=[];
 const recompensas=[{monedas:5000,titulo:`CAMPEÓN TITAN - ${actual.nombre}`,objeto:'Reliquia de la dimensión'},{monedas:3000,titulo:`ÉLITE TITAN - ${actual.nombre}`,objeto:'Cofre de plata'},{monedas:1500,titulo:`PODIO TITAN - ${actual.nombre}`,objeto:'Cofre de bronce'}];
 lista.slice(0,3).forEach((j,i)=>{const premio=recompensas[i];j.titulos=j.titulos||[];if(!j.titulos.includes(premio.titulo))j.titulos.push(premio.titulo);j.premiosHistoricos=j.premiosHistoricos||[];j.premiosHistoricos.push({ciclo:db.ciclo,temporada:numero,...premio});premios.push({id:j.id,nombre:j.nombre,puesto:i+1,...premio});});
 db.historialTemporadas.push({ciclo:db.ciclo,temporada:numero,nombre:actual.nombre,campeon:lista[0]?{id:lista[0].id,nombre:lista[0].nombre,pt:lista[0].pt}:null,podio:lista.slice(0,3).map((j,i)=>({id:j.id,nombre:j.nombre,pt:j.pt,puesto:i+1})),fechaInicio:db.inicioTemporada,fechaFinal:Date.now(),premios});
 if(numero===TOTAL_TEMPORADAS){const hist=db.historialTemporadas.filter(t=>t.ciclo===db.ciclo);db.historialCiclos.push({ciclo:db.ciclo,fechaInicio:hist[0]?.fechaInicio||db.inicioTemporada,fechaFinal:Date.now(),campeones:hist.map(t=>t.campeon).filter(Boolean)});db.ciclo++;db.temporadaActual=1;}else db.temporadaActual++;
 db.inicioTemporada=Date.now();
 for(const j of Object.values(db.jugadores)){j.pt=0;j.nivel=1;j.ptTemporada=0;j.nivelTemporada=1;j.victoriasTemporada=0;j.misionesCompletadas=0;j.monedasTemporada=0;j.recompensasPendientes=[];j.misionDiaria=crearMisionDiaria();j.contrato=null;}
 db.eventos.push({tipo:'cierre',fecha:Date.now(),temporada:actual.nombre,premios});guardarDatabase(db);return {campeon:lista[0]||null,premios,temporadaAnterior:numero,temporadaNueva:db.temporadaActual,ciclo:db.ciclo};
}
function comprobarTemporada(db){let cambio=false;while(Date.now()-db.inicioTemporada>=DURACION_TEMPORADA){finalizarTemporada(db);cambio=true;}return cambio;}
function reclamarRecompensas(id,nombre){const db=cargarDatabase();comprobarTemporada(db);const j=obtenerJugador(db,id,nombre);if(!j.recompensasPendientes.length){guardarDatabase(db);return {ok:false,mensaje:'🎁 No tienes recompensas pendientes.'};}const lista=j.recompensasPendientes.splice(0),monedas=lista.reduce((s,r)=>s+(Number(r.monedas)||0),0);j.monedasTemporada+=monedas;for(const r of lista)if(r.titulo&&!j.titulos.includes(r.titulo))j.titulos.push(r.titulo);guardarDatabase(db);return {ok:true,recompensas:lista,monedas,jugador:j};}
function portalLink(seccion=''){return WEB_URL?`${WEB_URL.replace(/\/$/,'')}${seccion?'#'+seccion:''}`:'';}
function topTexto(db){const top=ranking(db).slice(0,10);return '🏆 TOP TEMPORADA TITAN\n\n'+(top.length?top.map((j,i)=>`${['🥇','🥈','🥉'][i]||`${i+1}.`} ${j.nombre} — ${j.pt} PT · Nivel ${j.nivel}`).join('\n'):'Todavía no hay participantes.');}
async function temporada(sock,chat,comando,args,id,msg){
 let db;try{db=cargarDatabase();}catch(e){await sock.sendMessage(chat,{text:`⚠️ ${e.message}`});return true;}comprobarTemporada(db);
 const nombre=msg?.pushName||msg?.name||String(id||'').split('@')[0];const j=obtenerJugador(db,id,nombre);const c=String(comando||'').toLowerCase().replace(/^\./,'').trim();const actual=mundos[db.temporadaActual-1];
 const enviar=async text=>{await sock.sendMessage(chat,{text});guardarDatabase(db);return true;};
 if(c==='temporada')return enviar(`⚡╔════════════════════╗⚡\n       TEMPORADA TITAN\n⚡╚════════════════════╝⚡\n\n${actual.icono} ${actual.nombre}\n📅 Ciclo ${db.ciclo} · Temporada ${db.temporadaActual}/12\n⏳ Restante: ${tiempoRestante(db)}\n\n👤 ${nombre}\n⭐ PT de temporada: ${j.pt}\n⚡ Nivel de temporada: ${j.nivel}/50\n🏆 Posición: #${ranking(db).findIndex(x=>x.id===id)+1}\n🌟 PT históricos: ${j.ptHistorico}\n🏅 Nivel histórico: ${j.nivelHistorico}\n⚔️ Victorias: ${j.victoriasTemporada}\n🎁 Pendientes: ${j.recompensasPendientes.length}\n\nComandos: .dimensiones · .contratos · .misterio · .destino · .reytemporada · .rankingtemporada · .ultimallamada · .ascension · .salonfama · .premiostemporada · .reclamarpremio · .historialtemporadas`);
 if(c==='dimensiones')return enviar('🌌 DIMENSIONES TITAN\n\n'+mundos.map(m=>`${m.icono} ${m.numero}. ${m.nombre}\n${m.descripcion}`).join('\n\n')+(portalLink('dimensiones')?`\n\n🌐 Ver portal: ${portalLink('dimensiones')}`:''));
 if(c==='rankingtemporada'||c==='temporadatop')return enviar(topTexto(db));
 if(c==='reytemporada'){const rey=ranking(db)[0];return enviar(rey?`👑 REY DE LA TEMPORADA\n\n${rey.nombre}\n⭐ ${rey.pt} PT\n⚡ Nivel ${rey.nivel}\n🌌 ${actual.nombre}`:'Aún no hay rey.');}
 if(c==='contratos'){const activo=j.contrato?`\n\n📌 ACTIVO: ${j.contrato.nombre}\nProgreso: ${j.contrato.progreso}/${j.contrato.objetivo}\n${j.contrato.completado?'✅ COMPLETADO — usa .contrato reclamar':'En curso'}`:'';return enviar('🎯 CONTRATOS TITAN\n\n'+contratosBase.map((x,i)=>`${i+1}. ${x.nombre}\n${x.detalle}\nRecompensa: ${x.pt} PT + ${x.monedas} monedas`).join('\n\n')+activo+'\n\nUsa .contrato aceptar <1-3>');}
 if(c==='contrato'){const sub=String(args?.[0]||'').toLowerCase();if(sub==='reclamar'){if(!j.contrato?.completado)return enviar('❌ No tienes un contrato completado.');j.monedasTemporada+=j.contrato.monedas;otorgarPT(j,j.contrato.pt);j.contrato=null;return enviar('🎉 Contrato reclamado. Tus recompensas quedaron registradas.');}if(sub==='aceptar'){const n=Number(args?.[1])-1,base=contratosBase[n];if(!base)return enviar('Indica .contrato aceptar 1, 2 o 3.');if(j.contrato)return enviar('Ya tienes un contrato activo. Complétalo o reclama su recompensa primero.');j.contrato={...base,progreso:0,completado:false,fecha:Date.now()};return enviar(`✅ Contrato aceptado: ${base.nombre}\n${base.detalle}\nUsa .contratos para consultar el progreso.`);}return enviar('Usa .contrato aceptar <1-3> o .contrato reclamar.');}
 if(c==='misterio'){const n=Number(args?.[0]||1)-1;if(args?.[0]&&args[0].toLowerCase()==='responder'){const respuesta=args.slice(1).join(' ').toLowerCase().trim();const activo=j.misterioActivo;if(!activo)return enviar('No tienes un misterio activo. Usa .misterio.');if(respuesta===activo.respuesta){if(!j.misteriosResueltos[activo.id]){j.misteriosResueltos[activo.id]=true;otorgarPT(j,activo.pt);if(j.contrato?.tipo==='misterios'){j.contrato.progreso++;j.contrato.completado=j.contrato.progreso>=j.contrato.objetivo;}}j.misterioActivo=null;return enviar(`🔓 ¡MISTERIO RESUELTO!\n⭐ +${activo.pt} PT históricos y de temporada.`);}return enviar('❌ Esa respuesta no es correcta. Pista: '+activo.pista);}const m=misterios[((db.temporadaActual-1)+Math.max(0,n))%misterios.length];j.misterioActivo={...m,id:`${db.ciclo}-${db.temporadaActual}-${((db.temporadaActual-1)+Math.max(0,n))%misterios.length}`};return enviar(`🕵️ MISTERIO TITAN\n\n${m.pregunta}\n\n💡 Pista: ${m.pista}\n\nResponde: .misterio responder <respuesta>`);}
 if(c==='destino'){const eventos=[['🌠 Lluvia de estrellas','Has encontrado energía antigua. +60 PT.'],['⚡ Sobrecarga TITAN','La dimensión te impulsa. +90 PT.'],['🧭 Ruta secreta','Tu exploración deja una marca. +40 PT.'],['🛡️ Bendición del guardián','Tu próxima misión queda registrada en la historia.']];const ev=eventos[Math.floor(Math.random()*eventos.length)];if(ev[0].includes('estrellas'))otorgarPT(j,60);if(ev[0].includes('Sobrecarga'))otorgarPT(j,90);if(ev[0].includes('Ruta'))otorgarPT(j,40);db.eventos.push({tipo:'destino',jugador:id,nombre,evento:ev[0],fecha:Date.now()});return enviar(`🎲 DESTINO TITAN\n\n${ev[0]}\n${ev[1]}`);}
 if(c==='ultimallamada'){const restantes=Math.max(0,Math.ceil((db.inicioTemporada+DURACION_TEMPORADA-Date.now())/86400000));return enviar(`🔥 ÚLTIMA LLAMADA\n\nQuedan ${restantes} días para cerrar ${actual.nombre}.\n\n🎯 Desafío final: consigue 300 PT adicionales antes del cierre.\n🏆 Los tres primeros lugares reciben premios de podio.\n⭐ Tu progreso actual: ${j.pt} PT.`);}
 if(c==='ascension')return enviar(`🌠 ASCENSIÓN TITAN\n\n⭐ PT históricos: ${j.ptHistorico}\n🏅 Nivel histórico: ${j.nivelHistorico}/50\n⚔️ Victorias históricas: ${j.victoriasHistoricas}\n🏆 Temporadas registradas: ${db.historialTemporadas.filter(t=>t.podio?.some(p=>p.id===id)).length}\n🎖️ Títulos permanentes: ${j.titulos.length}\n\nTu progreso histórico no se reinicia al cambiar de temporada.`);
 if(c==='salonfama'){const rows=db.historialTemporadas.slice(-20).reverse();return enviar('🏛️ SALÓN DE LA FAMA TITAN\n\n'+(rows.length?rows.map(t=>`👑 Ciclo ${t.ciclo} · Temporada ${t.temporada}\n${t.nombre}\n🏆 ${t.campeon?.nombre||'Sin campeón'} (${t.campeon?.pt||0} PT)`).join('\n\n'):'Todavía no hay campeones históricos.')) ;}
 if(c==='premiostemporada'){const h=db.historialTemporadas.at(-1);return enviar(`🎁 PREMIOS DE TEMPORADA\n\n🥇 1.º lugar: 5.000 monedas, título exclusivo y Reliquia.\n🥈 2.º lugar: 3.000 monedas, título de élite y Cofre de plata.\n🥉 3.º lugar: 1.500 monedas, título de podio y Cofre de bronce.\n\nTambién hay recompensas por niveles, contratos y misterios.\n${h?'Último podio: '+(h.podio||[]).map(x=>`${x.puesto}. ${x.nombre}`).join(' · '):''}`);}
 if(c==='reclamarpremio'){const r=reclamarRecompensas(id,nombre);if(!r.ok)return enviar(r.mensaje);return enviar(`🎁 RECOMPENSAS RECLAMADAS\n\n📦 ${r.recompensas.length} recompensas\n💰 ${r.monedas} monedas registradas\n🏅 Títulos añadidos a tu historial.`);}
 if(c==='temporadarecompensas'){return enviar('🎁 RECOMPENSAS POR NIVEL\n\n'+Array.from({length:TOTAL_NIVELES},(_,i)=>`Nivel ${i+1}: ${((i+1)*100).toLocaleString('es-CO')} monedas · TITAN NIVEL ${i+1}`).join('\n'));}
 if(c==='temporadareclamar'){const r=reclamarMision(id,nombre);return enviar(r.mensaje);}
 if(c==='historialtemporadas'){const rows=db.historialTemporadas.slice(-15).reverse();return enviar('📚 HISTORIAL DE TEMPORADAS\n\n'+(rows.length?rows.map(t=>`Ciclo ${t.ciclo} · Temporada ${t.temporada}: ${t.nombre}\n👑 ${t.campeon?.nombre||'Sin campeón'}`).join('\n\n'):'No hay temporadas finalizadas.')) ;}
 if(c==='temporadamision'){const m=asegurarMision(j);return enviar(`🎯 MISIÓN DIARIA\n\n⚔️ Gana 2 duelos\n📊 ${m.progreso}/${m.objetivo}\n🎁 ${m.recompensaPT} PT + ${m.recompensaMonedas} monedas\n${m.completada&&!m.reclamada?'✅ Completa: .temporadareclamar':m.reclamada?'Ya reclamada.':'Sigue participando.'}`);}
 guardarDatabase(db);return false;
}
module.exports=temporada;
module.exports.agregarPT=agregarPT;
module.exports.registrarVictoria=registrarVictoria;
module.exports.registrarVictoriaDuelo=registrarVictoriaDuelo;
module.exports.reclamarMision=reclamarMision;
module.exports.cargarDatabase=cargarDatabase;
module.exports.guardarDatabase=guardarDatabase;
module.exports.comprobarTemporada=comprobarTemporada;
module.exports.finalizarTemporada=finalizarTemporada;
module.exports.mundos=mundos;
