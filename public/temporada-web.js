// Portal público de solo lectura para TITANBOT.
// Ejecutar desde la raíz del proyecto: node temporada-web.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = Number(process.env.TEMPORADA_WEB_PORT || process.env.PORT || 3030);
const dbPath = path.join(__dirname, 'database', 'temporada.json');
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), { etag: true, maxAge: '30s' }));
app.get('/api/temporada', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (!fs.existsSync(dbPath)) return res.json({ disponible: false, mensaje: 'La temporada aún no tiene datos.' });
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    const mundos = [
      'El Despertar TITAN','La Era del Fuego','Reino Helado','Bosque Oscuro','Imperio del Mar','Tormenta TITAN',
      'Reino Perdido','Eclipse','Dimensión TITAN','Reino de los Dragones','Imperio Cristal','La Gran Era TITAN'
    ];
    const jugadores = Object.values(db.jugadores || {}).map(j => ({
      nombre: String(j.nombre || 'Jugador').slice(0, 40),
      pt: Number(j.pt) || 0,
      nivel: Number(j.nivel) || 1,
      ptHistorico: Number(j.ptHistorico) || 0,
      nivelHistorico: Number(j.nivelHistorico) || 1,
      victorias: Number(j.victoriasTemporada) || 0
    })).sort((a,b) => b.pt-a.pt).slice(0,100);
    const n = Math.max(1, Math.min(12, Number(db.temporadaActual) || 1));
    res.json({ disponible: true, ciclo: Number(db.ciclo)||1, numero: n, nombre: mundos[n-1], inicio: Number(db.inicioTemporada)||Date.now(), jugadores,
      historial: (db.historialTemporadas || []).slice(-20).reverse().map(t => ({ ciclo:t.ciclo, temporada:t.temporada, nombre:t.nombre, campeon:t.campeon?.nombre || 'Sin campeón', podio:t.podio || [] })) });
  } catch (e) { res.status(503).json({ disponible:false, mensaje:'Los datos de temporada no se pudieron leer.' }); }
});
app.get('*', (_req,res) => res.sendFile(path.join(__dirname,'public','temporada.html')));
app.listen(PORT, () => console.log(`🌌 Portal TITAN Temporadas activo en puerto ${PORT}`));
