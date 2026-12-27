/* ==========================================================================
   Hiperfoco — Cliente Vercel API + Supabase
   --------------------------------------------------------------------------
   - En producción sobre Vercel: usa endpoints de mismo origen `/api/catalog`
     y `/api/community` (con caché de borde y proxy seguro a `hiperfoco-api`).
   - En vistas locales sin `vercel dev`: cae automáticamente a la Edge Function
     aislada `hiperfoco-api` (esquema dedicado `hiperfoco`, rol `app_hiperfoco`).
   ========================================================================== */

const HIPERFOCO_API = (() => {
  const SUPABASE_URL = "https://llhtwmbtpuzjuzijufnl.supabase.co";
  const PUBLISHABLE_KEY = "sb_publishable_7VBedrNmI8DrqOO1xTmTVw_TY5KSx20";
  const API_URL = `${SUPABASE_URL}/functions/v1/hiperfoco-api`;
  const APP = "hiperfoco";
  const TOKEN_KEY = "hiperfoco.admin.session.v1";

  const CAN_USE_SAME_ORIGIN =
    typeof window !== "undefined" &&
    (window.location.protocol === "http:" || window.location.protocol === "https:");

  let preferDirectCatalog = !CAN_USE_SAME_ORIGIN;
  let preferDirectCommunity = !CAN_USE_SAME_ORIGIN;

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

  async function directCatalogGet() {
    const res = await fetch(API_URL, {
      method: "GET",
      headers: {
        apikey: PUBLISHABLE_KEY,
        authorization: `Bearer ${PUBLISHABLE_KEY}`,
        accept: "application/json"
      },
      cache: "no-store"
    });
    if (!res.ok) throw new Error(`Supabase hiperfoco-api error (${res.status})`);
    return res.json();
  }

  /* Devuelve { photographers, source, meta } desde /api/catalog (Vercel),
     con respaldo directo a `hiperfoco-api` y finalmente a src/data.js sin red. */
  async function fetchPhotographers() {
    if (!preferDirectCatalog) {
      try {
        const res = await fetch("/api/catalog", {
          headers: { accept: "application/json" }
        });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("application/json")) {
          const data = await res.json();
          if (data && data.ok !== false && Array.isArray(data.photographers)) {
            return {
              photographers: data.photographers,
              source: data.source || "vercel+supabase-isolated",
              meta: data.meta || { realCount: 0, activeDemoCount: 0, totalDemoInDb: 0 }
            };
          }
        }
        if (res.status === 404 || res.status === 405 || res.status === 501 || !contentType.includes("application/json")) {
          preferDirectCatalog = true;
        }
      } catch {
        preferDirectCatalog = true;
      }
    }

    try {
      const direct = await directCatalogGet();
      if (direct && direct.ok !== false && Array.isArray(direct.photographers)) {
        return {
          photographers: direct.photographers,
          source: direct.source || "supabase-isolated",
          meta: direct.meta || { realCount: 0, activeDemoCount: 0, totalDemoInDb: 0 }
        };
      }
    } catch (err) {
      console.warn("Hiperfoco · respaldo local activado:", err.message);
    }

    const fallback = (typeof HIPERFOCO !== "undefined" ? HIPERFOCO.fotografos : []) || [];
    const fallbackCols = fallback.flatMap((p) => p.colecciones || []);
    const demoCount = fallbackCols.filter((c) => c.isDemo).length;
    return {
      photographers: fallback,
      source: "local",
      meta: {
        realCount: fallbackCols.length - demoCount,
        activeDemoCount: demoCount,
        totalDemoInDb: demoCount
      }
    };
  }

  async function callApi(action, payload = {}, options = {}) {
    const token = options.adminToken ?? getAdminToken();
    const body = JSON.stringify({ app: APP, action, ...payload });

    let res = null;
    if (!preferDirectCommunity) {
      const sameOriginHeaders = {
        "content-type": "application/json",
        accept: "application/json"
      };
      if (token && !options.publicOnly) {
        sameOriginHeaders["x-admin-token"] = token;
      }
      try {
        const probe = await fetch("/api/community", {
          method: "POST",
          headers: sameOriginHeaders,
          body
        });
        const contentType = probe.headers.get("content-type") || "";
        if (
          probe.status === 404 ||
          probe.status === 405 ||
          probe.status === 501 ||
          (!probe.ok && !contentType.includes("application/json"))
        ) {
          preferDirectCommunity = true;
        } else {
          res = probe;
        }
      } catch {
        preferDirectCommunity = true;
      }
    }

    if (!res) {
      const directHeaders = {
        "content-type": "application/json",
        apikey: PUBLISHABLE_KEY
      };
      if (token && !options.publicOnly) {
        directHeaders["x-admin-token"] = token;
      }
      res = await fetch(API_URL, {
        method: "POST",
        headers: directHeaders,
        body
      });
    }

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
    deleteCreator: (id) => callApi("creators.delete", { id }),
    purgeDemos: () => callApi("demos.purge")
  };
})();
