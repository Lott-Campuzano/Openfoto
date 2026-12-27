"use strict";

/* ==========================================================================
   Hiperfoco · Vercel Serverless Endpoint GET /api/catalog
   --------------------------------------------------------------------------
   Consulta `hiperfoco_creators` (activos) y `hiperfoco_collections`
   (publicadas) en Supabase REST y aplica el retiro automático de demos
   estilo La Freqüencia 2.0:
   - Las colecciones reales (`!is_demo`) siempre aparecen primero.
   - Las colecciones demo (`is_demo = true`) solo rellenan hasta 4 espacios
     totales (`Math.max(0, 4 - realCollections.length)`), retirándose solas
     conforme la comunidad publica series reales.
   - Solo se devuelven creadores con al menos una colección activa.
   ========================================================================== */

const SUPABASE_URL = (
  process.env.SUPABASE_URL || "https://llhtwmbtpuzjuzijufnl.supabase.co"
).replace(/\/$/, "");
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_7VBedrNmI8DrqOO1xTmTVw_TY5KSx20";

const DEMO_SLOT_TARGET = 4;

function sendJson(res, status, data, cacheControl) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (cacheControl) {
    res.setHeader("Cache-Control", cacheControl);
  }
  res.end(JSON.stringify(data));
}

async function restGet(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      accept: "application/json"
    }
  });
  if (!response.ok) {
    throw new Error(`Supabase REST error (${response.status})`);
  }
  return response.json();
}

function buildActiveCatalog(creators, collections) {
  const creatorById = new Map();
  (Array.isArray(creators) ? creators : []).forEach((cr) => {
    creatorById.set(cr.id, cr);
  });

  const validCollections = (Array.isArray(collections) ? collections : []).filter((col) =>
    creatorById.has(col.creator_id)
  );

  const realCollections = validCollections.filter((col) => !col.is_demo);
  const demoCollections = validCollections.filter((col) => Boolean(col.is_demo));
  const demoLimit = Math.max(0, DEMO_SLOT_TARGET - realCollections.length);
  const activeDemos = demoCollections.slice(0, demoLimit);
  const activeCollections = [...realCollections, ...activeDemos];

  const grouped = new Map();
  activeCollections.forEach((col) => {
    const cr = creatorById.get(col.creator_id);
    if (!cr) return;

    if (!grouped.has(cr.id)) {
      grouped.set(cr.id, {
        id: cr.slug || cr.id,
        dbId: cr.id,
        nombre: cr.name,
        alias: cr.alias || "",
        bio: cr.bio || "",
        email: cr.email || "",
        web: cr.website || "",
        instagram: cr.instagram || "",
        isDemo: Boolean(cr.is_demo),
        colecciones: []
      });
    }

    const photos = Array.isArray(col.photos) ? col.photos.filter(Boolean) : [];
    const cover = col.cover_url || photos[0] || "";
    grouped.get(cr.id).colecciones.push({
      id: col.slug || col.id,
      dbId: col.id,
      titulo: col.title,
      anio: col.year || "",
      narrativa: col.narrative || "",
      tecnica: col.technique || "",
      inspiracion: col.inspiration || "",
      portada: cover,
      fotos: photos.length ? photos : cover ? [cover] : [],
      featured: Boolean(col.featured),
      isDemo: Boolean(col.is_demo),
      origen: "supabase"
    });
  });

  const allActive = Array.from(grouped.values()).filter((p) => p.colecciones.length > 0);
  const realPhotographers = allActive.filter((p) => p.colecciones.some((c) => !c.isDemo));
  const demoPhotographers = allActive.filter((p) => p.colecciones.every((c) => c.isDemo));

  return {
    photographers: [...realPhotographers, ...demoPhotographers],
    meta: {
      realCount: realCollections.length,
      activeDemoCount: Math.min(demoCollections.length, demoLimit),
      totalDemoInDb: demoCollections.length
    }
  };
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Allow", "GET, HEAD, OPTIONS");
    res.end();
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD, OPTIONS");
    sendJson(res, 405, { ok: false, error: "Método no permitido." }, "no-store");
    return;
  }

  try {
    const [creators, collections] = await Promise.all([
      restGet("hiperfoco_creators?select=*&is_active=eq.true&order=created_at.asc"),
      restGet("hiperfoco_collections?select=*&is_published=eq.true&order=sort_order.asc,created_at.desc")
    ]);

    const { photographers, meta } = buildActiveCatalog(creators, collections);

    res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=60");
    if (req.method === "HEAD") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end();
      return;
    }

    sendJson(
      res,
      200,
      {
        ok: true,
        source: "vercel+supabase",
        photographers,
        meta
      },
      "public, s-maxage=15, stale-while-revalidate=60"
    );
  } catch (err) {
    sendJson(
      res,
      502,
      {
        ok: false,
        error: err instanceof Error ? err.message : "No se pudo cargar el catálogo desde Supabase."
      },
      "no-store"
    );
  }
};
