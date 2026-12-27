# Hiperfoco — Documentación completa (Getting Started → Problemas y soluciones)

> Manual de autoservicio para ejecutar **Hiperfoco** en local, conectar **Vercel + Supabase** (tablas aisladas `hiperfoco_*`), publicar colecciones por invitación, depurar modales en móvil/tablet y resolver fallos sin soporte externo.

- **Sitio web (Vercel):** <https://openfoto.vercel.app/>
- **Página de ayuda interactiva:** <https://openfoto.vercel.app/ayuda.html>
- **Repositorio:** <https://github.com/Lott-Campuzano/hiperfoco>

---

## 1. Descripción y arquitectura

**Hiperfoco** (anteriormente *Openfoto*) es un archivo comunitario de fotografía independiente por invitación desplegado en **Vercel + Supabase**. Cuando Supabase no está conectado o no hay series aprobadas, muestra colecciones demo auto-retirables que desaparecen automáticamente al publicar fotografía real.

```text
Openfoto (hiperfoco)/
├── index.html          # Portada editorial y colecciones
├── collections.html    # Índice completo de series fotográficas
├── creators.html       # Creadores de la comunidad
├── us.html             # Acerca de Hiperfoco
├── invitacion.html     # Publicar colección con código de invitación
├── panel.html          # Panel de curaduría e invitaciones
├── ayuda.html          # Centro de ayuda interactivo (autoservicio)
├── src/
│   ├── stylesTW.css    # Utilidades Tailwind precompiladas
│   ├── hiperfoco.css   # Estilos propios, modales responsive y ayuda (.hf-help-*)
│   ├── data.js         # Datos demo auto-retirables
│   ├── supabase-client.js
│   ├── main.js         # Menú móvil, modales y renderizado
│   └── help.js         # Filtro progresivo de ayuda.html
└── docs/
    └── DOCUMENTACION.md# Este manual completo
```

---

## 2. Getting Started (Inicio rápido)

### Requisitos

- Navegador moderno.
- Python 3 (u otro servidor estático) para vista previa local.
- Para producción con persistencia real: cuenta **Vercel** y proyecto **Supabase**.

### Ejecutar localmente

```bash
# 1. Clonar el repositorio
git clone https://github.com/Lott-Campuzano/hiperfoco.git
cd hiperfoco

# 2. Iniciar servidor estático local
python3 -m http.server 4173
```

Abre `http://localhost:4173/index.html` y `http://localhost:4173/ayuda.html`.

---

## 3. Configuración (Vercel + Supabase)

- **Despliegue:** usa **Vercel** (no GitHub Pages).
- **Variables de entorno:** configúralas en **Vercel → Project Settings → Environment Variables** sin subir secretos al repositorio.
- **Aislamiento:** el esquema de Hiperfoco está aislado de otros proyectos del mismo Supabase.

---

## 4. Problemas comunes y soluciones (sin necesidad de soporte)

### 1. El modal de fotografía no se ajusta bien en móvil o tablet
- **Causa:** Caché del navegador conservando una versión anterior de `src/hiperfoco.css`.
- **Solución:** Haz recarga forzada (`Ctrl+Shift+R` / `Cmd+Shift+R`) o limpia caché del sitio; la versión vigente usa `position: fixed`, `inset`, scroll interno y botón de cierre accesible en `375px` y `768px`.

### 2. Siguen visibles las colecciones demo
- **Causa:** Supabase aún no está configurado o todavía no hay colecciones reales aprobadas.
- **Solución:** Conecta las variables en Vercel y aprueba la primera colección en `panel.html`; el aviso y los datos demo se retiran solos.

### 3. Mi código de invitación no funciona
- **Causa:** Código de un solo uso ya utilizado, vencido o revocado.
- **Solución:** Genera uno nuevo desde `panel.html` o solicítalo por los canales oficiales.

### 4. Error al abrir `panel.html` o al aprobar una colección
- **Causa:** Sesión expirada, usuario sin permisos de administrador RLS o variables faltantes.
- **Solución:** Cierra sesión, vuelve a iniciar con tu cuenta admin y verifica `F12 → Console` por códigos `401` o `403`.

### 5. Las fotos no cargan en local al abrir con `file://`
- **Causa:** Restricciones del navegador para rutas relativas y scripts bajo `file://`.
- **Solución:** Ejecuta `python3 -m http.server 4173` y visita `http://localhost:4173`.

### 6. Los cambios en Vercel no aplican nuevas variables
- **Causa:** Vercel solo inyecta variables nuevas en un build nuevo.
- **Solución:** Ejecuta **Redeploy** en Vercel tras editar Environment Variables.

### Checklist de autodiagnóstico (5 pasos)
1. ¿Abriste Hiperfoco vía `http://localhost:4173` o `https://openfoto.vercel.app/`?
2. ¿Hiciste recarga forzada tras actualizar `src/hiperfoco.css`?
3. ¿Confirmaste en DevTools → Console que no hay errores `401`/`403`?
4. ¿Ejecutaste **Redeploy** en Vercel si cambiaste variables de entorno?
5. ¿Comprobaste que el código de invitación no haya expirado?

---

## 5. Contacto oficial (únicos medios)

| Canal | Enlace / Dirección | Qué incluir |
| --- | --- | --- |
| **GitHub Issue** | <https://github.com/Lott-Campuzano/hiperfoco/issues/new> | Dispositivo (móvil/tablet/escritorio), página, navegador y error exacto |
| **Correo electrónico** | [lott-campuzano@proton.me](mailto:lott-campuzano@proton.me) | Asunto `[hiperfoco] ...` (nunca envíes contraseñas ni claves privadas) |

---

Hecho con <3 por [Lott Campuzano](https://lott-campuzano.vercel.app/)
