/* ==========================================================================
   Hiperfoco — UI compartida
   --------------------------------------------------------------------------
   Navegación móvil, visor modal responsivo para móvil/tablet/escritorio,
   tarjetas táctiles, historias editoriales y carga desde Vercel + Supabase.
   ========================================================================== */

function esc(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeUrl(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  if (s.startsWith("./") || s.startsWith("src/")) return s;
  try {
    const u = new URL(s, window.location.href);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

function slug(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/* ---------- Navegación móvil ---------- */

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      menu.classList.toggle("hidden");
      const abierto = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!abierto));
    });
  }
});

/* ---------- Modales responsivos con gestión de foco ---------- */

let ultimoElementoFoco = null;

function obtenerElementosEnfocables(contenedor) {
  return Array.from(
    contenedor.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

function abrirModalHTML(html) {
  const overlay = document.getElementById("hiperfoco-modal");
  const sheet = document.getElementById("hiperfoco-modal-contenido");
  if (!overlay || !sheet) return;

  if (overlay.hidden && document.activeElement instanceof HTMLElement) {
    ultimoElementoFoco = document.activeElement;
  }

  sheet.innerHTML = html;
  overlay.hidden = false;
  document.documentElement.classList.add("hf-modal-open");
  document.body.classList.add("hf-modal-open");

  const body = sheet.querySelector(".hf-modal-body");
  if (body) body.scrollTop = 0;

  const closeBtn = sheet.querySelector(".hf-modal-close");
  if (closeBtn instanceof HTMLElement) {
    closeBtn.focus({ preventScroll: true });
  } else {
    sheet.setAttribute("tabindex", "-1");
    sheet.focus({ preventScroll: true });
  }
}

function cerrarModal() {
  const overlay = document.getElementById("hiperfoco-modal");
  if (!overlay || overlay.hidden) return;

  overlay.hidden = true;
  document.documentElement.classList.remove("hf-modal-open");
  document.body.classList.remove("hf-modal-open");

  if (ultimoElementoFoco && ultimoElementoFoco.isConnected) {
    ultimoElementoFoco.focus({ preventScroll: true });
  }
  ultimoElementoFoco = null;
}

document.addEventListener("keydown", (e) => {
  const overlay = document.getElementById("hiperfoco-modal");
  if (!overlay || overlay.hidden) return;

  if (e.key === "Escape") {
    e.preventDefault();
    cerrarModal();
    return;
  }

  if (e.key === "Tab") {
    const focusables = obtenerElementosEnfocables(overlay);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

document.addEventListener("click", (e) => {
  const overlay = document.getElementById("hiperfoco-modal");
  if (overlay && !overlay.hidden && e.target === overlay) cerrarModal();
});

/* ---------- Índice de colecciones ---------- */

let INDICE_COLECCIONES = {};

function registrarColecciones(fotografos) {
  INDICE_COLECCIONES = {};
  (fotografos || []).forEach((autor) => {
    (autor.colecciones || []).forEach((col) => {
      INDICE_COLECCIONES[col.id] = { coleccion: col, autor };
    });
  });
}

function abrirColeccion(id) {
  const registro = INDICE_COLECCIONES[id];
  if (!registro) return;
  const { coleccion: col, autor } = registro;

  const fotos = (col.fotos && col.fotos.length ? col.fotos : [col.portada]).filter(Boolean);
  const esUnica = fotos.length <= 1;
  const galeria = fotos
    .map((src, i) => `
      <a href="${esc(safeUrl(src))}" target="_blank" rel="noopener noreferrer"
         class="hf-modal-photo" aria-label="Abrir imagen ${i + 1} de ${esc(col.titulo)} en tamaño completo">
        <img alt="${esc(col.titulo)} — imagen ${i + 1}" loading="lazy" decoding="async" src="${esc(safeUrl(src))}">
      </a>`)
    .join("");

  const webUrl = safeUrl(autor.web);
  const contactItems = [
    autor.email ? `<p class="jm-regular-mini text-zinc-300"><strong class="text-zinc-50">Email:</strong> ${esc(autor.email)}</p>` : "",
    webUrl ? `<p class="jm-regular-mini text-zinc-300"><strong class="text-zinc-50">Sitio web:</strong> <a class="text-amber-500 underline hover:text-amber-600" href="${esc(webUrl)}" target="_blank" rel="noopener noreferrer">${esc(webUrl.replace(/^https?:\/\//, ""))}</a></p>` : "",
    autor.instagram ? `<p class="jm-regular-mini text-zinc-300"><strong class="text-zinc-50">Instagram:</strong> <a class="text-amber-500 underline hover:text-amber-600" href="https://instagram.com/${esc(autor.instagram)}" target="_blank" rel="noopener noreferrer">@${esc(autor.instagram)}</a></p>` : ""
  ].filter(Boolean);

  const contactoBloque = contactItems.length
    ? `<hr class="hf-modal-divider">
       <div class="hf-modal-section">
         <h3 class="text-zinc-50 text-lg ns-bold">Contacto del autor</h3>
         ${contactItems.join("")}
       </div>`
    : "";

  const demoTag = col.isDemo ? `<span class="hf-badge hf-demo-badge">DEMO</span>` : "";

  abrirModalHTML(`
    <div class="hf-modal-head">
      <div class="hf-modal-title-group">
        <div class="hf-modal-title-row">
          <h2 class="hf-modal-title" id="hf-modal-title">${esc(col.titulo)}</h2>
          ${demoTag}
        </div>
        <p class="hf-modal-sub">${esc(autor.nombre)}${autor.alias ? ` (${esc(autor.alias)})` : ""}${col.anio ? ` · ${esc(col.anio)}` : ""}</p>
      </div>
      <button class="hf-modal-close" type="button" onclick="cerrarModal()" aria-label="Cerrar visor">&times;</button>
    </div>
    <div class="hf-modal-body">
      <div class="hf-modal-section">
        <p class="ns-light text-zinc-300 leading-relaxed">${esc(col.narrativa)}</p>
        ${col.tecnica ? `<p class="jm-regular-mini text-zinc-300"><strong class="text-zinc-50">Técnica:</strong> ${esc(col.tecnica)}</p>` : ""}
        ${col.inspiracion ? `<p class="jm-regular-mini text-zinc-300"><strong class="text-zinc-50">Inspiración:</strong> ${esc(col.inspiracion)}</p>` : ""}
      </div>
      ${contactoBloque}
      <hr class="hf-modal-divider">
      <div class="hf-modal-gallery${esUnica ? " hf-modal-gallery--single" : ""}">${galeria}</div>
    </div>`);
}

/* ---------- Componentes ---------- */

function tarjetaColeccion(col, autor) {
  const demoPill = col.isDemo
    ? `<div class="hf-card-top"><span class="hf-demo-pill">DEMO</span></div>`
    : "";
  const extracto = col.inspiracion || col.narrativa || "";

  return `
    <button class="hf-card" type="button" onclick="abrirColeccion('${esc(col.id)}')" aria-label="Ver colección ${esc(col.titulo)} de ${esc(autor.nombre)}">
      <div class="hf-card-media">
        <img class="hf-card-img" loading="lazy" decoding="async"
             src="${esc(safeUrl(col.portada))}" alt="Colección ${esc(col.titulo)} de ${esc(autor.nombre)}">
        ${demoPill}
        <div class="hf-card-scrim">
          <h2 class="hf-card-title">${esc(col.titulo)}</h2>
          <p class="hf-card-author">${esc(autor.nombre)}${col.anio ? ` · ${esc(col.anio)}` : ""}</p>
          ${extracto ? `<p class="hf-card-excerpt">${esc(extracto)}</p>` : ""}
        </div>
      </div>
    </button>`;
}

function tarjetaHistoriaEditorial(col, autor, indice = 0) {
  const invertida = indice % 2 === 1 ? " hf-story-card--rev" : "";
  const demoTag = col.isDemo ? `<span class="hf-badge hf-demo-badge">DEMO</span>` : "";

  return `
    <article class="hf-story-card${invertida}">
      <figure class="hf-story-media">
        <button class="hf-story-media-btn" type="button" onclick="abrirColeccion('${esc(col.id)}')" aria-label="Abrir colección ${esc(col.titulo)}">
          <img alt="${esc(col.titulo)} — fotografía de ${esc(autor.nombre)}" loading="lazy" decoding="async" src="${esc(safeUrl(col.portada))}">
        </button>
      </figure>
      <div class="hf-story-content">
        <div class="hf-story-eyebrow">
          <span>${esc(autor.nombre)}${col.anio ? ` · ${esc(col.anio)}` : ""}</span>
          ${demoTag}
        </div>
        <h3 class="hf-story-title">${esc(col.titulo)}</h3>
        <p class="hf-story-narrative">${esc(col.narrativa)}</p>
        ${col.tecnica ? `<p class="hf-story-tech">${esc(col.tecnica)}</p>` : ""}
        <button class="hf-btn" type="button" onclick="abrirColeccion('${esc(col.id)}')">Abrir colección</button>
      </div>
    </article>`;
}

function tarjetaCreador(autor) {
  const iniciales = autor.nombre.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const chips = (autor.colecciones || []).map((col) => `
    <button class="rounded-full border border-zinc-600 bg-zinc-800 px-3 py-1 jm-regular-mini text-zinc-300 hover:text-amber-500 hover:border-amber-600 transition cursor-pointer"
            type="button" onclick="abrirColeccion('${esc(col.id)}')">${esc(col.titulo)}</button>`).join("");
  const webUrl = safeUrl(autor.web);
  const demoTag = autor.isDemo ? `<span class="hf-badge hf-demo-badge">DEMO</span>` : "";

  return `
    <article class="rounded-lg bg-zinc-800 p-6 shadow-lg shadow-zinc-950/50 flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-full bg-zinc-900 border border-amber-600/50 text-amber-500 flex items-center justify-center ns-bold text-xl shrink-0" aria-hidden="true">${esc(iniciales)}</div>
          <div>
            <h2 class="text-xl ns-bold text-zinc-50">${esc(autor.nombre)}</h2>
            ${autor.alias ? `<p class="jm-regular-mini text-amber-600">${esc(autor.alias)}</p>` : ""}
          </div>
        </div>
        ${demoTag}
      </div>
      <p class="ns-light text-zinc-300 text-sm leading-relaxed">${esc(autor.bio)}</p>
      <div class="jm-regular-mini text-zinc-400 space-y-1">
        ${autor.email ? `<p><strong class="text-zinc-50">Contacto:</strong> ${esc(autor.email)}</p>` : ""}
        ${webUrl ? `<p><a class="text-amber-600 underline hover:text-amber-500" href="${esc(webUrl)}" target="_blank" rel="noopener noreferrer">${esc(webUrl.replace(/^https?:\/\//, ""))}</a></p>` : ""}
        ${autor.instagram ? `<p><a class="text-amber-600 underline hover:text-amber-500" href="https://instagram.com/${esc(autor.instagram)}" target="_blank" rel="noopener noreferrer">@${esc(autor.instagram)}</a></p>` : ""}
      </div>
      <div class="flex flex-wrap gap-2 pt-1">${chips}</div>
    </article>`;
}

/* ---------- Carga inicial desde Vercel + Supabase ---------- */

async function cargarCatalogo() {
  const resultado = await HIPERFOCO_API.fetchPhotographers();
  registrarColecciones(resultado.photographers);
  return resultado;
}

async function cargarFotografos() {
  const { photographers } = await cargarCatalogo();
  return photographers;
}
