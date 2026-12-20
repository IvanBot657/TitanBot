// BLOQUE PARA AÑADIR A TU settings.js ACTUAL.
// No reemplaces todo tu settings.js: conserva owner, mensajes y demás configuraciones.
// Define EVOGB_URL y EVOGB_KEY en las variables privadas del hosting.

global.api = global.api || {};
global.api.url2 = process.env.EVOGB_URL || 'https://api.evogb.org';
global.api.key2 = process.env.EVOGB_KEY || '';

// Si tu settings.js ya define global.msgglobal, no necesitas repetirlo.
