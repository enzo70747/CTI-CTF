# SENTRIA CTF · Plataforma CTF para CTI

*Capture-The-Flag* enfocado en inteligencia de amenazas (ATT&CK, atribución, IOC, OSINT,
frameworks, log analysis). Stack gratuito: **Supabase** (Postgres + Auth + Realtime) y
**Vercel** (hosting estático) usando la **integración nativa Vercel ↔ Supabase**.

## Estructura del repo

```
sentria-ctf/
├── public/
│   ├── index.html                  # la app (SPA de un archivo; carga /config.js)
│   └── config.js                   # GENERADO en build (gitignored)
├── supabase/
│   └── migrations/
│       └── 20260630120000_init.sql # esquema + RLS + RPC + 9 retos semilla
├── build.js                        # genera public/config.js desde las env vars
├── package.json
├── vercel.json                     # buildCommand=node build.js · outputDirectory=public
├── .env.example                    # variables para desarrollo local
└── .gitignore
```

## Modelo de seguridad (resumen)

- El flag solo se guarda como hash `SHA-256`; la tabla `challenges` tiene RLS **sin SELECT**.
- Toda lectura/escritura pasa por funciones `SECURITY DEFINER` (`get_challenges`,
  `submit_flag`, `get_leaderboard`, `update_display_name`, `create_challenge`).
- `submit_flag` valida en el servidor, registra intentos y aplica *rate-limit* (10 fallos/min/reto).
- Al navegador solo llega la **publishable key** (`sb_publishable_…`, pública por diseño,
  con los mismos privilegios bajos que la anon key → RLS se comporta igual). La **secret key**
  (`sb_secret_…`) **nunca** se expone: `build.js` la ignora deliberadamente. Si una secret
  key se filtra, rótala en **Settings → API Keys**.

---

## Paso A · Subir a GitHub

```bash
cd sentria-ctf
git init && git add . && git commit -m "feat: SENTRIA CTF (Supabase + Vercel)"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/sentria-ctf.git
git push -u origin main
```

## Paso B · Supabase: crear proyecto y aplicar el esquema

La integración nativa inyecta credenciales pero **no corre migraciones**, así que el esquema
se aplica una vez, por cualquiera de estas vías:

**Opción 1 — SQL Editor (rápida):** en Supabase abre **SQL Editor → New query**, pega todo
`supabase/migrations/20260630120000_init.sql` y pulsa **Run**. El seed es idempotente
(solo inserta si la tabla está vacía).

**Opción 2 — Supabase CLI (recomendada para Git):**
```bash
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push
```

Luego, en **Authentication → Providers → Email**, para un CTF interno desactiva
*"Confirm email"* (registros sin verificación). Si lo dejas activo, en
**Authentication → URL Configuration** añade tu dominio `https://TU-APP.vercel.app`
a las *Redirect URLs*.

## Paso C · Vercel: importar repo + integración nativa de Supabase

1. **Add New → Project** e importa tu repo de GitHub. Vercel detecta `vercel.json`
   (build `node build.js`, output `public/`). No requiere framework ni dependencias.
2. **Project → Settings → Integrations → Browse Marketplace → Supabase → Add Integration.**
   Autoriza tu organización y enlaza el proyecto Supabase del Paso B con este proyecto Vercel.
3. La integración crea automáticamente las variables en Vercel (URL + claves).
   `build.js` toma `SUPABASE_PUBLISHABLE_KEY` (o `SUPABASE_ANON_KEY` legacy) y la URL.
   La app ya trae esos valores embebidos como respaldo, así que funciona aunque el build
   no inyecte nada.
4. **Redeploy.** En el build, `build.js` lee la URL + anon key y escribe `public/config.js`;
   la app las consume vía `window.SENTRIA_CONFIG`.

> Si cambiaste las env vars después de un deploy, vuelve a desplegar para regenerar `config.js`.

## Paso D · Hacerte administrador

Regístrate en la app. Luego en Supabase **SQL Editor**:
```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'TU_CORREO');
```
Recarga: aparece la pestaña **Admin** para publicar retos (introduces el flag en claro y el
servidor guarda solo el hash).

---

## Desarrollo local

```bash
cp .env.example .env      # rellena URL + anon key
npm run dev               # genera config.js y sirve public/ en localhost
```
(`npm run build` solo genera `public/config.js`.)

## Retos semilla (formato `SENTRIA{...}`)

ATT&CK Mapping · Atribución (Blind Eagle) · Refang de IOC · SHA-256 · TLP 2.0 ·
Modelo del Diamante · Base64/OSINT · RFC 1918 · Priorización KEV.
Para limpiarlos: `delete from public.challenges;`

## Notas

- **Free tier:** Supabase 500 MB DB + Realtime; Vercel 100 GB banda/mes. Sobra para el caso.
- La integración nativa **no** ejecuta migraciones ni seeds — por eso el Paso B es manual.
- Extensiones sugeridas: modo equipos, puntaje dinámico, ventana temporal del evento.

---
*Property of Netdata Cybersecurity · SENTRIA MDR*
