<div align="center">

# Hiperfoco

**An invite-only independent photography community gallery.**  
Where many see places, we see stories. Formerly *Openfoto* — now connected live to Supabase (PostgreSQL, Storage, and Edge Functions) with an authenticated curator panel.

[![Live Site](https://img.shields.io/badge/Live-Hiperfoco-d97706?style=flat-square)](https://openfoto.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20Tailwind%20v4%20%2F%20JS-18181b?style=flat-square)](#)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

**[English](#english)** · **[Español](#español)**

</div>

---

<a id="english"></a>
## English

**Hiperfoco** is a curated independent photography gallery where every collection arrives by invitation and is published with full narrative, technical notes, and inspiration. No algorithms, no open upload wall, and no social noise.

### Pages

| Page | What it does |
| --- | --- |
| `index.html` | Front page showcasing published photography collections and featured visual story strips loaded live from Supabase. |
| `collections.html` | Full archive of published series with narrative, technique, inspiration, and lightbox viewer. |
| `creators.html` | Directory of independent photographers with bio, contact links, and collection chips. |
| `us.html` | Curatorial manifesto and how the invite-only flow works. |
| `invitacion.html` | Invite-only submission form (`?token=HIPERFOCO-XXXX-XXXX`). Verifies the token server-side, optimizes and uploads photos to Supabase Storage, and atomically consumes the token upon submission. |
| `panel.html` | Live curator admin panel (`/panel` or `/admin`) protected by server-side PBKDF2-SHA256 passcode verification + HMAC-SHA256 session tokens: generate/revoke invite links, approve or reject pending collections, publish/edit series directly, manage photographers, view audit logs, and rotate the admin password. |

### Architecture & Security

- **Frontend:** Static HTML + precompiled Tailwind v4 (`src/stylesTW.css`) + darkroom panel styles (`src/hiperfoco.css`) + vanilla JavaScript (`src/supabase-client.js`, `src/main.js`, `src/panel.js`). Zero build step required.
- **Database (`Supabase`):** Dedicated `hiperfoco_creators`, `hiperfoco_collections`, `hiperfoco_invites`, `hiperfoco_submissions`, and `hiperfoco_audit_logs` tables with Row-Level Security (RLS). Public clients only hold read-only `SELECT` access to published collections and active creators; private tables deny all direct public access.
- **Storage & Edge Function:** Public read-only `hiperfoco` Storage bucket; all image uploads and mutations flow through the `community-api` Edge Function with strict MIME/size checks and IP rate limiting on admin login.
- **Offline Fallback:** If offline, the public gallery falls back gracefully to `src/data.js`.

### Local Development

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

---

<a id="español"></a>
## Español

**Hiperfoco** (anteriormente *Openfoto*) es una galería comunitaria de fotografía independiente por invitación. Donde muchos ven lugares, nosotros vemos historias. Sin algoritmos ni muro de ruido: cada colección se publica con su narrativa, técnica e inspiración.

### Páginas

| Página | Qué hace |
| --- | --- |
| `index.html` | Portada con tarjetas de colecciones y franjas de historias destacadas cargadas en vivo desde Supabase. |
| `collections.html` | Archivo completo de colecciones publicadas con su narrativa, técnica, inspiración y visor de galería. |
| `creators.html` | Directorio de fotógrafos independientes con biografía, contacto y acceso a sus series. |
| `us.html` | Manifiesto editorial y explicación del proceso de publicación por invitación. |
| `invitacion.html` | Formulario por invitación (`?token=HIPERFOCO-XXXX-XXXX`). Valida el código en el servidor, optimiza y sube las fotos a Supabase Storage y consume la invitación de forma atómica al enviar. |
| `panel.html` | Panel del curador en vivo (`/panel` o `/admin`) protegido por clave verificada server-side (PBKDF2-SHA256 + sesión HMAC-SHA256): generar/revocar invitaciones, revisar y aprobar/rechazar entregas, publicar y editar colecciones, gestionar fotógrafos, consultar auditoría y cambiar la clave de administrador. |

### Arquitectura y seguridad

- **Frontend:** HTML estático + Tailwind v4 compilado (`src/stylesTW.css`) + estilos del panel (`src/hiperfoco.css`) + JavaScript vainilla (`src/supabase-client.js`, `src/main.js`, `src/panel.js`). Sin paso de build.
- **Base de datos (`Supabase`):** Tablas `hiperfoco_creators`, `hiperfoco_collections`, `hiperfoco_invites`, `hiperfoco_submissions` y `hiperfoco_audit_logs` con Row-Level Security (RLS) estricto. Solo las colecciones publicadas y creadores activos son legibles por el cliente público; el resto bloquea acceso directo.
- **Almacenamiento y Edge Function:** Bucket `hiperfoco` con lectura pública; las subidas y escrituras pasan por la Edge Function `community-api` con validación de tipo MIME, límite de 10 MB y rate limiting por IP en el login.
- **Respaldo sin conexión:** Si no hay red, la galería usa los datos de respaldo en `src/data.js`.

### Desarrollo local

```bash
python3 -m http.server 8000
# Abre http://localhost:8000
```

Hecho con ❤️ por [@Lott_Campuzano](https://github.com/Lott-Campuzano).
