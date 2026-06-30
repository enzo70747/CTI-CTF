#!/usr/bin/env node
/**
 * build.js — genera public/config.js en tiempo de build.
 *
 * Lee la URL y la ANON KEY que la integración nativa Vercel↔Supabase
 * inyecta como variables de entorno. NUNCA usa la service_role key:
 * solo la anon key (pública por diseño) llega al navegador.
 */
const fs = require('fs');
const path = require('path');

// --- Carga .env local (sin dependencias) para desarrollo ---
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

// La integración inyecta varios nombres; aceptamos publishable (nuevas) y anon (legacy).
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL || '';
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY || '';

// SEGURIDAD: jamás leemos SUPABASE_SECRET_KEY / SERVICE_ROLE — no debe llegar al navegador.

if (!url || !key) {
  console.warn('⚠  Faltan SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY. La app mostrará la pantalla de configuración.');
} else {
  console.log('✔ Credenciales detectadas para', url);
}

const banner = '// ARCHIVO GENERADO EN BUILD — no editar ni commitear.\n';
const body = `window.SENTRIA_CONFIG = ${JSON.stringify({ url, key }, null, 2)};\n`;
const dest = path.join(__dirname, 'public', 'config.js');
fs.writeFileSync(dest, banner + body);
console.log('✔ public/config.js generado.');
