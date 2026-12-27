/* ==========================================================================
   Hiperfoco — Panel del curador conectado a Supabase
   --------------------------------------------------------------------------
   Autenticación por clave verificada server-side (`community-api`), revisión
   de entregas fotográficas, invitaciones de un solo uso, CRUD de colecciones
   y fotógrafos con subida a Supabase Storage, auditoría y rotación de clave.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const state = {
    tab: "submissions",
    subFilter: "pending",
    stats: {},
    invites: [],
    submissions: [],
    creators: [],
    collections: [],
    auditLogs: [],
    newColPhotos: []
  };

  function fmtDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function toast(msg) {
    const host = $("#hf-toasts");
    if (!host) return;
    const node = document.createElement("div");
    node.className = "hf-toast";
    node.textContent = msg;
    host.appendChild(node);
    setTimeout(() => node.remove(), 3800);
  }

  function inviteUrlFor(token) {
    const base = new URL("invitacion.html", window.location.href).href;
    return `${base}?token=${encodeURIComponent(token)}`;
  }

  async function copyText(text, label = "Copiado al portapapeles.") {
    try {
      await navigator.clipboard.writeText(text);
      toast(label);
    } catch {
      window.prompt("Copia este enlace:", text);
    }
  }

  function setAuthView(authed) {
    $("#hf-gate").hidden = authed;
    $("#hf-app").hidden = !authed;
    const logoutBtn = $("#hf-logout");
    if (logoutBtn) logoutBtn.hidden = !authed;
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll("[data-hf-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.hfTab === tab);
    });
    document.querySelectorAll("[data-hf-panel]").forEach((sec) => {
      sec.hidden = sec.dataset.hfPanel !== tab;
    });
  }

  async function refreshDashboard() {
    try {
      const data = await HIPERFOCO_API.adminDashboard();
      state.stats = data.stats || {};
      state.invites = data.invites || [];
      state.submissions = data.submissions || [];
      state.creators = data.creators || [];
      state.collections = data.collections || [];
      state.auditLogs = data.auditLogs || [];
      renderAll();
    } catch (err) {
      if (err.status === 401) {
        setAuthView(false);
        toast("Sesión expirada. Inicia sesión de nuevo.");
      } else {
        toast(err.message || "Error sincronizando con Supabase.");
      }
    }
  }

  function renderDemoBanner() {
    const banner = $("#hf-demo-banner");
    const text = $("#hf-demo-banner-text");
    if (!banner || !text) return;
    const demoCount = Number.isFinite(Number(state.stats.demoCollections))
      ? Number(state.stats.demoCollections)
      : state.collections.filter((c) => Boolean(c.is_demo)).length;
    banner.hidden = demoCount <= 0;
    if (demoCount > 0) {
      const plural = demoCount === 1 ? "colección demo" : "colecciones demo";
      text.textContent =
        `Hay ${demoCount} ${plural} en la base de datos. Se retiran automáticamente de la vista pública conforme se publican series reales, o puedes retirarlas ahora.`;
    }
  }

  function renderAll() {
    const s = state.stats;
    $("#st-pending").textContent = String(s.pendingSubmissions ?? 0);
    $("#st-invites").textContent = String(s.activeInvites ?? 0);
    $("#st-collections").textContent = String(s.publishedCollections ?? 0);
    $("#st-creators").textContent = String(s.totalCreators ?? 0);
    $("#hf-sync-meta").textContent = `Supabase conectado · ${fmtDate(new Date().toISOString())}`;

    renderDemoBanner();
    renderSubmissions();
    renderInvites();
    renderNewColCreators();
    renderCollections();
    renderCreators();
    renderAudit();
  }

  function renderSubmissions() {
    const host = $("#lista-pendientes");
    const list = state.submissions.filter((x) => state.subFilter === "all" || x.status === state.subFilter);
    $("#contador-pendientes").textContent = `${list.length} envío${list.length === 1 ? "" : "s"} en esta vista.`;

    if (!list.length) {
      host.innerHTML = `<p class="jm-regular-mini text-zinc-400">Sin envíos en esta categoría por ahora.</p>`;
      return;
    }

    host.innerHTML = list.map((sub) => {
      const photos = Array.isArray(sub.photos) ? sub.photos : [];
      const bCls = sub.status === "approved" ? "hf-badge--ok" : sub.status === "rejected" ? "hf-badge--err" : "hf-badge--warn";
      const label = sub.status === "approved" ? "Aprobada" : sub.status === "rejected" ? "Rechazada" : "Pendiente";
      return `
        <article class="rounded-lg bg-zinc-900 border border-zinc-700 p-5 space-y-3">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 class="ns-bold text-zinc-50 text-xl">${esc(sub.collection_title)}</h3>
              <p class="jm-regular-mini text-amber-500">${esc(sub.creator_name)}${sub.creator_alias ? ` (${esc(sub.creator_alias)})` : ""}${sub.collection_year ? ` · ${esc(sub.collection_year)}` : ""}</p>
            </div>
            <span class="hf-badge ${bCls}">${label}</span>
          </div>
          <p class="jm-regular-mini text-zinc-400">${esc(sub.creator_email)}${sub.creator_instagram ? ` · @${esc(sub.creator_instagram)}` : ""}${sub.creator_website ? ` · ${esc(sub.creator_website)}` : ""} · Token: ${esc(sub.invite_token)} · ${fmtDate(sub.created_at)}</p>
          <p class="ns-light text-zinc-300 text-sm leading-relaxed">${esc(sub.narrative)}</p>
          ${sub.technique ? `<p class="jm-regular-mini text-zinc-400"><strong class="text-zinc-100">Técnica:</strong> ${esc(sub.technique)}</p>` : ""}
          ${sub.inspiration ? `<p class="jm-regular-mini text-zinc-400"><strong class="text-zinc-100">Inspiración:</strong> ${esc(sub.inspiration)}</p>` : ""}
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2">
            ${photos.map((url) => `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer"><img alt="Foto enviada" class="h-20 w-full object-cover rounded-lg" loading="lazy" src="${esc(safeUrl(url))}"></a>`).join("")}
          </div>
          ${sub.status === "pending" ? `
            <div class="flex flex-wrap gap-2 pt-3 border-t border-zinc-800">
              <input class="hf-input" style="flex:1 1 12rem" placeholder="Nota curatorial opcional…" data-sub-note="${esc(sub.id)}">
              <button class="hf-btn hf-btn--primary" type="button" data-approve-sub="${esc(sub.id)}">Aprobar y publicar</button>
              <button class="hf-btn hf-btn--danger" type="button" data-reject-sub="${esc(sub.id)}">Rechazar</button>
            </div>` : ""}
        </article>`;
    }).join("");
  }

  function renderInvites() {
    const host = $("#lista-invitaciones");
    if (!state.invites.length) {
      host.innerHTML = `<li class="text-zinc-400">Todavía no hay invitaciones generadas.</li>`;
      return;
    }
    host.innerHTML = state.invites.map((inv) => {
      const expired = inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now();
      const st = expired && inv.status === "active" ? "expired" : inv.status;
      const bCls = st === "active" ? "hf-badge--ok" : st === "used" ? "" : "hf-badge--err";
      const lbl = { active: "Activa", used: "Usada", revoked: "Revocada", expired: "Expirada" }[st] || st;
      const url = inviteUrlFor(inv.token);
      return `
        <li class="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-700 pb-3">
          <div>
            <span class="hf-badge ${bCls}">${lbl}</span>
            <code class="text-zinc-50 ml-2">${esc(inv.token)}</code>
            ${inv.label ? `<span class="text-zinc-300 ml-2">· ${esc(inv.label)}</span>` : ""}
            <div class="text-zinc-400 mt-1">Máx. ${inv.max_photos} fotos · creada ${fmtDate(inv.created_at)}${inv.expires_at ? ` · vence ${fmtDate(inv.expires_at)}` : ""}</div>
          </div>
          <div class="flex gap-2">
            ${st === "active" ? `
              <button class="hf-btn" type="button" data-copy-url="${esc(url)}">Copiar enlace</button>
              <button class="hf-btn hf-btn--danger" type="button" data-revoke-inv="${esc(inv.id)}">Revocar</button>` : ""}
          </div>
        </li>`;
    }).join("");
  }

  function renderNewColCreators() {
    const sel = $("#new-col-creator");
    if (!sel) return;
    sel.innerHTML = state.creators.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
  }

  function renderNewColPhotos() {
    const host = $("#new-col-photos-preview");
    if (!host) return;
    host.innerHTML = state.newColPhotos.map((u, idx) => `
      <div class="relative">
        <img src="${esc(safeUrl(u))}" alt="" class="h-20 w-full object-cover rounded-lg">
        <button type="button" data-rm-new-photo="${idx}" style="position:absolute;top:2px;right:2px;background:#18181b;color:#fff;padding:0 5px;border-radius:4px;font-size:12px">&times;</button>
      </div>`).join("");
  }

  function renderCollections() {
    const host = $("#lista-colecciones-admin");
    const cMap = new Map(state.creators.map((c) => [c.id, c.name]));
    if (!state.collections.length) {
      host.innerHTML = `<p class="jm-regular-mini text-zinc-400">Sin colecciones registradas.</p>`;
      return;
    }
    host.innerHTML = state.collections.map((col) => `
      <details class="rounded-lg bg-zinc-900 border border-zinc-700 p-4">
        <summary class="flex flex-wrap items-center justify-between gap-2 cursor-pointer">
          <div>
            <strong class="ns-bold text-zinc-50">${esc(col.title)}</strong>
            <span class="jm-regular-mini text-zinc-400 ml-2">${esc(cMap.get(col.creator_id) || "Creador")} · ${esc(col.year || "")} · ${(col.photos || []).length} fotos</span>
          </div>
          <div class="flex gap-2">
            ${col.is_demo ? `<span class="hf-badge hf-demo-badge">DEMO</span>` : ""}
            <span class="hf-badge ${col.is_published ? "hf-badge--ok" : ""}">${col.is_published ? "Publicada" : "Oculta"}</span>
            ${col.featured ? `<span class="hf-badge hf-badge--warn">Destacada</span>` : ""}
          </div>
        </summary>
        <form class="mt-4 space-y-3" data-edit-col="${esc(col.id)}">
          <div class="hf-grid-2">
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Título</label><input class="hf-input" name="title" value="${esc(col.title)}" required></div>
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Año</label><input class="hf-input" name="year" value="${esc(col.year)}"></div>
          </div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">Narrativa</label><textarea class="hf-textarea" name="narrative" rows="2">${esc(col.narrative)}</textarea></div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">Técnica</label><textarea class="hf-textarea" name="technique" rows="2">${esc(col.technique)}</textarea></div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">Inspiración</label><textarea class="hf-textarea" name="inspiration" rows="2">${esc(col.inspiration)}</textarea></div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">URLs de fotos (una por línea)</label><textarea class="hf-textarea" name="photos" rows="3">${esc((col.photos || []).join("\n"))}</textarea></div>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div class="flex gap-4 jm-regular-mini text-zinc-300">
              <label><input type="checkbox" name="is_published" ${col.is_published ? "checked" : ""}> Publicada</label>
              <label><input type="checkbox" name="featured" ${col.featured ? "checked" : ""}> Destacada en portada</label>
            </div>
            <div class="flex gap-2">
              <button class="hf-btn hf-btn--primary" type="submit">Guardar</button>
              <button class="hf-btn hf-btn--danger" type="button" data-del-col="${esc(col.id)}">Eliminar</button>
            </div>
          </div>
        </form>
      </details>`).join("");
  }

  function renderCreators() {
    const host = $("#lista-creadores-admin");
    host.innerHTML = state.creators.map((c) => `
      <details class="rounded-lg bg-zinc-900 border border-zinc-700 p-4">
        <summary class="flex flex-wrap items-center justify-between gap-2 cursor-pointer">
          <div>
            <strong class="ns-bold text-zinc-50">${esc(c.name)}</strong>
            <span class="jm-regular-mini text-zinc-400 ml-2">${esc(c.alias || "")}${c.instagram ? ` · @${esc(c.instagram)}` : ""}</span>
          </div>
          <div class="flex gap-2">
            ${c.is_demo ? `<span class="hf-badge hf-demo-badge">DEMO</span>` : ""}
            <span class="hf-badge ${c.is_active ? "hf-badge--ok" : ""}">${c.is_active ? "Activo" : "Oculto"}</span>
          </div>
        </summary>
        <form class="mt-4 space-y-3" data-edit-creator="${esc(c.id)}">
          <div class="hf-grid-2">
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Nombre</label><input class="hf-input" name="name" value="${esc(c.name)}" required></div>
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Alias</label><input class="hf-input" name="alias" value="${esc(c.alias)}"></div>
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Email</label><input class="hf-input" name="email" value="${esc(c.email)}"></div>
            <div><label class="block jm-regular-mini text-zinc-400 mb-1">Instagram</label><input class="hf-input" name="instagram" value="${esc(c.instagram)}"></div>
          </div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">Sitio web</label><input class="hf-input" name="website" value="${esc(c.website)}"></div>
          <div><label class="block jm-regular-mini text-zinc-400 mb-1">Biografía</label><textarea class="hf-textarea" name="bio" rows="2">${esc(c.bio)}</textarea></div>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="jm-regular-mini text-zinc-300"><input type="checkbox" name="is_active" ${c.is_active ? "checked" : ""}> Visible en Creadores</label>
            <div class="flex gap-2">
              <button class="hf-btn hf-btn--primary" type="submit">Guardar</button>
              <button class="hf-btn hf-btn--danger" type="button" data-del-creator="${esc(c.id)}">Eliminar</button>
            </div>
          </div>
        </form>
      </details>`).join("");
  }

  function renderAudit() {
    const host = $("#lista-auditoria");
    if (!state.auditLogs.length) {
      host.innerHTML = `<p class="jm-regular-mini text-zinc-400">Sin actividad registrada todavía.</p>`;
      return;
    }
    host.innerHTML = `
      <table class="hf-audit-table">
        <thead><tr><th>Fecha</th><th>Acción</th><th>Entidad</th><th>Detalle</th></tr></thead>
        <tbody>
          ${state.auditLogs.map((r) => `
            <tr>
              <td class="jm-regular-mini">${fmtDate(r.created_at)}</td>
              <td><span class="hf-badge">${esc(r.action)}</span></td>
              <td class="jm-regular-mini">${esc(r.entity)}</td>
              <td>${esc(r.detail)}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  function bindEvents() {
    // Login
    $("#hf-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = $("#hf-password").value;
      const err = $("#hf-login-err");
      const btn = $("#hf-login-btn");
      err.hidden = true;
      btn.disabled = true;
      try {
        await HIPERFOCO_API.adminLogin(pw);
        $("#hf-password").value = "";
        setAuthView(true);
        await refreshDashboard();
        toast("Sesión iniciada en Hiperfoco.");
      } catch (ex) {
        err.textContent = ex.message || "Clave incorrecta.";
        err.hidden = false;
      } finally {
        btn.disabled = false;
      }
    });

    $("#hf-logout").addEventListener("click", () => {
      HIPERFOCO_API.clearAdminSession();
      setAuthView(false);
      toast("Sesión cerrada.");
    });

    $("#hf-refresh").addEventListener("click", () => refreshDashboard());

    $("#hf-purge-demos")?.addEventListener("click", async () => {
      const btn = $("#hf-purge-demos");
      if (!window.confirm("¿Retirar definitivamente las colecciones demo de Supabase?")) return;
      btn.disabled = true;
      try {
        await HIPERFOCO_API.purgeDemos();
        toast("Colecciones demo retiradas de Supabase.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message || "No se pudieron retirar las colecciones demo.");
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelectorAll("[data-hf-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.hfTab));
    });

    $("#sub-filter").addEventListener("change", (e) => {
      state.subFilter = e.target.value;
      renderSubmissions();
    });

    // Submissions approve/reject
    $("#lista-pendientes").addEventListener("click", async (e) => {
      const appBtn = e.target.closest("[data-approve-sub]");
      const rejBtn = e.target.closest("[data-reject-sub]");
      if (appBtn) {
        const id = appBtn.dataset.approveSub;
        const note = $(`[data-sub-note="${CSS.escape(id)}"]`)?.value.trim() || "";
        appBtn.disabled = true;
        try {
          await HIPERFOCO_API.approveSubmission(id, note);
          toast("Colección aprobada y publicada en vivo.");
          await refreshDashboard();
        } catch (ex) {
          toast(ex.message);
          appBtn.disabled = false;
        }
      }
      if (rejBtn) {
        const id = rejBtn.dataset.rejectSub;
        const note = $(`[data-sub-note="${CSS.escape(id)}"]`)?.value.trim() || "";
        if (!window.confirm("¿Rechazar esta colección?")) return;
        rejBtn.disabled = true;
        try {
          await HIPERFOCO_API.rejectSubmission(id, note);
          toast("Envío rechazado.");
          await refreshDashboard();
        } catch (ex) {
          toast(ex.message);
          rejBtn.disabled = false;
        }
      }
    });

    // Generate invite
    $("#form-generar-inv").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const btn = f.querySelector("button[type=submit]");
      btn.disabled = true;
      try {
        const res = await HIPERFOCO_API.createInvite({
          label: f.label.value.trim(),
          maxItems: Number(f.maxItems.value) || 6,
          expiresDays: Number(f.expiresDays.value) || 30
        });
        $("#enlace").value = inviteUrlFor(res.invite.token);
        $("#zona-enlace").hidden = false;
        f.label.value = "";
        toast("Invitación creada en Supabase.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      } finally {
        btn.disabled = false;
      }
    });

    $("#boton-copiar").addEventListener("click", () => {
      copyText($("#enlace").value, "Enlace de invitación copiado.");
    });

    $("#lista-invitaciones").addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-url]");
      const revBtn = e.target.closest("[data-revoke-inv]");
      if (copyBtn) copyText(copyBtn.dataset.copyUrl, "Enlace copiado.");
      if (revBtn) {
        if (!window.confirm("¿Revocar esta invitación?")) return;
        try {
          await HIPERFOCO_API.revokeInvite(revBtn.dataset.revokeInv);
          toast("Invitación revocada.");
          await refreshDashboard();
        } catch (ex) {
          toast(ex.message);
        }
      }
    });

    // Upload photos for direct new collection
    $("#new-col-files").addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const status = $("#new-col-upload-status");
      status.textContent = `Subiendo ${files.length} foto(s) a Storage…`;
      for (const file of files) {
        try {
          const up = await HIPERFOCO_API.adminUploadPhoto(file);
          state.newColPhotos.push(up.publicUrl);
          renderNewColPhotos();
        } catch (ex) {
          toast(`Error subiendo ${file.name}: ${ex.message}`);
        }
      }
      e.target.value = "";
      status.textContent = `${state.newColPhotos.length} foto(s) listas.`;
    });

    $("#new-col-photos-preview").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rm-new-photo]");
      if (!btn) return;
      state.newColPhotos.splice(Number(btn.dataset.rmNewPhoto), 1);
      renderNewColPhotos();
    });

    $("#form-nueva-coleccion").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (!state.newColPhotos.length) {
        toast("Sube al menos una foto primero.");
        return;
      }
      try {
        await HIPERFOCO_API.saveCollection({
          creator_id: f.creator_id.value,
          title: f.title.value.trim(),
          year: f.year.value.trim(),
          narrative: f.narrative.value.trim(),
          technique: f.technique.value.trim(),
          inspiration: f.inspiration.value.trim(),
          cover_url: state.newColPhotos[0],
          photos: state.newColPhotos,
          featured: f.featured.checked,
          is_published: true
        });
        f.reset();
        state.newColPhotos = [];
        renderNewColPhotos();
        $("#new-col-upload-status").textContent = "";
        toast("Colección publicada en Supabase.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    $("#lista-colecciones-admin").addEventListener("submit", async (e) => {
      const f = e.target.closest("[data-edit-col]");
      if (!f) return;
      e.preventDefault();
      const photos = f.photos.value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      try {
        await HIPERFOCO_API.saveCollection({
          id: f.dataset.editCol,
          title: f.title.value.trim(),
          year: f.year.value.trim(),
          narrative: f.narrative.value.trim(),
          technique: f.technique.value.trim(),
          inspiration: f.inspiration.value.trim(),
          cover_url: photos[0] || "",
          photos,
          featured: f.featured.checked,
          is_published: f.is_published.checked
        });
        toast("Colección actualizada.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    $("#lista-colecciones-admin").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-col]");
      if (!btn) return;
      if (!window.confirm("¿Eliminar esta colección de Supabase?")) return;
      try {
        await HIPERFOCO_API.deleteCollection(btn.dataset.delCol);
        toast("Colección eliminada.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    // Creators CRUD
    $("#form-nuevo-creador").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await HIPERFOCO_API.saveCreator({
          name: f.name.value.trim(),
          alias: f.alias.value.trim(),
          email: f.email.value.trim(),
          instagram: f.instagram.value.trim().replace(/^@/, ""),
          website: f.website.value.trim(),
          bio: f.bio.value.trim(),
          is_active: true
        });
        f.reset();
        toast("Fotógrafo añadido.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    $("#lista-creadores-admin").addEventListener("submit", async (e) => {
      const f = e.target.closest("[data-edit-creator]");
      if (!f) return;
      e.preventDefault();
      try {
        await HIPERFOCO_API.saveCreator({
          id: f.dataset.editCreator,
          name: f.name.value.trim(),
          alias: f.alias.value.trim(),
          email: f.email.value.trim(),
          instagram: f.instagram.value.trim().replace(/^@/, ""),
          website: f.website.value.trim(),
          bio: f.bio.value.trim(),
          is_active: f.is_active.checked
        });
        toast("Fotógrafo actualizado.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    $("#lista-creadores-admin").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-creator]");
      if (!btn) return;
      if (!window.confirm("¿Eliminar este fotógrafo y sus colecciones asociadas?")) return;
      try {
        await HIPERFOCO_API.deleteCreator(btn.dataset.delCreator);
        toast("Fotógrafo eliminado.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });

    // Change password
    $("#form-cambiar-clave").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.newPassword.value !== f.confirmPassword.value) {
        toast("Las claves nuevas no coinciden.");
        return;
      }
      try {
        await HIPERFOCO_API.adminChangePassword(f.currentPassword.value, f.newPassword.value);
        f.reset();
        toast("Clave de administrador actualizada.");
        await refreshDashboard();
      } catch (ex) {
        toast(ex.message);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    bindEvents();
    switchTab("submissions");
    if (!HIPERFOCO_API.getAdminToken()) {
      setAuthView(false);
      return;
    }
    try {
      await HIPERFOCO_API.adminSession();
      setAuthView(true);
      await refreshDashboard();
    } catch {
      setAuthView(false);
    }
  });
})();
