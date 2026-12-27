"use strict";

/* ==========================================================================
   Hiperfoco · Vercel Serverless Endpoint GET /api/health
   --------------------------------------------------------------------------
   Verifica que el runtime serverless de Vercel está activo y comprueba
   conectividad con Supabase REST.
   ========================================================================== */

const SUPABASE_URL = (
  process.env.SUPABASE_URL || "https://llhtwmbtpuzjuzijufnl.supabase.co"
).replace(/\/$/, "");
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_7VBedrNmI8DrqOO1xTmTVw_TY5KSx20";

module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ ok: false, error: "Método no permitido." }));
    return;
  }

  let supabase = false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const check = await fetch(`${SUPABASE_URL}/functions/v1/hiperfoco-api?check=health`, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        accept: "application/json"
      },
      signal: controller.signal
    });
    supabase = check.ok;
  } catch {
    supabase = false;
  } finally {
    clearTimeout(timeout);
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(
    JSON.stringify({
      ok: true,
      app: "hiperfoco",
      runtime: "vercel",
      isolated: true,
      schema: "hiperfoco",
      supabase
    })
  );
};
