/* ==========================================================================
   Hiperfoco — Cliente Supabase (REST público + Edge Function community-api)
   --------------------------------------------------------------------------
   Conecta la galería fotográfica comunitaria y el panel del curador con
   Supabase (`Bakend de sideprojects`).
   Solo utiliza la Publishable Key pública; las invitaciones, subidas y
   operaciones de administración se verifican server-side en `community-api`.
   ========================================================================== */

const HIPERFOCO_API = (() => {
  const SUPABASE_URL = "https://llhtwmbtpuzjuzijufnl.supabase.co";
  const PUBLISHABLE_KEY = "sb_publishable_7VBedrNmI8DrqOO1xTmTVw_TY5KSx20";
  const API_URL = `${SUPABASE_URL}/functions/v1/community-api`;
  const APP = "hiperfoco";
  const TOKEN_KEY = "hiperfoco.admin.session.v1";

  function getAdminToken() {
    try {
      const raw = sessionStorage.getItem(TOKEN_KEY);
      if (!raw) return "";
      const parsed = JSON.parse(raw);
      if (!parsed?.token || (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now())) {
        sessionStorage.removeItem(TOKEN_KEY);
        return "";
      }
      return parsed.token;
    } catch {
      return "";
    }
  }

  function setAdminSession(token, expiresAt) {
    try {
      sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token, expiresAt }));
    } catch {
      /* ignore */
    }
  }

  function clearAdminSession() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  }

  async function restGet(path) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: {
        apikey: PUBLISHABLE_KEY,
        authorization: `Bearer ${PUBLISHABLE_KEY}`,
        accept: "application/json"
      },
      cache: "no-store"
    });
    if (!res.ok) throw new Error(`Supabase REST error (${res.status})`);
    return res.json();
  }

  /* Devuelve el arreglo de fotógrafos con sus colecciones en el mismo
     formato que usa main.js, con respaldo automático a src/data.js. */
  async function fetchPhotographers() {
    try {
      const [creators, collections] = await Promise.all([
        restGet("hiperfoco_creators?select=*&is_active=eq.true&order=created_at.asc"),
        restGet("hiperfoco_collections?select=*&is_published=eq.true&order=sort_order.asc,created_at.desc")
      ]);

      const byCreator = new Map();
      (creators || []).forEach((cr) => {
        byCreator.set(cr.id, {
          id: cr.slug || cr.id,
          dbId: cr.id,
          nombre: cr.name,
          alias: cr.alias || "",
          bio: cr.bio || "",
          email: cr.email || "",
          web: cr.website || "",
          instagram: cr.instagram || "",
          colecciones: []
        });
      });

      (collections || []).forEach((col) => {
        const owner = byCreator.get(col.creator_id);
        if (!owner) return;
        const photos = Array.isArray(col.photos) ? col.photos : [];
        owner.colecciones.push({
          id: col.slug || col.id,
          dbId: col.id,
          titulo: col.title,
          anio: col.year || "",
          narrativa: col.narrative || "",
          tecnica: col.technique || "",
          inspiracion: col.inspiration || "",
          portada: col.cover_url || photos[0] || "",
          fotos: photos.length ? photos : col.cover_url ? [col.cover_url] : [],
          featured: Boolean(col.featured),
          origen: "supabase"
        });
      });

      const list = Array.from(byCreator.values()).filter((p) => p.colecciones.length > 0);
      if (list.length) return { photographers: list, source: "supabase" };
    } catch (err) {
      console.warn("Hiperfoco · respaldo local activado:", err.message);
    }

    const fallback = (typeof HIPERFOCO !== "undefined" ? HIPERFOCO.fotografos : []) || [];
    return { photographers: fallback, source: "local" };
  }

  async function callApi(action, payload = {}, options = {}) {
    const headers = {
      "content-type": "application/json",
      apikey: PUBLISHABLE_KEY
    };
    const token = options.adminToken ?? getAdminToken();
    if (token && !options.publicOnly) {
      headers["x-admin-token"] = token;
    }

    const res = await fetch(API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ app: APP, action, ...payload })
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Respuesta inválida." }));
    if (!res.ok || data.ok === false) {
      if (res.status === 401 && !options.publicOnly && action !== "admin.login") {
        clearAdminSession();
      }
      const err = new Error(data.error || `Error del servidor (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function optimizeImage(file, maxEdge = 1600) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        const base64 = canvas.toDataURL("image/jpeg", 0.85);
        resolve({ filename: file.name, contentType: "image/jpeg", base64, width, height });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("No se pudo leer la fotografía. Usa JPG, PNG o WebP."));
      };
      img.src = url;
    });
  }

  return {
    getAdminToken,
    setAdminSession,
    clearAdminSession,
    fetchPhotographers,
    callApi,
    optimizeImage,

    verifyInvite: (token) => callApi("invite.verify", { token }, { publicOnly: true }),
    uploadInvitePhoto: async (token, file) => {
      const prepared = await optimizeImage(file);
      return callApi("invite.upload", { token, ...prepared }, { publicOnly: true });
    },
    submitInvite: (token, payload) =>
      callApi("invite.submit", { token, payload }, { publicOnly: true }),

    adminLogin: async (password) => {
      const res = await callApi("admin.login", { password }, { publicOnly: true });
      setAdminSession(res.token, res.expiresAt);
      return res;
    },
    adminSession: () => callApi("admin.session"),
    adminDashboard: () => callApi("admin.dashboard"),
    adminChangePassword: (currentPassword, newPassword) =>
      callApi("admin.change_password", { currentPassword, newPassword }),
    adminUploadPhoto: async (file) => {
      const prepared = await optimizeImage(file);
      return callApi("admin.upload", prepared);
    },
    createInvite: (opts) => callApi("invites.create", opts),
    revokeInvite: (id) => callApi("invites.revoke", { id }),
    approveSubmission: (id, reviewerNote = "") =>
      callApi("submissions.approve", { id, reviewerNote }),
    rejectSubmission: (id, reviewerNote = "") =>
      callApi("submissions.reject", { id, reviewerNote }),
    saveCollection: (collection) => callApi("collections.save", { collection }),
    deleteCollection: (id) => callApi("collections.delete", { id }),
    saveCreator: (creator) => callApi("creators.save", { creator }),
    deleteCreator: (id) => callApi("creators.delete", { id })
  };
})();
