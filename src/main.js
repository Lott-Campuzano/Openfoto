/* ==========================================================================
   Openfoto — UI compartida
   --------------------------------------------------------------------------
   Navegación móvil, modales y render de tarjetas a partir del arreglo
   de fotógrafos (src/data.js + src/store.js). Todas las páginas usan
   este archivo, así que el contenido vive en un solo lugar.
   ========================================================================== */

/* ---------- Utilidades ---------- */

function esc(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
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

/* ---------- Modales ---------- */

function abrirModalHTML(html) {
  const overlay = document.getElementById("openfoto-modal");
  const contenido = document.getElementById("openfoto-modal-contenido");
  if (!overlay || !contenido) return;
  contenido.innerHTML = html;
  overlay.classList.remove("hidden");
  overlay.classList.add("flex");
  contenido.scrollTop = 0;
  document.body.style.overflow = "hidden";
}

function cerrarModal() {
  const overlay = document.getElementById("openfoto-modal");
  if (!overlay) return;
  overlay.classList.add("hidden");
  overlay.classList.remove("flex");
  document.body.style.overflow = "";
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModal();
});

// Cerrar al tocar el fondo oscuro (fuera de la ficha).
document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "openfoto-modal") cerrarModal();
});

/* ---------- Índice de colecciones (por página) ---------- */

let INDICE_COLECCIONES = {}; // id -> { coleccion, autor }

function registrarColecciones(fotografos) {
  INDICE_COLECCIONES = {};
  fotografos.forEach(autor => {
    autor.colecciones.forEach(col => {
      INDICE_COLECCIONES[col.id] = { coleccion: col, autor };
    });
  });
}

function abrirColeccion(id) {
  const registro = INDICE_COLECCIONES[id];
  if (!registro) return;
  const { coleccion: col, autor } = registro;

  // Serie completa: la portada primero y luego el resto de la colección,
  // sin repetir imágenes. Así el modal muestra la serie entera, no una sola foto.
  const serie = [...new Set([col.portada, ...(col.fotos || [])].filter(Boolean))];

  const galeria = serie.map((src, i) => `
      <figure class="space-y-2">
        <img alt="${esc(col.titulo)} — fotografía ${i + 1} de ${serie.length}, de ${esc(autor.nombre)}"
             class="w-full h-auto rounded-lg bg-zinc-900 shadow-lg shadow-zinc-950/50"
             decoding="async" src="${esc(src)}">
        <figcaption class="jm-regular-mini text-zinc-400 text-right">
          ${String(i + 1).padStart(2, "0")} / ${String(serie.length).padStart(2, "0")}
        </figcaption>
      </figure>`).join("");

  const contacto = `
    <h3 class="text-zinc-50 text-xl ns-bold mb-2">Contacto del autor:</h3>
    <p class="jm-regular text-zinc-50 mb-2 break-words"><strong>Email:</strong> <a class="break-all text-amber-600 underline hover:text-amber-500" href="mailto:${esc(autor.email)}">${esc(autor.email)}</a></p>
    ${autor.web ? `<p class="jm-regular text-zinc-50 mb-2 break-words"><strong>Sitio web:</strong> <a class="break-all text-amber-600 underline hover:text-amber-500" href="${esc(autor.web)}" target="_blank" rel="noopener">${esc(autor.web.replace(/^https?:\/\//, ""))}</a></p>` : ""}
    ${autor.instagram ? `<p class="jm-regular text-zinc-50 mb-2 break-words"><strong>Redes sociales:</strong> <a class="text-amber-600 underline hover:text-amber-500" href="https://instagram.com/${esc(autor.instagram)}" target="_blank" rel="noopener">@${esc(autor.instagram)}</a></p>` : ""}`;

  abrirModalHTML(`
    <div class="sticky top-0 z-10 flex items-start justify-between gap-4 rounded-t-lg border-b border-zinc-700 bg-zinc-800 px-5 py-4 sm:px-8 sm:py-5">
      <h2 class="min-w-0 break-words text-xl ns-bold text-zinc-50 sm:text-3xl" id="openfoto-modal-titulo">${esc(col.titulo)}</h2>
      <button class="shrink-0 rounded-lg p-1 text-3xl leading-none text-zinc-400 hover:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-600"
              onclick="cerrarModal()" aria-label="Cerrar">&times;</button>
    </div>
    <div class="px-5 pb-6 pt-4 sm:px-8 sm:pb-8 sm:pt-5">
      <p class="jm-regular text-zinc-50 mb-2 break-words"><strong>Autor:</strong> ${esc(autor.nombre)}${autor.alias ? ` (${esc(autor.alias)})` : ""}</p>
      <p class="jm-regular text-zinc-50 mb-2 break-words"><strong>Colección:</strong> ${esc(col.titulo)}${col.anio ? ` · ${esc(col.anio)}` : ""}</p>
      <p class="jm-regular text-zinc-50 mb-4 break-words"><strong>Narrativa:</strong> ${esc(col.narrativa)}</p>
      ${col.tecnica ? `<p class="jm-regular text-zinc-50 mb-4 break-words"><strong>Técnica:</strong> ${esc(col.tecnica)}</p>` : ""}
      ${col.inspiracion ? `<p class="jm-regular text-zinc-50 mb-4 break-words"><strong>Inspiración:</strong> ${esc(col.inspiracion)}</p>` : ""}
      <hr class="my-6 border-zinc-700">
      ${contacto}
      <hr class="my-6 border-zinc-700">
      <div class="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h3 class="text-zinc-50 text-xl ns-bold">La serie completa</h3>
        <span class="jm-regular-mini text-zinc-400">${serie.length} ${serie.length === 1 ? "fotografía" : "fotografías"}</span>
      </div>
      <div class="space-y-5">${galeria}</div>
    </div>`);
}

/* ---------- Componentes ---------- */

// Tarjeta de colección (mismo lenguaje visual que el diseño original)
function tarjetaColeccion(col, autor) {
  return `
    <button class="relative text-left w-full" onclick="abrirColeccion('${esc(col.id)}')" aria-label="Ver colección ${esc(col.titulo)}">
      <div class="h-full relative overflow-clip group rounded-lg">
        <div class="absolute bottom-0 lg:group-hover:top-0 left-0 w-full h-full lg:group-hover:bg-zinc-700/60 lg:group-hover:backdrop-blur-sm transition-all ease-in-out duration-500">
          <div class="w-full h-full p-2 relative">
            <div class="absolute bottom-0 lg:group-hover:bottom-24 text-white text-left transition-all ease-in-out duration-500">
              <h2 class="text-xl ns-bold text-zinc-50 mt-2 mb-0 pb-1">${esc(col.titulo)}</h2>
              <p class="hidden lg:text-sm lg:block ns-light">${esc(autor.nombre)}</p>
              <br>
              <p class="hidden lg:group-hover:block text-sm jm-regular transition-all ease-in-out duration-500">${esc(col.inspiracion || col.narrativa || "")}</p>
            </div>
          </div>
        </div>
        <img class="w-full h-48 sm:h-64 md:h-80 object-cover rounded-lg" decoding="async"
             src="${esc(col.portada)}" alt="Colección ${esc(col.titulo)} de ${esc(autor.nombre)}">
      </div>
    </button>`;
}

// Bloque ancho de "historias" (la franja que ya existía en el índice),
// con el mismo patrón de mosaico del diseño: 2 columnas, 1, 1, 2…
function bloqueHistoria(col, autor) {
  const fotos = (col.fotos.length ? col.fotos : [col.portada]).slice(0, 4);
  const celdas = fotos.map((src, i) => {
    const ancho = (i % 4 === 0 || i % 4 === 3) ? "md:col-span-2" : "";
    return `
    <div class="group relative flex h-48 items-end overflow-hidden rounded-lg bg-gray-100 shadow-lg ${ancho} md:h-80 shadow-zinc-800">
      <img alt="${esc(col.titulo)} — foto ${i + 1}" class="absolute inset-0 h-full w-full object-cover object-center" loading="lazy" decoding="async" src="${esc(src)}">
    </div>`;
  }).join("");

  return `
    <div class="mx-auto max-w-screen-2xl px-4 md:px-8">
      <div class="mb-4 flex items-center justify-between gap-4 sm:mb-6 md:mb-8 pt-10">
        <div class="flex items-center gap-8">
          <h2 class="text-2xl ns-bold text-zinc-50 lg:text-3xl">${esc(col.titulo)} <span class="ns-light">\\ ${esc(autor.alias || autor.nombre)}</span></h2>
          <p class="hidden max-w-screen-sm jm-regular-mini text-zinc-50 md:block">${esc((col.narrativa || "").split(".")[0])}.</p>
        </div>
        <button class="inline-block rounded-lg border border-zinc-300 bg-transparent px-4 py-2 text-center jm-regular-mini text-zinc-300 outline-none transition duration-150 ease-in-out hover:shadow-[0_0_30px_#e4e4e7] hover:text-zinc-100 hover:ring-1 focus:ring-zinc-100 md:px-8 md:py-3 md:text-base"
                onclick="abrirColeccion('${esc(col.id)}')">Ver</button>
      </div>
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 xl:gap-8">${celdas}</div>
    </div>`;
}

// Tarjeta de creador (para creators.html): cada colección se ve con su portada.
function tarjetaCreador(autor) {
  const iniciales = autor.nombre.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
  const bio = autor.bio || "Fotógrafo invitado a Openfoto.";
  const colecciones = autor.colecciones.map(col => `
    <button class="group relative overflow-hidden rounded-lg text-left" onclick="abrirColeccion('${esc(col.id)}')" aria-label="Ver colección ${esc(col.titulo)}${col.anio ? ` (${esc(col.anio)})` : ""}">
      <img class="h-28 w-full object-cover transition duration-300 group-hover:scale-105" decoding="async"
           src="${esc(col.portada)}" alt="Portada de ${esc(col.titulo)}">
      <span class="absolute inset-x-0 bottom-0 bg-zinc-950/70 px-2 py-1.5">
        <span class="block jm-regular-mini text-zinc-50 leading-tight">${esc(col.titulo)}</span>
        ${col.anio ? `<span class="block jm-regular-mini text-zinc-400">${esc(col.anio)}</span>` : ""}
      </span>
    </button>`).join("");

  return `
    <article class="rounded-lg bg-zinc-800 p-6 shadow-lg shadow-zinc-950/50 flex flex-col gap-4">
      <div class="flex items-center gap-4">
        <div class="w-16 h-16 rounded-full bg-gradient-to-br from-amber-600 to-red-700 flex items-center justify-center text-zinc-50 ns-bold text-xl shrink-0" aria-hidden="true">${esc(iniciales)}</div>
        <div>
          <h2 class="text-xl ns-bold text-zinc-50">${esc(autor.nombre)}</h2>
          ${autor.alias ? `<p class="jm-regular-mini text-amber-600">${esc(autor.alias)}</p>` : ""}
        </div>
      </div>
      <p class="ns-light text-zinc-300 text-sm leading-relaxed">${esc(bio)}</p>
      <div class="jm-regular-mini text-zinc-400 space-y-1">
        <p><strong class="text-zinc-50">Contacto:</strong> ${esc(autor.email)}</p>
        ${autor.web ? `<p><a class="text-amber-600 underline hover:text-amber-500" href="${esc(autor.web)}" target="_blank" rel="noopener">${esc(autor.web.replace(/^https?:\/\//, ""))}</a></p>` : ""}
        ${autor.instagram ? `<p><a class="text-amber-600 underline hover:text-amber-500" href="https://instagram.com/${esc(autor.instagram)}" target="_blank" rel="noopener">@${esc(autor.instagram)}</a></p>` : ""}
      </div>
      <div class="grid grid-cols-2 gap-2 pt-1">${colecciones}</div>
    </article>`;
}

/* ---------- Carga inicial ---------- */

// Fusiona data.js con lo aprobado en localStorage y deja el índice listo.
function cargarFotografos() {
  const todos = ALMACEN.todosLosFotografos();
  registrarColecciones(todos);
  return todos;
}
