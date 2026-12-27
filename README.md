<div align="center">

# Hiperfoco

**An invite-only independent photography community gallery.**  
Where many see places, we see stories. Formerly *Openfoto* — running on **Vercel + Supabase** (PostgreSQL, Storage, Edge Functions, and zero-dependency Vercel Serverless API routes) with auto-retiring demo collections and an authenticated curator panel.

[![Live Site](https://img.shields.io/badge/Live-Hiperfoco%20(Vercel)-d97706?style=flat-square)](https://openfoto.vercel.app/)
[![Hosting](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)
[![Backend](https://img.shields.io/badge/Backend-Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

**[English](#english)** · **[Español](#español)**

</div>

---

<a id="english"></a>
## English

**Hiperfoco** is a curated independent photography gallery where every collection arrives by invitation and is published with full narrative, technical notes, and inspiration. No algorithms, no open upload wall, and no social noise.

**Live URL:** [https://openfoto.vercel.app/](https://openfoto.vercel.app/) (or `https://hiperfoco.vercel.app/` when linked in Vercel).

### Pages & Clean Routes (Vercel)

| Route | File | What it does |
| --- | --- | --- |
| `/` | `index.html` | Front page showcasing active collections, editorial story spreads, and responsive mobile/tablet lightbox viewer. |
| `/colecciones` | `collections.html` | Full archive of published series with narrative, technique, inspiration, and lightbox viewer. |
| `/creadores` | `creators.html` | Directory of independent photographers with bio, contact links, and collection chips. |
| `/nosotros` | `us.html` | Curatorial manifesto and how the invite-only flow works. |
| `/invitacion` | `invitacion.html` | Invite-only submission form (`?token=HIPERFOCO-XXXX-XXXX`). Verifies the token server-side, optimizes and uploads photos to Supabase Storage, and atomically consumes the token upon submission. |
| `/panel` · `/admin` | `panel.html` | Live curator panel (`noindex, nofollow`) protected by server-side PBKDF2-SHA256 passcode verification + HMAC-SHA256 session tokens: generate/revoke invites, approve/reject submissions, publish/edit series, manage photographers, purge demo collections, view audit logs, and rotate the admin password. |

### Architecture & Auto-Retiring Demos (Vercel + Supabase)

- **Frontend:** Static HTML + precompiled Tailwind v4 (`src/stylesTW.css`) + darkroom & responsive modal styles (`src/hiperfoco.css`) + vanilla JavaScript (`src/supabase-client.js`, `src/main.js`, `src/panel.js`). Zero build step required.
- **Vercel Serverless Layer (`api/*.js`):** Zero-dependency CommonJS Node.js functions running natively on Vercel:
  - `GET /api/catalog` — Queries the isolated `hiperfoco-api` Supabase Edge Function (`s-maxage=15, stale-while-revalidate=60`), applying auto-retiring demo slot logic: real community collections always appear first, while the 4 initial seed collections (`is_demo = true`) automatically retire 1-for-1 as real series are published (or can be purged in 1 click from `/panel`).
  - `POST /api/community` — Same-origin proxy to the isolated `hiperfoco-api` Edge Function while forwarding `x-admin-token` and real client IP (`x-forwarded-for`).
  - `GET /api/health` — Verifies Vercel serverless runtime and `hiperfoco-api` isolated schema reachability.
- **Database Isolation & Storage (`Supabase`):** Physically isolated inside dedicated PostgreSQL schema `hiperfoco` (`creators`, `collections`, `invites`, `submissions`, `audit_logs`, `admin_config`, `rate_limits`) with least-privilege role `app_hiperfoco` (`SET LOCAL ROLE app_hiperfoco`), strict RLS, and dedicated `hiperfoco` Storage bucket — zero PostgREST exposure and zero cross-access to sibling projects.
- **Graceful Fallback:** When previewed locally without Vercel functions, `src/supabase-client.js` transparently falls back to direct `hiperfoco-api` calls (and to `src/data.js` if offline).

### Deployment (Vercel + Supabase)

1. Connect `Lott-Campuzano/hiperfoco` in the **Vercel Dashboard** (Framework Preset: *Other*, no build command, Output Directory: `.`).
2. Optionally configure environment variables from `.env.example` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
3. Pushes to `main` deploy automatically.

### Local Development

```bash
# With Vercel serverless routes (/api/*)
vercel dev

# Or static preview (automatically falls back to direct Supabase)
python3 -m http.server 8000
```

---

<a id="español"></a>
### Documentation & Help

- **Full manual (Getting Started → Troubleshooting):** [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md)
- **Interactive Help page:** <https://openfoto.vercel.app/ayuda.html>
- **Contact (only official channels):**
  - Open a GitHub Issue: <https://github.com/Lott-Campuzano/hiperfoco/issues/new>
  - Email: <mailto:lott-campuzano@proton.me> (`lott-campuzano@proton.me`)

## Español

**Hiperfoco** (anteriormente *Openfoto*) es una galería comunitaria de fotografía independiente por invitación desplegada sobre **Vercel + Supabase**. Donde muchos ven lugares, nosotros vemos historias. Sin algoritmos ni muro de ruido: cada colección se publica con su narrativa, técnica e inspiración.

**Sitio en vivo:** [https://openfoto.vercel.app/](https://openfoto.vercel.app/) (o `https://hiperfoco.vercel.app/` al vincular el dominio en Vercel).

### Páginas y rutas limpias (Vercel)

| Ruta | Archivo | Qué hace |
| --- | --- | --- |
| `/` | `index.html` | Portada con tarjetas de colecciones, historias editoriales de la comunidad y visor modal responsivo para móvil y tablet. |
| `/colecciones` | `collections.html` | Archivo completo de colecciones publicadas con su narrativa, técnica, inspiración y visor de galería. |
| `/creadores` | `creators.html` | Directorio de fotógrafos independientes con biografía, contacto y acceso a sus series. |
| `/nosotros` | `us.html` | Manifiesto editorial y explicación del proceso de publicación por invitación. |
| `/invitacion` | `invitacion.html` | Formulario por invitación (`?token=HIPERFOCO-XXXX-XXXX`). Valida el código en el servidor, optimiza y sube las fotos a Supabase Storage y consume la invitación de forma atómica al enviar. |
| `/panel` · `/admin` | `panel.html` | Panel del curador en vivo (`noindex, nofollow`) protegido por clave verificada server-side (PBKDF2-SHA256 + sesión HMAC-SHA256): generar/revocar invitaciones, revisar entregas, publicar y editar colecciones, gestionar fotógrafos, retirar demos en 1 clic, consultar auditoría y cambiar la clave. |

### Arquitectura y colecciones demo auto-retirables (Vercel + Supabase)

- **Frontend:** HTML estático + Tailwind v4 compilado (`src/stylesTW.css`) + estilos del panel y modales (`src/hiperfoco.css`) + JavaScript vainilla (`src/supabase-client.js`, `src/main.js`, `src/panel.js`). Sin paso de build.
- **Capa Serverless en Vercel (`api/*.js`):** Funciones CommonJS de Node.js sin dependencias externas:
  - `GET /api/catalog` — Consulta la Edge Function aislada `hiperfoco-api` con caché en el borde (`s-maxage=15, stale-while-revalidate=60`) y retiro automático de demos: las series reales siempre van primero y desplazan una a una a las 4 colecciones demo iniciales (`is_demo = true`) hasta retirarlas por completo.
  - `POST /api/community` — Proxy de mismo origen hacia la Edge Function aislada `hiperfoco-api`, reenviando `x-admin-token` y la IP real del cliente.
  - `GET /api/health` — Verifica el estado del runtime de Vercel y la conectividad aislada con `hiperfoco-api`.
- **Aislamiento en base de datos y almacenamiento (`Supabase`):** Esquema PostgreSQL dedicado `hiperfoco` (`creators`, `collections`, `invites`, `submissions`, `audit_logs`, `admin_config`, `rate_limits`) con rol de privilegio mínimo `app_hiperfoco`, RLS estricto y bucket exclusivo `hiperfoco`.
- **Respaldo automático:** En servidores estáticos locales sin `vercel dev`, el cliente cae a `hiperfoco-api` directo y a `src/data.js` si no hay red.

### Despliegue (Vercel + Supabase)

1. Conecta `Lott-Campuzano/hiperfoco` en el **Vercel Dashboard** (Framework Preset: *Other*, sin comando de build, directorio raíz `.`).
2. Opcionalmente configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` según `.env.example`.
3. Cada push a `main` se despliega automáticamente.

### Desarrollo local

```bash
# Con endpoints serverless (/api/*)
vercel dev

# O servidor estático local (con respaldo automático a Supabase directo)
python3 -m http.server 8000
```

Hecho con &lt;3 por [Lott Campuzano](https://lott-campuzano.vercel.app/).

### Documentación y Ayuda

- **Manual completo (Getting Started → Problemas y soluciones):** [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md)
- **Página de ayuda interactiva:** <https://openfoto.vercel.app/ayuda.html>
- **Contacto (únicos medios oficiales):**
  - Abrir un Issue en GitHub: <https://github.com/Lott-Campuzano/hiperfoco/issues/new>
  - Correo electrónico: <mailto:lott-campuzano@proton.me> (`lott-campuzano@proton.me`)
